import { classifyAqiCategory } from './aqiService';
import { parseNullableNumber } from '../utils/validators';
import { UpstreamApiError } from './openMeteoService';

const WAQI_BASE_URL = 'https://api.waqi.info/feed';
const REQUEST_TIMEOUT_MS = 10_000;

export function isWaqiConfigured(): boolean {
  const token = process.env.WAQI_API_TOKEN;
  return typeof token === 'string' && token.trim().length > 0;
}

export interface WaqiStationData {
  source: 'World Air Quality Index (WAQI)';
  source_type: 'station_observation';
  station_name: string | null;
  station_url: string | null;
  updated_at: string | null;
  aqi: number | null;
  aqi_category: string | null;
  dominant_pollutant: string | null;
  // Note: WAQI returns individual pollutant sub-indices (IAQI), not guaranteed raw µg/m³ concentrations.
  pollutant_iaqi: {
    pm25: number | null;
    pm10: number | null;
    no2: number | null;
    so2: number | null;
    co: number | null;
    o3: number | null;
  };
  notice: string;
  attributions: string[];
}

export async function getWaqiStationFeed(
  latitude: number,
  longitude: number,
): Promise<WaqiStationData> {
  const token = process.env.WAQI_API_TOKEN?.trim();
  if (!token) {
    throw new UpstreamApiError(
      'WAQI station observations are not configured on this server (optional WAQI_API_TOKEN is missing).',
      503,
      'waqi_not_configured',
    );
  }

  const url = `${WAQI_BASE_URL}/geo:${latitude.toFixed(4)};${longitude.toFixed(4)}/?token=${encodeURIComponent(token)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });
  } catch (err: unknown) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'TimeoutError' || name === 'AbortError') {
      throw new UpstreamApiError('WAQI station lookup timed out.', 504, 'timeout');
    }
    throw new UpstreamApiError('Unable to reach WAQI service.', 502, 'network_error');
  }

  if (!response.ok) {
    throw new UpstreamApiError('WAQI service returned an unexpected error.', 502, 'upstream_http_error');
  }

  let body: Record<string, unknown>;
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new UpstreamApiError('WAQI returned invalid JSON.', 502, 'invalid_json');
  }

  if (body.status !== 'ok' || !body.data || typeof body.data !== 'object') {
    throw new UpstreamApiError('No WAQI monitoring station data available for these coordinates.', 404, 'not_found');
  }

  const data = body.data as Record<string, unknown>;
  const iaqi = (data.iaqi && typeof data.iaqi === 'object' ? data.iaqi : {}) as Record<string, unknown>;

  const readIaqi = (key: string): number | null => {
    const entry = iaqi[key];
    if (!entry || typeof entry !== 'object') return null;
    return parseNullableNumber((entry as Record<string, unknown>).v);
  };

  const aqiRaw = parseNullableNumber(data.aqi);
  const aqi = aqiRaw !== null ? Math.round(aqiRaw) : null;
  const cat = classifyAqiCategory(aqi, 'us_epa');

  const cityObj = (data.city && typeof data.city === 'object' ? data.city : {}) as Record<string, unknown>;
  const timeObj = (data.time && typeof data.time === 'object' ? data.time : {}) as Record<string, unknown>;
  const rawAttributions = Array.isArray(data.attributions) ? data.attributions : [];
  const attributions = rawAttributions
    .map((a) => (a && typeof a === 'object' && typeof (a as Record<string, unknown>).name === 'string'
      ? (a as Record<string, unknown>).name as string
      : null))
    .filter((s): s is string => s !== null);

  return {
    source: 'World Air Quality Index (WAQI)',
    source_type: 'station_observation',
    station_name: typeof cityObj.name === 'string' ? cityObj.name : null,
    station_url: typeof cityObj.url === 'string' ? cityObj.url : null,
    updated_at: typeof timeObj.iso === 'string' ? timeObj.iso : (typeof timeObj.s === 'string' ? timeObj.s : null),
    aqi,
    aqi_category: cat?.label ?? null,
    dominant_pollutant: typeof data.dominentpol === 'string' ? data.dominentpol : null,
    pollutant_iaqi: {
      pm25: readIaqi('pm25'),
      pm10: readIaqi('pm10'),
      no2: readIaqi('no2'),
      so2: readIaqi('so2'),
      co: readIaqi('co'),
      o3: readIaqi('o3'),
    },
    notice:
      'WAQI provides monitoring-station AQI and individual sub-indices (IAQI), not raw µg/m³ concentrations. Sub-index values are not converted directly into cigarette equivalence.',
    attributions,
  };
}
