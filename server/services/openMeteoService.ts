import {
  calculateStandardAqi,
  classifyAqiCategory,
  getHealthAdvisory,
  StandardAqiOutput,
} from './aqiService';
import { calculateDailyCigarettes } from './cigaretteService';
import { parseNullableNumber } from '../utils/validators';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

const REQUEST_TIMEOUT_MS = 10_000;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_CACHE_ENTRIES = 120;

const POLLUTANT_VARS = [
  'pm2_5',
  'pm10',
  'carbon_monoxide',
  'nitrogen_dioxide',
  'sulphur_dioxide',
  'ozone',
  'us_aqi',
  'european_aqi',
].join(',');

export class UpstreamApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 502, code = 'upstream_error') {
    super(message);
    this.name = 'UpstreamApiError';
    this.status = status;
    this.code = code;
  }
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs = CACHE_TTL_MS): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

async function fetchJsonSafe(url: URL, serviceLabel: string): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(url.toString(), {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });
  } catch (err: unknown) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'TimeoutError' || name === 'AbortError') {
      throw new UpstreamApiError(
        `${serviceLabel} timed out. Please try again in a moment.`,
        504,
        'timeout',
      );
    }
    throw new UpstreamApiError(
      `Unable to reach ${serviceLabel}. Please check connectivity and retry.`,
      502,
      'network_error',
    );
  }

  if (response.status === 429) {
    throw new UpstreamApiError(
      `${serviceLabel} rate limit reached. Please wait briefly before retrying.`,
      429,
      'rate_limited',
    );
  }

  if (!response.ok) {
    throw new UpstreamApiError(
      `${serviceLabel} returned an unexpected error (HTTP ${response.status}).`,
      502,
      'upstream_http_error',
    );
  }

  try {
    const data = (await response.json()) as unknown;
    if (!data || typeof data !== 'object') {
      throw new Error('Malformed JSON root');
    }
    return data as Record<string, unknown>;
  } catch {
    throw new UpstreamApiError(
      `${serviceLabel} returned invalid data.`,
      502,
      'invalid_json',
    );
  }
}

export interface GeoLocationResult {
  id: string;
  name: string;
  admin1: string | null;
  country: string;
  country_code: string | null;
  latitude: number;
  longitude: number;
  timezone: string | null;
}

export async function searchLocation(query: string, count = 8): Promise<GeoLocationResult[]> {
  const normalizedKey = `geo:${query.toLowerCase()}:${count}`;
  const cached = getCached<GeoLocationResult[]>(normalizedKey);
  if (cached) return cached;

  const url = new URL(GEOCODING_URL);
  url.searchParams.set('name', query);
  url.searchParams.set('count', String(Math.min(Math.max(count, 1), 15)));
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const raw = await fetchJsonSafe(url, 'Open-Meteo Geocoding API');
  const results = Array.isArray(raw.results) ? raw.results : [];

  const mapped: GeoLocationResult[] = [];
  for (const item of results) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const lat = parseNullableNumber(rec.latitude);
    const lon = parseNullableNumber(rec.longitude);
    const name = typeof rec.name === 'string' ? rec.name.trim() : '';
    if (!name || lat === null || lon === null) continue;

    mapped.push({
      id: `${rec.id ?? `${lat.toFixed(4)},${lon.toFixed(4)}`}`,
      name,
      admin1: typeof rec.admin1 === 'string' ? rec.admin1 : null,
      country: typeof rec.country === 'string' ? rec.country : 'Unknown',
      country_code: typeof rec.country_code === 'string' ? rec.country_code : null,
      latitude: lat,
      longitude: lon,
      timezone: typeof rec.timezone === 'string' ? rec.timezone : null,
    });
  }

  setCached(normalizedKey, mapped, 15 * 60 * 1000);
  return mapped;
}

export interface NormalizedPollutants {
  pm25: number | null;
  pm10: number | null;
  co: number | null;
  no2: number | null;
  so2: number | null;
  o3: number | null;
}

export interface NormalizedHourlyPoint {
  time: string;
  pm25: number | null;
  pm10: number | null;
  co: number | null;
  no2: number | null;
  so2: number | null;
  o3: number | null;
  us_aqi: number | null;
  european_aqi: number | null;
  cpcb_aqi_estimate: number | null;
  cigarettes_hourly: number | null;
}

export interface NormalizedForecastDay {
  date: string;
  is_forecast: true;
  pm25_avg: number | null;
  pm25_max: number | null;
  pm10_avg: number | null;
  o3_avg: number | null;
  no2_avg: number | null;
  so2_avg: number | null;
  co_avg: number | null;
  us_aqi_max: number | null;
  us_aqi_avg: number | null;
  us_aqi_category: string | null;
  european_aqi_max: number | null;
  european_aqi_avg: number | null;
  european_aqi_category: string | null;
  cpcb_aqi_estimate: number | null;
  daily_cigarettes_assumed_24h: number | null;
  valid_hours: number;
  total_hours: number;
}

export interface NormalizedAirQuality {
  coordinates: {
    latitude: number;
    longitude: number;
  };
  timezone: string;
  source: string;
  source_type: 'model_estimate';
  attribution: string;
  notice: string;
  updated_at: string | null;
  units: {
    pm25: string;
    pm10: string;
    co: string;
    no2: string;
    so2: string;
    o3: string;
    us_aqi: string;
    european_aqi: string;
  };
  current: {
    pm25: number | null;
    pm10: number | null;
    co: number | null;
    no2: number | null;
    so2: number | null;
    o3: number | null;
    us_aqi: number | null;
    us_aqi_category: string | null;
    us_aqi_category_key: string | null;
    us_aqi_source_type: 'provider_reported';
    european_aqi: number | null;
    european_aqi_category: string | null;
    european_aqi_category_key: string | null;
    european_aqi_source_type: 'provider_reported';
    daily_cigarettes: number | null;
    advisory_us: ReturnType<typeof getHealthAdvisory>;
    advisory_eaqi: ReturnType<typeof getHealthAdvisory>;
  };
  deltas_24h: {
    pm25: number | null;
    pm10: number | null;
    co: number | null;
    no2: number | null;
    so2: number | null;
    o3: number | null;
  };
  calculated_aqi: {
    cpcb: StandardAqiOutput;
    us_epa: StandardAqiOutput;
    note: string;
  };
  hourly: NormalizedHourlyPoint[];
  forecast: NormalizedForecastDay[];
}

function roundNullable(val: number | null, decimals = 1): number | null {
  if (val === null || !Number.isFinite(val)) return null;
  const f = Math.pow(10, decimals);
  return Math.round(val * f) / f;
}

function meanOfValid(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  const sum = valid.reduce((a, b) => a + b, 0);
  return Math.round((sum / valid.length) * 10) / 10;
}

function maxOfValid(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  return Math.round(Math.max(...valid));
}

function percentDelta(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || !Number.isFinite(current) || !Number.isFinite(previous) || previous <= 0) {
    return null;
  }
  return Math.round(((current - previous) / previous) * 100);
}

function getArrayValue(arr: unknown, index: number): number | null {
  if (!Array.isArray(arr) || index < 0 || index >= arr.length) return null;
  return parseNullableNumber(arr[index]);
}

export function normalizeAirQualityResponse(
  raw: Record<string, unknown>,
  requestedForecastDays = 5,
): NormalizedAirQuality {
  const latitude = parseNullableNumber(raw.latitude) ?? 0;
  const longitude = parseNullableNumber(raw.longitude) ?? 0;
  const timezone = typeof raw.timezone === 'string' && raw.timezone.length > 0 ? raw.timezone : 'UTC';

  const currentRaw = (raw.current && typeof raw.current === 'object'
    ? raw.current
    : {}) as Record<string, unknown>;
  const currentUnits = (raw.current_units && typeof raw.current_units === 'object'
    ? raw.current_units
    : {}) as Record<string, unknown>;

  const pm25 = roundNullable(parseNullableNumber(currentRaw.pm2_5), 1);
  const pm10 = roundNullable(parseNullableNumber(currentRaw.pm10), 1);
  const co = roundNullable(parseNullableNumber(currentRaw.carbon_monoxide), 1);
  const no2 = roundNullable(parseNullableNumber(currentRaw.nitrogen_dioxide), 1);
  const so2 = roundNullable(parseNullableNumber(currentRaw.sulphur_dioxide), 1);
  const o3 = roundNullable(parseNullableNumber(currentRaw.ozone), 1);

  const usAqiRaw = parseNullableNumber(currentRaw.us_aqi);
  const euAqiRaw = parseNullableNumber(currentRaw.european_aqi);
  const usAqi = usAqiRaw !== null ? Math.round(usAqiRaw) : null;
  const euAqi = euAqiRaw !== null ? Math.round(euAqiRaw) : null;

  const usCat = classifyAqiCategory(usAqi, 'us_epa');
  const euCat = classifyAqiCategory(euAqi, 'eaqi');

  const updatedAt = typeof currentRaw.time === 'string' ? currentRaw.time : null;

  const hourlyRaw = (raw.hourly && typeof raw.hourly === 'object'
    ? raw.hourly
    : {}) as Record<string, unknown>;
  const times = Array.isArray(hourlyRaw.time) ? hourlyRaw.time : [];

  const hourly: NormalizedHourlyPoint[] = [];
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    if (typeof t !== 'string') continue;

    const hPm25 = roundNullable(getArrayValue(hourlyRaw.pm2_5, i), 1);
    const hPm10 = roundNullable(getArrayValue(hourlyRaw.pm10, i), 1);
    const hCo = roundNullable(getArrayValue(hourlyRaw.carbon_monoxide, i), 1);
    const hNo2 = roundNullable(getArrayValue(hourlyRaw.nitrogen_dioxide, i), 1);
    const hSo2 = roundNullable(getArrayValue(hourlyRaw.sulphur_dioxide, i), 1);
    const hO3 = roundNullable(getArrayValue(hourlyRaw.ozone, i), 1);
    const hUsAqiRaw = getArrayValue(hourlyRaw.us_aqi, i);
    const hEuAqiRaw = getArrayValue(hourlyRaw.european_aqi, i);

    const hCpcb = calculateStandardAqi(
      { pm25: hPm25, pm10: hPm10, co: hCo, no2: hNo2, so2: hSo2, o3: hO3 },
      'cpcb',
      { enforceCompleteness: false },
    );

    const cigsHourly = hPm25 !== null && hPm25 >= 0
      ? Math.round((hPm25 / (22 * 24)) * 10000) / 10000
      : null;

    hourly.push({
      time: t,
      pm25: hPm25,
      pm10: hPm10,
      co: hCo,
      no2: hNo2,
      so2: hSo2,
      o3: hO3,
      us_aqi: hUsAqiRaw !== null ? Math.round(hUsAqiRaw) : null,
      european_aqi: hEuAqiRaw !== null ? Math.round(hEuAqiRaw) : null,
      cpcb_aqi_estimate: hCpcb.aqi,
      cigarettes_hourly: cigsHourly,
    });
  }

  // Locate current timestamp index (or nearest preceding hour) for 24h deltas & forecast split
  let currentIdx = -1;
  if (updatedAt) {
    const hourPrefix = updatedAt.slice(0, 13);
    currentIdx = hourly.findIndex((p) => p.time.slice(0, 13) === hourPrefix);
  }
  const prevIdx = currentIdx >= 24 ? currentIdx - 24 : -1;
  const prevPoint = prevIdx >= 0 ? hourly[prevIdx] : null;

  const deltas24h = {
    pm25: percentDelta(pm25, prevPoint?.pm25 ?? null),
    pm10: percentDelta(pm10, prevPoint?.pm10 ?? null),
    co: percentDelta(co, prevPoint?.co ?? null),
    no2: percentDelta(no2, prevPoint?.no2 ?? null),
    so2: percentDelta(so2, prevPoint?.so2 ?? null),
    o3: percentDelta(o3, prevPoint?.o3 ?? null),
  };

  // Group future days starting at current local date
  const todayDateStr = updatedAt ? updatedAt.slice(0, 10) : (hourly[0]?.time.slice(0, 10) ?? '');
  const dayMap = new Map<string, NormalizedHourlyPoint[]>();
  for (const pt of hourly) {
    const dateKey = pt.time.slice(0, 10);
    if (todayDateStr && dateKey < todayDateStr) continue;
    const list = dayMap.get(dateKey);
    if (list) list.push(pt);
    else dayMap.set(dateKey, [pt]);
  }

  const forecast: NormalizedForecastDay[] = [];
  const sortedDates = Array.from(dayMap.keys()).sort().slice(0, Math.min(Math.max(requestedForecastDays, 1), 7));
  for (const dateKey of sortedDates) {
    const pts = dayMap.get(dateKey) ?? [];
    const pm25Avg = meanOfValid(pts.map((p) => p.pm25));
    const pm25Max = maxOfValid(pts.map((p) => p.pm25));
    const pm10Avg = meanOfValid(pts.map((p) => p.pm10));
    const o3Avg = meanOfValid(pts.map((p) => p.o3));
    const no2Avg = meanOfValid(pts.map((p) => p.no2));
    const so2Avg = meanOfValid(pts.map((p) => p.so2));
    const coAvg = meanOfValid(pts.map((p) => p.co));
    const usAqiMax = maxOfValid(pts.map((p) => p.us_aqi));
    const usAqiAvg = meanOfValid(pts.map((p) => p.us_aqi));
    const euAqiMax = maxOfValid(pts.map((p) => p.european_aqi));
    const euAqiAvg = meanOfValid(pts.map((p) => p.european_aqi));

    const cpcbDay = calculateStandardAqi(
      { pm25: pm25Avg, pm10: pm10Avg, o3: o3Avg, no2: no2Avg, so2: so2Avg, co: coAvg },
      'cpcb',
      { enforceCompleteness: false },
    );

    const usDayCat = classifyAqiCategory(usAqiMax, 'us_epa');
    const euDayCat = classifyAqiCategory(euAqiMax, 'eaqi');

    forecast.push({
      date: dateKey,
      is_forecast: true,
      pm25_avg: pm25Avg,
      pm25_max: pm25Max,
      pm10_avg: pm10Avg,
      o3_avg: o3Avg,
      no2_avg: no2Avg,
      so2_avg: so2Avg,
      co_avg: coAvg,
      us_aqi_max: usAqiMax,
      us_aqi_avg: usAqiAvg !== null ? Math.round(usAqiAvg) : null,
      us_aqi_category: usDayCat?.label ?? null,
      european_aqi_max: euAqiMax,
      european_aqi_avg: euAqiAvg !== null ? Math.round(euAqiAvg) : null,
      european_aqi_category: euDayCat?.label ?? null,
      cpcb_aqi_estimate: cpcbDay.aqi,
      daily_cigarettes_assumed_24h: calculateDailyCigarettes(pm25Avg),
      valid_hours: pts.filter((p) => p.pm25 !== null).length,
      total_hours: pts.length,
    });
  }

  const cpcbCalc = calculateStandardAqi(
    { pm25, pm10, co, no2, so2, o3 },
    'cpcb',
    { enforceCompleteness: true },
  );
  const usEpaCalc = calculateStandardAqi(
    { pm25, pm10, co, no2, so2, o3 },
    'us_epa',
    { enforceCompleteness: false },
  );

  return {
    coordinates: { latitude, longitude },
    timezone,
    source: 'Open-Meteo (Copernicus CAMS)',
    source_type: 'model_estimate',
    attribution: 'Air quality data provided by Open-Meteo, using Copernicus Atmosphere Monitoring Service (CAMS) data.',
    notice:
      'Open-Meteo values are atmospheric model estimates (CAMS), not official CPCB or EPA ground-station regulatory readings.',
    updated_at: updatedAt,
    units: {
      pm25: typeof currentUnits.pm2_5 === 'string' ? currentUnits.pm2_5 : 'µg/m³',
      pm10: typeof currentUnits.pm10 === 'string' ? currentUnits.pm10 : 'µg/m³',
      co: typeof currentUnits.carbon_monoxide === 'string' ? currentUnits.carbon_monoxide : 'µg/m³',
      no2: typeof currentUnits.nitrogen_dioxide === 'string' ? currentUnits.nitrogen_dioxide : 'µg/m³',
      so2: typeof currentUnits.sulphur_dioxide === 'string' ? currentUnits.sulphur_dioxide : 'µg/m³',
      o3: typeof currentUnits.ozone === 'string' ? currentUnits.ozone : 'µg/m³',
      us_aqi: typeof currentUnits.us_aqi === 'string' ? currentUnits.us_aqi : 'US AQI',
      european_aqi: typeof currentUnits.european_aqi === 'string' ? currentUnits.european_aqi : 'EAQI',
    },
    current: {
      pm25,
      pm10,
      co,
      no2,
      so2,
      o3,
      us_aqi: usAqi,
      us_aqi_category: usCat?.label ?? null,
      us_aqi_category_key: usCat?.key ?? null,
      us_aqi_source_type: 'provider_reported',
      european_aqi: euAqi,
      european_aqi_category: euCat?.label ?? null,
      european_aqi_category_key: euCat?.key ?? null,
      european_aqi_source_type: 'provider_reported',
      daily_cigarettes: calculateDailyCigarettes(pm25),
      advisory_us: getHealthAdvisory(usCat?.key ?? null, 'us_epa'),
      advisory_eaqi: getHealthAdvisory(euCat?.key ?? null, 'eaqi'),
    },
    deltas_24h: deltas24h,
    calculated_aqi: {
      cpcb: cpcbCalc,
      us_epa: usEpaCalc,
      note: 'Calculated from current model-estimated pollutant concentrations (single-hour snapshot). Official regulatory AQI requires 24-hour/8-hour station averaging.',
    },
    hourly,
    forecast,
  };
}

export async function getAirQuality(
  latitude: number,
  longitude: number,
  forecastDays = 5,
  pastDays = 2,
): Promise<NormalizedAirQuality> {
  const safeForecast = Math.min(Math.max(Math.round(forecastDays), 1), 7);
  const safePast = Math.min(Math.max(Math.round(pastDays), 0), 30);
  const key = `aq:${latitude.toFixed(4)}:${longitude.toFixed(4)}:f${safeForecast}:p${safePast}`;
  const cached = getCached<NormalizedAirQuality>(key);
  if (cached) return cached;

  const url = new URL(AIR_QUALITY_URL);
  url.searchParams.set('latitude', latitude.toFixed(4));
  url.searchParams.set('longitude', longitude.toFixed(4));
  url.searchParams.set('current', POLLUTANT_VARS);
  url.searchParams.set('hourly', POLLUTANT_VARS);
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', String(safeForecast));
  url.searchParams.set('past_days', String(safePast));

  const raw = await fetchJsonSafe(url, 'Open-Meteo Air Quality API');
  const normalized = normalizeAirQualityResponse(raw, safeForecast);
  setCached(key, normalized, CACHE_TTL_MS);
  return normalized;
}

export async function getForecast(
  latitude: number,
  longitude: number,
  days = 5,
): Promise<{
  coordinates: { latitude: number; longitude: number };
  timezone: string;
  source: string;
  source_type: 'model_forecast';
  notice: string;
  days: NormalizedForecastDay[];
}> {
  const safeDays = Math.min(Math.max(Math.round(days), 1), 7);
  const data = await getAirQuality(latitude, longitude, safeDays, 0);
  return {
    coordinates: data.coordinates,
    timezone: data.timezone,
    source: data.source,
    source_type: 'model_forecast',
    notice: 'Forecast values are CAMS atmospheric model predictions, not confirmed measurements.',
    days: data.forecast,
  };
}

export async function getHourlyData(
  latitude: number,
  longitude: number,
  days = 2,
): Promise<{
  coordinates: { latitude: number; longitude: number };
  timezone: string;
  source: string;
  source_type: 'model_history';
  notice: string;
  days_requested: number;
  current_time: string | null;
  hourly: NormalizedHourlyPoint[];
  units: NormalizedAirQuality['units'];
}> {
  const safeDays = Math.min(Math.max(Math.round(days), 1), 30);
  const data = await getAirQuality(latitude, longitude, 1, safeDays);

  // Filter hourly points strictly up to current_time (historical/past window only)
  const cutoffTime = data.updated_at;
  const pastHours = cutoffTime
    ? data.hourly.filter((h) => h.time <= cutoffTime)
    : data.hourly;

  // Return last `days * 24` hours if available
  const maxPoints = safeDays * 24 + 1;
  const sliced = pastHours.length > maxPoints ? pastHours.slice(pastHours.length - maxPoints) : pastHours;

  return {
    coordinates: data.coordinates,
    timezone: data.timezone,
    source: data.source,
    source_type: 'model_history',
    notice:
      'Historical series reflects Open-Meteo / Copernicus CAMS model archive values. Missing hours remain empty gaps and are never replaced with zero.',
    days_requested: safeDays,
    current_time: data.updated_at,
    hourly: sliced,
    units: data.units,
  };
}
