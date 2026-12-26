import {
  AirQualityPayload,
  AqiCategoryKey,
  AqiCategoryMeta,
  AqiStandard,
} from '../types/airpulse';

export const POLLUTANT_LABELS = {
  pm25: 'PM2.5',
  pm10: 'PM10',
  co: 'CO',
  no2: 'NO2',
  so2: 'SO2',
  o3: 'O3',
  nh3: 'NH3',
  pb: 'Pb',
} as const;

export const AQI_CATEGORIES: Record<AqiCategoryKey, AqiCategoryMeta> = {
  good: {
    key: 'good',
    label: 'Good',
    colorHex: '#20D6A1',
    bgClass: 'bg-aqi-good',
    textClass: 'text-aqi-good',
    borderClass: 'border-aqi-good/40',
    badgeClass: 'bg-aqi-good text-on-aqi-good',
    generalAdvice: 'Air quality is considered good. Normal outdoor activities are generally appropriate.',
    sensitiveAdvice: 'No special precautions are generally needed.',
    actions: ['Ventilate indoors with fresh outdoor air', 'Suitable for normal outdoor exercise'],
  },
  satisfactory: {
    key: 'satisfactory',
    label: 'Satisfactory',
    colorHex: '#A3D977',
    bgClass: 'bg-aqi-satisfactory',
    textClass: 'text-aqi-satisfactory',
    borderClass: 'border-aqi-satisfactory/40',
    badgeClass: 'bg-aqi-satisfactory text-on-aqi-satisfactory',
    generalAdvice: 'Generally acceptable, though unusually sensitive individuals may notice minor discomfort.',
    sensitiveAdvice: 'Monitor symptoms during prolonged strenuous outdoor activity.',
    actions: ['Maintain normal outdoor plans with mild awareness', 'Prefer lower-traffic routes for long walks'],
  },
  moderate: {
    key: 'moderate',
    label: 'Moderate',
    colorHex: '#F5B942',
    bgClass: 'bg-aqi-moderate',
    textClass: 'text-aqi-moderate',
    borderClass: 'border-aqi-moderate/40',
    badgeClass: 'bg-aqi-moderate text-on-aqi-moderate',
    generalAdvice: 'People with asthma, lung disease, children, and older adults should consider reducing prolonged outdoor exertion.',
    sensitiveAdvice: 'Limit prolonged heavy exertion and keep necessary medication accessible.',
    actions: ['Schedule intense exercise away from peak traffic hours', 'Monitor symptoms if sensitive to particulates'],
  },
  poor: {
    key: 'poor',
    label: 'Poor',
    colorHex: '#FF944D',
    bgClass: 'bg-aqi-poor',
    textClass: 'text-aqi-poor',
    borderClass: 'border-aqi-poor/40',
    badgeClass: 'bg-aqi-poor text-on-aqi-poor',
    generalAdvice: 'Prolonged outdoor exposure may cause discomfort. Consider limiting strenuous outdoor activities.',
    sensitiveAdvice: 'Avoid prolonged outdoor exertion and consider wearing a well-fitted N95/FFP2 mask outdoors.',
    actions: ['Wear a well-fitted N95/FFP2 mask near traffic', 'Keep indoor windows closed during peak pollution hours'],
  },
  'very-poor': {
    key: 'very-poor',
    label: 'Very Poor',
    colorHex: '#FF704F',
    bgClass: 'bg-aqi-very-poor',
    textClass: 'text-aqi-very-poor',
    borderClass: 'border-aqi-very-poor/40',
    badgeClass: 'bg-aqi-very-poor text-on-aqi-very-poor',
    generalAdvice: 'Reduce prolonged outdoor exposure, especially for sensitive groups.',
    sensitiveAdvice: 'Stay indoors in clean filtered air and avoid strenuous outdoor activity.',
    actions: ['Use HEPA air filtration indoors if available', 'Wear a snug-fitting N95/FFP2 respirator outdoors'],
  },
  severe: {
    key: 'severe',
    label: 'Severe',
    colorHex: '#E7475D',
    bgClass: 'bg-aqi-severe',
    textClass: 'text-aqi-severe',
    borderClass: 'border-aqi-severe/40',
    badgeClass: 'bg-aqi-severe text-on-aqi-severe',
    generalAdvice: 'Recommend avoiding strenuous outdoor activity and following local public-health guidance.',
    sensitiveAdvice: 'Remain indoors with closed windows and consult local health guidance if symptoms occur.',
    actions: ['Keep windows sealed and run indoor filtration', 'Postpone non-essential strenuous outdoor activity'],
  },
};

export const UNAVAILABLE_CATEGORY_META: AqiCategoryMeta = {
  key: 'moderate',
  label: 'Unavailable',
  colorHex: '#64748B',
  bgClass: 'bg-surface-elevated',
  textClass: 'text-text-tertiary',
  borderClass: 'border-border-subtle',
  badgeClass: 'bg-surface-elevated text-text-secondary border border-border-subtle',
  generalAdvice: 'Air quality reading is unavailable for this dataset.',
  sensitiveAdvice: 'Check local official monitoring stations for current advisories.',
  actions: ['Retry fetching live data later'],
};

export function getAqiCategory(aqi: number | null | undefined, standard: AqiStandard = 'US EPA'): AqiCategoryMeta {
  if (aqi === null || aqi === undefined || !Number.isFinite(aqi)) {
    return UNAVAILABLE_CATEGORY_META;
  }

  if (standard === 'European AQI') {
    if (aqi <= 20) return { ...AQI_CATEGORIES.good, label: 'Good' };
    if (aqi <= 40) return { ...AQI_CATEGORIES.satisfactory, label: 'Fair' };
    if (aqi <= 60) return { ...AQI_CATEGORIES.moderate, label: 'Moderate' };
    if (aqi <= 80) return { ...AQI_CATEGORIES.poor, label: 'Poor' };
    if (aqi <= 100) return { ...AQI_CATEGORIES['very-poor'], label: 'Very Poor' };
    return { ...AQI_CATEGORIES.severe, label: 'Extremely Poor' };
  }

  if (standard === 'India CPCB') {
    if (aqi <= 50) return AQI_CATEGORIES.good;
    if (aqi <= 100) return AQI_CATEGORIES.satisfactory;
    if (aqi <= 200) return AQI_CATEGORIES.moderate;
    if (aqi <= 300) return AQI_CATEGORIES.poor;
    if (aqi <= 400) return AQI_CATEGORIES['very-poor'];
    return AQI_CATEGORIES.severe;
  }

  // US EPA standard labels
  if (aqi <= 50) return { ...AQI_CATEGORIES.good, label: 'Good' };
  if (aqi <= 100) return { ...AQI_CATEGORIES.satisfactory, label: 'Moderate' };
  if (aqi <= 150) return { ...AQI_CATEGORIES.moderate, label: 'Sensitive Groups' };
  if (aqi <= 200) return { ...AQI_CATEGORIES.poor, label: 'Unhealthy' };
  if (aqi <= 300) return { ...AQI_CATEGORIES['very-poor'], label: 'Very Unhealthy' };
  return { ...AQI_CATEGORIES.severe, label: 'Hazardous' };
}

export function getCategoryByKey(key: string | null | undefined, labelOverride?: string | null): AqiCategoryMeta {
  if (!key || !(key in AQI_CATEGORIES)) {
    return UNAVAILABLE_CATEGORY_META;
  }
  const meta = AQI_CATEGORIES[key as AqiCategoryKey];
  return labelOverride ? { ...meta, label: labelOverride } : meta;
}

export function getDisplayAqiFromPayload(
  payload: AirQualityPayload | null | undefined,
  standard: AqiStandard,
): number | null {
  if (!payload) return null;
  if (standard === 'India CPCB') return payload.calculated_aqi.cpcb.aqi;
  if (standard === 'European AQI') return payload.current.european_aqi;
  return payload.current.us_aqi;
}

export function formatPollutantValue(val: number | null | undefined, decimals = 1): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return 'Unavailable';
  return decimals === 0 ? String(Math.round(val)) : val.toFixed(decimals);
}

export function formatCigarettes(val: number | null | undefined, decimals = 2): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return 'Unavailable';
  return val.toFixed(decimals);
}

export function formatTimestamp(ts: string | null | undefined): string {
  if (!ts) return 'Unavailable';
  const normalized = ts.replace('T', ' ');
  return normalized.length > 16 ? normalized.slice(0, 16) : normalized;
}
