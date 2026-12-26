export type AqiStandard = 'US EPA' | 'India CPCB' | 'European AQI';
export type BackendStandard = 'cpcb' | 'us_epa';
export type DataProvider = 'open-meteo' | 'waqi';

export type AppRoute =
  | 'landing'
  | 'overview'
  | 'explore'
  | 'aqi-calculator'
  | 'cigarette-calculator'
  | 'compare'
  | 'trends'
  | 'forecast'
  | 'methodology'
  | 'settings'
  | 'license';

export type AqiCategoryKey =
  | 'good'
  | 'satisfactory'
  | 'moderate'
  | 'poor'
  | 'very-poor'
  | 'severe';

/** Coordinate-only location metadata (never contains hardcoded environmental readings). */
export interface LocationRef {
  id: string;
  name: string;
  admin1?: string | null;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string | null;
}

export interface PollutantReadings {
  pm25: number | null; // µg/m³
  pm10: number | null; // µg/m³
  co: number | null;   // µg/m³
  no2: number | null;  // µg/m³
  so2: number | null;  // µg/m³
  o3: number | null;   // µg/m³
}

export interface PollutantDeltas {
  pm25: number | null;
  pm10: number | null;
  co: number | null;
  no2: number | null;
  so2: number | null;
  o3: number | null;
}

export interface AqiAdvisory {
  general: string;
  sensitive: string;
  disclaimer: string;
}

export interface SubIndexDetail {
  key: string;
  label: string;
  concentration: number;
  unit: string;
  sub_index: number;
  exceeds_upper_breakpoint: boolean;
  averaging_period: string;
}

export interface StandardAqiOutput {
  standard: BackendStandard;
  standard_label: string;
  status: 'calculated' | 'unavailable';
  aqi: number | null;
  category: string | null;
  category_key: string | null;
  dominant_pollutant: string | null;
  dominant_label: string | null;
  exceeds_upper_breakpoint: boolean;
  sub_indices: Record<string, number | null>;
  details: SubIndexDetail[];
  reason?: string;
  advisory: AqiAdvisory | null;
  source?: string;
  source_type?: string;
}

export interface HourlyPoint {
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

export interface ForecastDay {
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

export interface AirQualityPayload {
  provider: 'open-meteo';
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
    advisory_us: AqiAdvisory | null;
    advisory_eaqi: AqiAdvisory | null;
  };
  deltas_24h: PollutantDeltas;
  calculated_aqi: {
    cpcb: StandardAqiOutput;
    us_epa: StandardAqiOutput;
    note: string;
  };
  hourly: HourlyPoint[];
  forecast: ForecastDay[];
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

export interface ForecastResponse {
  coordinates: { latitude: number; longitude: number };
  timezone: string;
  source: string;
  source_type: 'model_forecast';
  notice: string;
  days: ForecastDay[];
}

export interface HistoryResponse {
  coordinates: { latitude: number; longitude: number };
  timezone: string;
  source: string;
  source_type: 'model_history';
  notice: string;
  days_requested: number;
  current_time: string | null;
  hourly: HourlyPoint[];
  units: AirQualityPayload['units'];
}

export interface CigaretteDurationResponse {
  mode: 'duration';
  pm25: number;
  exposure_hours: number;
  daily_equivalent: number;
  exposure_equivalent: number;
  unit: string;
  reference_pm25: number;
  scientific_basis: string;
  formula_daily: string;
  formula_exposure: string;
  disclaimer: string;
}

export interface CigaretteCumulativeResponse {
  mode: 'cumulative';
  total_hours_input: number;
  valid_hours: number;
  missing_hours: number;
  average_pm25: number | null;
  cumulative_equivalent: number | null;
  unit: string;
  reference_pm25: number;
  scientific_basis: string;
  disclaimer: string;
  warning?: string;
}

export interface AqiToCigarettesResponse {
  direction: 'aqi_to_cigarettes';
  standard: BackendStandard;
  standard_label: string;
  input_aqi: number;
  exposure_hours: number;
  estimated_pm25: number;
  category: string | null;
  category_key: string | null;
  daily_cigarettes: number;
  exposure_cigarettes: number;
  reference_pm25: number;
  assumption_note: string;
  disclaimer: string;
}

export interface CigarettesToAqiResponse {
  direction: 'cigarettes_to_aqi';
  standard: BackendStandard;
  standard_label: string;
  input_cigarettes: number;
  exposure_hours: number;
  estimated_pm25: number;
  daily_equivalent_cigarettes: number;
  estimated_aqi: number | null;
  category: string | null;
  category_key: string | null;
  exceeds_upper_breakpoint: boolean;
  advisory: AqiAdvisory | null;
  reference_pm25: number;
  assumption_note: string;
  disclaimer: string;
}

export interface CompareLocationEntry {
  id: string;
  name: string;
  admin1: string | null;
  country: string;
  latitude: number;
  longitude: number;
  status: 'ok' | 'error';
  error?: string;
  source?: string;
  source_type?: 'model_estimate';
  updated_at?: string | null;
  timezone?: string;
  current?: AirQualityPayload['current'];
  calculated_aqi?: AirQualityPayload['calculated_aqi'];
  units?: AirQualityPayload['units'];
}

export interface CompareResponse {
  source: string;
  attribution: string;
  notice: string;
  locations: CompareLocationEntry[];
}

export interface HealthCapabilities {
  open_meteo: boolean;
  waqi: boolean;
  gemini: boolean;
}

export interface GeoSearchResult {
  id: string;
  name: string;
  admin1?: string | null;
  country: string;
  country_code?: string | null;
  latitude: number;
  longitude: number;
  timezone?: string | null;
}

export interface AqiCategoryMeta {
  key: AqiCategoryKey;
  label: string;
  colorHex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  badgeClass: string;
  generalAdvice: string;
  sensitiveAdvice: string;
  actions: string[];
}
