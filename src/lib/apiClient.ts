import {
  AirQualityPayload,
  AqiToCigarettesResponse,
  BackendStandard,
  CigaretteCumulativeResponse,
  CigaretteDurationResponse,
  CigarettesToAqiResponse,
  CompareResponse,
  ForecastResponse,
  GeoSearchResult,
  HealthCapabilities,
  HistoryResponse,
  LocationRef,
  StandardAqiOutput,
  WaqiStationData,
} from '../types/airpulse';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError('Unable to connect to the AirPulse server. Please retry.', 0, 'network_error');
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    if (!response.ok) {
      throw new ApiError(`Request failed (HTTP ${response.status}).`, response.status);
    }
    throw new ApiError('Server returned an unexpected response format.', 502);
  }

  if (!response.ok) {
    const rec = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
    const msg =
      typeof rec.error === 'string' && rec.error.trim().length > 0
        ? rec.error
        : `Request failed (HTTP ${response.status}).`;
    const code = typeof rec.code === 'string' ? rec.code : undefined;
    throw new ApiError(msg, response.status, code);
  }

  return data as T;
}

export async function fetchHealth(): Promise<{ status: string; capabilities: HealthCapabilities }> {
  return requestJson('/api/health');
}

export async function geocodeSearch(query: string): Promise<GeoSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const data = await requestJson<{ results: GeoSearchResult[] }>(
    `/api/geocode?q=${encodeURIComponent(trimmed)}&count=8`,
  );
  return Array.isArray(data.results) ? data.results : [];
}

export async function fetchAirQuality(
  latitude: number,
  longitude: number,
  options?: { forecastDays?: number; pastDays?: number },
): Promise<AirQualityPayload> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    forecast_days: String(options?.forecastDays ?? 5),
    past_days: String(options?.pastDays ?? 2),
  });
  return requestJson<AirQualityPayload>(`/api/air-quality?${params.toString()}`);
}

export async function fetchWaqiStation(
  latitude: number,
  longitude: number,
): Promise<WaqiStationData> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
  });
  return requestJson<WaqiStationData>(`/api/waqi?${params.toString()}`);
}

export async function fetchForecast(
  latitude: number,
  longitude: number,
  days = 5,
): Promise<ForecastResponse> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    days: String(days),
  });
  return requestJson<ForecastResponse>(`/api/forecast?${params.toString()}`);
}

export async function fetchHistory(
  latitude: number,
  longitude: number,
  days = 2,
): Promise<HistoryResponse> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    days: String(days),
  });
  return requestJson<HistoryResponse>(`/api/history?${params.toString()}`);
}

export async function postCalculateAqi(payload: {
  standard: BackendStandard;
  pollutants: Record<string, number | null>;
  enforce_completeness: boolean;
}): Promise<StandardAqiOutput> {
  return requestJson<StandardAqiOutput>('/api/aqi', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function postCalculateCigarettesDuration(payload: {
  pm25: number;
  exposure_hours: number;
}): Promise<CigaretteDurationResponse> {
  return requestJson<CigaretteDurationResponse>('/api/calculate/cigarette-equivalent', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function postCalculateCigarettesCumulative(payload: {
  hourly_pm25: Array<number | null>;
  hours_per_reading?: number;
}): Promise<CigaretteCumulativeResponse> {
  return requestJson<CigaretteCumulativeResponse>('/api/calculate/cigarette-equivalent', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function postAqiToCigarettes(payload: {
  aqi: number;
  standard: BackendStandard;
  exposure_hours: number;
}): Promise<AqiToCigarettesResponse> {
  return requestJson<AqiToCigarettesResponse>('/api/calculate/aqi-cigarette-converter', {
    method: 'POST',
    body: JSON.stringify({ direction: 'aqi_to_cigarettes', ...payload }),
  });
}

export async function postCigarettesToAqi(payload: {
  cigarettes: number;
  standard: BackendStandard;
  exposure_hours: number;
}): Promise<CigarettesToAqiResponse> {
  return requestJson<CigarettesToAqiResponse>('/api/calculate/aqi-cigarette-converter', {
    method: 'POST',
    body: JSON.stringify({ direction: 'cigarettes_to_aqi', ...payload }),
  });
}

export async function postCompareLocations(locations: LocationRef[]): Promise<CompareResponse> {
  return requestJson<CompareResponse>('/api/compare', {
    method: 'POST',
    body: JSON.stringify({
      locations: locations.map((l) => ({
        id: l.id,
        name: l.name,
        admin1: l.admin1 ?? null,
        country: l.country,
        latitude: l.latitude,
        longitude: l.longitude,
      })),
    }),
  });
}

export async function postAiExplain(payload: {
  mode: 'single' | 'comparison';
  location_label?: string;
  data: Record<string, unknown>;
}): Promise<{ explanation: string; model: string }> {
  return requestJson<{ explanation: string; model: string }>('/api/ai/explain', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
