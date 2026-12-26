export type AqiStandard = 'US EPA' | 'India CPCB' | 'European AQI';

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
  | 'settings';

export type AqiCategoryKey =
  | 'good'
  | 'satisfactory'
  | 'moderate'
  | 'poor'
  | 'very-poor'
  | 'severe';

export interface PollutantReadings {
  pm25: number; // µg/m³
  pm10: number; // µg/m³
  co: number;   // µg/m³
  no2: number;  // µg/m³
  so2: number;  // µg/m³
  o3: number;   // µg/m³
}

export interface PollutantDeltas {
  pm25: number; // percent vs 24h
  pm10: number;
  co: number;
  no2: number;
  so2: number;
  o3: number;
}

export interface HourlyPoint {
  time: string;
  label: string;
  pm25: number;
  pm10: number;
  aqiUs: number;
  aqiCpcb: number;
  cigarettes: number;
}

export interface ForecastDay {
  date: string;
  dayLabel: string;
  shortDate: string;
  aqiUs: number;
  aqiCpcb: number;
  pm25: number;
  pm10: number;
  o3: number;
  no2: number;
  cigarettes: number;
}

export interface CityAirData {
  id: string;
  name: string;
  region: string;
  country: string;
  fullName: string;
  lat: number;
  lon: number;
  timezone: string;
  usAqi: number;
  cpcbAqi: number;
  europeanAqi: number;
  pollutants: PollutantReadings;
  deltas: PollutantDeltas;
  updatedAt: string;
  isLive?: boolean;
  hourly24h: HourlyPoint[];
  hourly48h: HourlyPoint[];
  hourly7d: HourlyPoint[];
  forecast: ForecastDay[];
}

export interface GeoSearchResult {
  id: string;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string;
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

export interface AqiCalculationResult {
  standard: AqiStandard;
  aqi: number;
  category: AqiCategoryMeta;
  dominantPollutant: keyof PollutantReadings;
  dominantLabel: string;
  subIndices: Record<keyof PollutantReadings, number>;
  scaleMax: number;
}
