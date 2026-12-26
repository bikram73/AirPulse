import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  calculateStandardAqi,
  PollutantInputMap,
  SupportedStandard,
} from './server/services/aqiService';
import {
  generateAirQualityExplanation,
  isGeminiConfigured,
} from './server/services/aiService';
import {
  calculateCigaretteEquivalent,
  calculateCumulativeCigarettes,
} from './server/services/cigaretteService';
import {
  getAirQuality,
  getForecast,
  getHourlyData,
  searchLocation,
  UpstreamApiError,
} from './server/services/openMeteoService';
import { getWaqiStationFeed, isWaqiConfigured } from './server/services/waqiService';
import {
  parseNullableNumber,
  validateCoordinates,
  validateDaysParam,
  validateSearchQuery,
} from './server/utils/validators';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function handleRouteError(err: unknown, res: Response): void {
  if (err instanceof UpstreamApiError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  console.error('[AirPulse API Error]', err instanceof Error ? err.message : 'Unknown error');
  res.status(500).json({ error: 'An unexpected server error occurred. Please try again.' });
}

function normalizeStandard(raw: unknown): SupportedStandard | null {
  if (raw === undefined || raw === null || raw === '') return 'cpcb';
  const s = String(raw).toLowerCase().trim();
  if (s === 'cpcb' || s === 'india cpcb' || s === 'india_cpcb' || s === 'naqi') return 'cpcb';
  if (s === 'us_epa' || s === 'us epa' || s === 'epa' || s === 'us') return 'us_epa';
  return null;
}

function parsePollutantInputMap(raw: Record<string, unknown>): {
  ok: true;
  map: PollutantInputMap;
} | { ok: false; error: string } {
  const keys: Array<[keyof PollutantInputMap, string]> = [
    ['pm25', 'PM2.5'],
    ['pm10', 'PM10'],
    ['no2', 'NO2'],
    ['so2', 'SO2'],
    ['co', 'CO'],
    ['o3', 'O3'],
    ['nh3', 'NH3'],
    ['pb', 'Pb'],
  ];
  const map: PollutantInputMap = {};
  for (const [key, label] of keys) {
    const rawVal = raw[key];
    if (rawVal === undefined || rawVal === null || rawVal === '') {
      map[key] = null;
      continue;
    }
    const parsed = parseNullableNumber(rawVal);
    if (parsed === null) {
      return { ok: false, error: `${label} concentration must be a valid number.` };
    }
    if (parsed < 0) {
      return { ok: false, error: `${label} concentration cannot be negative.` };
    }
    if (parsed > 100000) {
      return { ok: false, error: `${label} concentration is outside valid input bounds.` };
    }
    map[key] = parsed;
  }
  return { ok: true, map };
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // --- Health & Server Capabilities ---
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      capabilities: {
        open_meteo: true,
        waqi: isWaqiConfigured(),
        gemini: isGeminiConfigured(),
      },
    });
  });

  // --- Geocoding Search (Open-Meteo Geocoding API) ---
  app.get('/api/geocode', async (req: Request, res: Response) => {
    const qCheck = validateSearchQuery(req.query.q);
    if (!qCheck.valid) {
      res.status(400).json({ error: qCheck.error });
      return;
    }
    try {
      const count = req.query.count !== undefined ? Math.min(Math.max(Number(req.query.count) || 8, 1), 15) : 8;
      const results = await searchLocation(qCheck.query, count);
      res.json({ query: qCheck.query, results });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // --- Current + Hourly + Forecast Air Quality ---
  app.get('/api/air-quality', async (req: Request, res: Response) => {
    const coords = validateCoordinates(req.query.latitude, req.query.longitude);
    if (!coords.valid) {
      res.status(400).json({ error: coords.error });
      return;
    }
    const forecastCheck = validateDaysParam(req.query.forecast_days, 5, 1, 7);
    if (!forecastCheck.valid) {
      res.status(400).json({ error: forecastCheck.error });
      return;
    }
    const pastCheck = validateDaysParam(req.query.past_days, 2, 0, 30);
    if (!pastCheck.valid) {
      res.status(400).json({ error: pastCheck.error });
      return;
    }

    const provider = String(req.query.provider ?? 'open-meteo').toLowerCase().trim();
    if (provider === 'waqi') {
      try {
        const station = await getWaqiStationFeed(coords.latitude, coords.longitude);
        res.json({ provider: 'waqi', coordinates: { latitude: coords.latitude, longitude: coords.longitude }, station });
      } catch (err) {
        handleRouteError(err, res);
      }
      return;
    }

    try {
      const data = await getAirQuality(
        coords.latitude,
        coords.longitude,
        forecastCheck.days,
        pastCheck.days,
      );
      res.json({ provider: 'open-meteo', ...data });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // --- Optional WAQI Ground-Station Feed ---
  app.get('/api/waqi', async (req: Request, res: Response) => {
    const coords = validateCoordinates(req.query.latitude, req.query.longitude);
    if (!coords.valid) {
      res.status(400).json({ error: coords.error });
      return;
    }
    try {
      const station = await getWaqiStationFeed(coords.latitude, coords.longitude);
      res.json(station);
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // --- Deterministic Standard AQI (Live Coordinates) ---
  app.get('/api/aqi', async (req: Request, res: Response) => {
    const coords = validateCoordinates(req.query.latitude, req.query.longitude);
    if (!coords.valid) {
      res.status(400).json({ error: coords.error });
      return;
    }
    const standard = normalizeStandard(req.query.standard);
    if (!standard) {
      res.status(400).json({ error: 'Standard must be "cpcb" or "us_epa".' });
      return;
    }
    const enforceCompleteness = req.query.enforce_completeness !== 'false';

    try {
      const aq = await getAirQuality(coords.latitude, coords.longitude, 1, 1);
      const calc = calculateStandardAqi(
        {
          pm25: aq.current.pm25,
          pm10: aq.current.pm10,
          no2: aq.current.no2,
          so2: aq.current.so2,
          co: aq.current.co,
          o3: aq.current.o3,
        },
        standard,
        { enforceCompleteness },
      );
      res.json({
        coordinates: aq.coordinates,
        updated_at: aq.updated_at,
        source: aq.source,
        source_type: aq.source_type,
        notice: aq.notice,
        ...calc,
      });
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // --- Deterministic Standard AQI (Manual Pollutant Input) ---
  app.post('/api/aqi', (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const standard = normalizeStandard(body.standard);
    if (!standard) {
      res.status(400).json({ error: 'Standard must be "cpcb" or "us_epa".' });
      return;
    }

    const pollutantsRaw = (body.pollutants && typeof body.pollutants === 'object'
      ? body.pollutants
      : body) as Record<string, unknown>;
    const parsed = parsePollutantInputMap(pollutantsRaw);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const enforceCompleteness = Boolean(body.enforce_completeness);
    const result = calculateStandardAqi(parsed.map, standard, { enforceCompleteness });
    res.json({
      source: 'Manual calculator input',
      source_type: 'user_input',
      ...result,
    });
  });

  // --- Multi-Day Forecast (1–7 days, default 5) ---
  app.get('/api/forecast', async (req: Request, res: Response) => {
    const coords = validateCoordinates(req.query.latitude, req.query.longitude);
    if (!coords.valid) {
      res.status(400).json({ error: coords.error });
      return;
    }
    const daysCheck = validateDaysParam(req.query.days, 5, 1, 7);
    if (!daysCheck.valid) {
      res.status(400).json({ error: daysCheck.error });
      return;
    }
    try {
      const forecast = await getForecast(coords.latitude, coords.longitude, daysCheck.days);
      res.json(forecast);
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // --- Historical Trends (1–30 days, default 2) ---
  app.get('/api/history', async (req: Request, res: Response) => {
    const coords = validateCoordinates(req.query.latitude, req.query.longitude);
    if (!coords.valid) {
      res.status(400).json({ error: coords.error });
      return;
    }
    const daysCheck = validateDaysParam(req.query.days, 2, 1, 30);
    if (!daysCheck.valid) {
      res.status(400).json({ error: daysCheck.error });
      return;
    }
    try {
      const history = await getHourlyData(coords.latitude, coords.longitude, daysCheck.days);
      res.json(history);
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // --- Deterministic Cigarette-Equivalent Calculator ---
  app.post('/api/calculate/cigarette-equivalent', (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;

    // Cumulative hourly mode
    if (Array.isArray(body.hourly_pm25)) {
      if (body.hourly_pm25.length === 0) {
        res.status(400).json({ error: 'Please provide at least one hourly PM2.5 reading.' });
        return;
      }
      if (body.hourly_pm25.length > 744) {
        res.status(400).json({ error: 'Maximum 744 hourly readings per calculation.' });
        return;
      }
      const hoursPerReading = body.hours_per_reading !== undefined ? Number(body.hours_per_reading) : 1;
      if (!Number.isFinite(hoursPerReading) || hoursPerReading <= 0 || hoursPerReading > 24) {
        res.status(400).json({ error: 'hours_per_reading must be between 0 and 24.' });
        return;
      }
      const sanitized = body.hourly_pm25.map((v) => {
        if (v === null || v === undefined || v === '') return null;
        const n = Number(v);
        return Number.isFinite(n) && n >= 0 ? n : null;
      });
      res.json({
        mode: 'cumulative',
        ...calculateCumulativeCigarettes(sanitized, hoursPerReading),
      });
      return;
    }

    // Constant-exposure duration mode
    const rawHours = body.exposure_hours !== undefined ? body.exposure_hours : 24;
    const result = calculateCigaretteEquivalent(body.pm25, rawHours);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ mode: 'duration', ...result.data });
  });

  // --- Multi-Location Comparison (2–5 locations in parallel) ---
  app.post('/api/compare', async (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawLocations = body.locations;
    if (!Array.isArray(rawLocations) || rawLocations.length < 2 || rawLocations.length > 5) {
      res.status(400).json({ error: 'Please provide between 2 and 5 locations to compare.' });
      return;
    }

    const validatedLocations: Array<{
      id: string;
      name: string;
      admin1: string | null;
      country: string;
      latitude: number;
      longitude: number;
    }> = [];

    for (const item of rawLocations) {
      if (!item || typeof item !== 'object') {
        res.status(400).json({ error: 'Invalid location entry.' });
        return;
      }
      const rec = item as Record<string, unknown>;
      const coords = validateCoordinates(rec.latitude, rec.longitude);
      if (!coords.valid) {
        res.status(400).json({ error: coords.error });
        return;
      }
      const name = typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim().slice(0, 80) : 'Location';
      const country = typeof rec.country === 'string' ? rec.country.trim().slice(0, 80) : '';
      const admin1 = typeof rec.admin1 === 'string' ? rec.admin1.trim().slice(0, 80) : null;
      const id =
        typeof rec.id === 'string' && rec.id.trim()
          ? rec.id.trim().slice(0, 80)
          : `${coords.latitude.toFixed(4)},${coords.longitude.toFixed(4)}`;

      validatedLocations.push({ id, name, admin1, country, latitude: coords.latitude, longitude: coords.longitude });
    }

    const settled = await Promise.allSettled(
      validatedLocations.map((loc) => getAirQuality(loc.latitude, loc.longitude, 1, 1)),
    );

    const results = validatedLocations.map((loc, idx) => {
      const outcome = settled[idx];
      if (outcome.status === 'fulfilled') {
        const d = outcome.value;
        return {
          ...loc,
          status: 'ok' as const,
          source: d.source,
          source_type: d.source_type,
          updated_at: d.updated_at,
          timezone: d.timezone,
          current: d.current,
          calculated_aqi: d.calculated_aqi,
          units: d.units,
        };
      }
      const message =
        outcome.reason instanceof UpstreamApiError
          ? outcome.reason.message
          : 'Unable to retrieve air-quality data for this location.';
      return {
        ...loc,
        status: 'error' as const,
        error: message,
      };
    });

    res.json({
      source: 'Open-Meteo (Copernicus CAMS)',
      attribution: 'Air quality data provided by Open-Meteo, using Copernicus Atmosphere Monitoring Service (CAMS) data.',
      notice: 'All locations are fetched live and normalized on the same pollutant units and AQI standards.',
      locations: results,
    });
  });

  // --- Optional Server-Side Gemini AI Explanation ---
  app.post('/api/ai/explain', async (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const mode = body.mode === 'comparison' ? 'comparison' : 'single';
    const data = body.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      res.status(400).json({ error: 'Valid environmental data payload is required.' });
      return;
    }
    const locationLabel =
      typeof body.location_label === 'string' ? body.location_label.trim().slice(0, 120) : undefined;

    try {
      const result = await generateAirQualityExplanation({
        mode,
        location_label: locationLabel,
        data: data as Record<string, unknown>,
      });
      res.json(result);
    } catch (err) {
      handleRouteError(err, res);
    }
  });

  // 404 handler for unknown /api routes
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Express error guard so raw errors / stack traces never leak
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    console.error('[AirPulse Unhandled]', err instanceof Error ? err.message : 'Unknown error');
    res.status(500).json({ error: 'An unexpected error occurred.' });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AirPulse server listening on http://0.0.0.0:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start AirPulse server:', err);
  process.exit(1);
});
