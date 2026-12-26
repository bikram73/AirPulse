import {
  AqiCalculationResult,
  AqiCategoryKey,
  AqiCategoryMeta,
  AqiStandard,
  PollutantReadings,
} from '../types/airpulse';

type Breakpoint = [cLo: number, cHi: number, iLo: number, iHi: number];

// Official US EPA AQI breakpoints (adapted to µg/m³ for gases where needed for direct input)
const US_EPA_BREAKPOINTS: Record<keyof PollutantReadings, Breakpoint[]> = {
  // PM2.5 24-hour (µg/m³)
  pm25: [
    [0, 12.0, 0, 50],
    [12.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 150.4, 151, 200],
    [150.5, 250.4, 201, 300],
    [250.5, 350.4, 301, 400],
    [350.5, 500.4, 401, 500],
  ],
  // PM10 24-hour (µg/m³)
  pm10: [
    [0, 54, 0, 50],
    [55, 154, 51, 100],
    [155, 254, 101, 150],
    [255, 354, 151, 200],
    [355, 424, 201, 300],
    [425, 504, 301, 400],
    [505, 604, 401, 500],
  ],
  // O3 8-hour (µg/m³ approx from ppb: 1 ppb ≈ 1.96 µg/m³)
  o3: [
    [0, 106, 0, 50],
    [107, 137, 51, 100],
    [138, 167, 101, 150],
    [168, 206, 151, 200],
    [207, 392, 201, 300],
    [393, 600, 301, 500],
  ],
  // NO2 1-hour (µg/m³ approx from ppb: 1 ppb ≈ 1.88 µg/m³)
  no2: [
    [0, 100, 0, 50],
    [101, 188, 51, 100],
    [189, 677, 101, 150],
    [678, 1220, 151, 200],
    [1221, 2348, 201, 300],
    [2349, 3850, 301, 500],
  ],
  // SO2 1-hour (µg/m³ approx from ppb: 1 ppb ≈ 2.62 µg/m³)
  so2: [
    [0, 92, 0, 50],
    [93, 196, 51, 100],
    [197, 485, 101, 150],
    [486, 796, 151, 200],
    [797, 1582, 201, 300],
    [1583, 2630, 301, 500],
  ],
  // CO 8-hour (µg/m³ approx from ppm: 1 ppm ≈ 1145 µg/m³)
  co: [
    [0, 5038, 0, 50],
    [5039, 10763, 51, 100],
    [10764, 14198, 101, 150],
    [14199, 17633, 151, 200],
    [17634, 34808, 201, 300],
    [34809, 57708, 301, 500],
  ],
};

// Official India CPCB NAQI breakpoints (µg/m³)
const INDIA_CPCB_BREAKPOINTS: Record<keyof PollutantReadings, Breakpoint[]> = {
  // PM2.5 24-hour
  pm25: [
    [0, 30, 0, 50],
    [30, 60, 51, 100],
    [60, 90, 101, 200],
    [90, 120, 201, 300],
    [120, 250, 301, 400],
    [250, 500, 401, 500],
  ],
  // PM10 24-hour
  pm10: [
    [0, 50, 0, 50],
    [50, 100, 51, 100],
    [100, 250, 101, 200],
    [250, 350, 201, 300],
    [350, 430, 301, 400],
    [430, 600, 401, 500],
  ],
  // NO2 24-hour
  no2: [
    [0, 40, 0, 50],
    [40, 80, 51, 100],
    [80, 180, 101, 200],
    [180, 280, 201, 300],
    [280, 400, 301, 400],
    [400, 800, 401, 500],
  ],
  // SO2 24-hour
  so2: [
    [0, 40, 0, 50],
    [40, 80, 51, 100],
    [80, 380, 101, 200],
    [380, 800, 201, 300],
    [800, 1600, 301, 400],
    [1600, 2400, 401, 500],
  ],
  // O3 8-hour
  o3: [
    [0, 50, 0, 50],
    [50, 100, 51, 100],
    [100, 168, 101, 200],
    [168, 208, 201, 300],
    [208, 748, 301, 400],
    [748, 1000, 401, 500],
  ],
  // CO 8-hour (µg/m³: CPCB is 0-1-2-10-17-34 mg/m³)
  co: [
    [0, 1000, 0, 50],
    [1000, 2000, 51, 100],
    [2000, 10000, 101, 200],
    [10000, 17000, 201, 300],
    [17000, 34000, 301, 400],
    [34000, 50000, 401, 500],
  ],
};

// European AQI (EAQI) simplified bands (0–100+ index)
const EAQI_BREAKPOINTS: Record<keyof PollutantReadings, Breakpoint[]> = {
  pm25: [
    [0, 10, 0, 20],
    [10, 20, 20, 40],
    [20, 25, 40, 60],
    [25, 50, 60, 80],
    [50, 75, 80, 100],
    [75, 800, 100, 150],
  ],
  pm10: [
    [0, 20, 0, 20],
    [20, 40, 20, 40],
    [40, 50, 40, 60],
    [50, 100, 60, 80],
    [100, 150, 80, 100],
    [150, 1200, 100, 150],
  ],
  no2: [
    [0, 40, 0, 20],
    [40, 90, 20, 40],
    [90, 120, 40, 60],
    [120, 230, 60, 80],
    [230, 340, 80, 100],
    [340, 1000, 100, 150],
  ],
  so2: [
    [0, 100, 0, 20],
    [100, 200, 20, 40],
    [200, 350, 40, 60],
    [350, 500, 60, 80],
    [500, 750, 80, 100],
    [750, 1250, 100, 150],
  ],
  o3: [
    [0, 50, 0, 20],
    [50, 100, 20, 40],
    [100, 130, 40, 60],
    [130, 240, 60, 80],
    [240, 380, 80, 100],
    [380, 800, 100, 150],
  ],
  co: [
    [0, 1000, 0, 20],
    [1000, 2000, 20, 40],
    [2000, 5000, 40, 60],
    [5000, 10000, 60, 80],
    [10000, 17000, 80, 100],
    [17000, 50000, 100, 150],
  ],
};

export const POLLUTANT_LABELS: Record<keyof PollutantReadings, string> = {
  pm25: 'PM2.5',
  pm10: 'PM10',
  co: 'CO',
  no2: 'NO2',
  so2: 'SO2',
  o3: 'O3',
};

export const AQI_CATEGORIES: Record<AqiCategoryKey, AqiCategoryMeta> = {
  good: {
    key: 'good',
    label: 'Good',
    colorHex: '#20D6A1',
    bgClass: 'bg-aqi-good',
    textClass: 'text-aqi-good',
    borderClass: 'border-aqi-good/40',
    badgeClass: 'bg-aqi-good text-on-aqi-good',
    generalAdvice: 'Air quality is clean and poses little or no risk. Ideal for outdoor exercise and open ventilation.',
    sensitiveAdvice: 'No special precautions needed for sensitive individuals today.',
    actions: ['Open windows to circulate fresh outdoor air', 'Safe for running, cycling, and outdoor workouts'],
  },
  satisfactory: {
    key: 'satisfactory',
    label: 'Satisfactory',
    colorHex: '#A3D977',
    bgClass: 'bg-aqi-satisfactory',
    textClass: 'text-aqi-satisfactory',
    borderClass: 'border-aqi-satisfactory/40',
    badgeClass: 'bg-aqi-satisfactory text-on-aqi-satisfactory',
    generalAdvice: 'Acceptable air quality overall. Minor breathing discomfort possible for unusually sensitive people.',
    sensitiveAdvice: 'Unusually sensitive individuals should monitor symptoms during prolonged intense exertion.',
    actions: ['Maintain normal outdoor plans with mild awareness', 'Ventilate indoors during mid-afternoon breeze'],
  },
  moderate: {
    key: 'moderate',
    label: 'Moderate',
    colorHex: '#F5B942',
    bgClass: 'bg-aqi-moderate',
    textClass: 'text-aqi-moderate',
    borderClass: 'border-aqi-moderate/40',
    badgeClass: 'bg-aqi-moderate text-on-aqi-moderate',
    generalAdvice: 'Members of sensitive groups may experience mild health effects. Most healthy adults are unaffected.',
    sensitiveAdvice: 'People with asthma, heart or lung disease, children, and older adults should limit prolonged outdoor exertion.',
    actions: ['Keep quick-relief inhalers accessible if asthmatic', 'Schedule strenuous training away from traffic peaks'],
  },
  poor: {
    key: 'poor',
    label: 'Poor',
    colorHex: '#FF944D',
    bgClass: 'bg-aqi-poor',
    textClass: 'text-aqi-poor',
    borderClass: 'border-aqi-poor/40',
    badgeClass: 'bg-aqi-poor text-on-aqi-poor',
    generalAdvice: 'Reduce prolonged or heavy outdoor exertion. Consider moving intense workouts indoors.',
    sensitiveAdvice: 'People with asthma, heart or lung conditions, children, and older adults should avoid outdoor exertion.',
    actions: ['Wear an N95/FFP2 mask in heavy traffic', 'Keep indoor windows closed during peak hours'],
  },
  'very-poor': {
    key: 'very-poor',
    label: 'Very Poor',
    colorHex: '#FF704F',
    bgClass: 'bg-aqi-very-poor',
    textClass: 'text-aqi-very-poor',
    borderClass: 'border-aqi-very-poor/40',
    badgeClass: 'bg-aqi-very-poor text-on-aqi-very-poor',
    generalAdvice: 'Everyone may begin to experience respiratory irritation. Avoid prolonged outdoor activities.',
    sensitiveAdvice: 'Stay indoors in filtered air and eliminate all non-essential outdoor exposure.',
    actions: ['Run HEPA air purifiers continuously indoors', 'Wear a snug-fitting N95/FFP2 respirator outdoors'],
  },
  severe: {
    key: 'severe',
    label: 'Severe',
    colorHex: '#E7475D',
    bgClass: 'bg-aqi-severe',
    textClass: 'text-aqi-severe',
    borderClass: 'border-aqi-severe/40',
    badgeClass: 'bg-aqi-severe text-on-aqi-severe',
    generalAdvice: 'Health alert: serious risk of respiratory effects for everyone. Remain indoors with sealed windows.',
    sensitiveAdvice: 'High risk of acute symptoms. Seek medical attention promptly if shortness of breath occurs.',
    actions: ['Seal doors and windows and run HEPA filtration', 'Avoid outdoor travel and postpone outdoor events'],
  },
};

function interpolate(value: number, table: Breakpoint[]): number {
  const c = Math.max(0, Number.isFinite(value) ? value : 0);
  if (c === 0) return 0;
  for (const [cLo, cHi, iLo, iHi] of table) {
    if (c <= cHi) {
      return Math.round(((iHi - iLo) / Math.max(0.0001, cHi - cLo)) * (c - cLo) + iLo);
    }
  }
  return table[table.length - 1][3];
}

export function getAqiCategory(aqi: number, standard: AqiStandard = 'US EPA'): AqiCategoryMeta {
  if (standard === 'European AQI') {
    if (aqi <= 20) return AQI_CATEGORIES.good;
    if (aqi <= 40) return AQI_CATEGORIES.satisfactory;
    if (aqi <= 60) return AQI_CATEGORIES.moderate;
    if (aqi <= 80) return AQI_CATEGORIES.poor;
    if (aqi <= 100) return AQI_CATEGORIES['very-poor'];
    return AQI_CATEGORIES.severe;
  }

  if (aqi <= 50) return AQI_CATEGORIES.good;
  if (aqi <= 100) return AQI_CATEGORIES.satisfactory;
  if (aqi <= 150) return AQI_CATEGORIES.moderate;
  if (aqi <= 200) return AQI_CATEGORIES.poor;
  if (aqi <= 300) return AQI_CATEGORIES['very-poor'];
  return AQI_CATEGORIES.severe;
}

export function calculateAqi(
  pollutants: PollutantReadings,
  standard: AqiStandard = 'US EPA',
): AqiCalculationResult {
  const tableMap =
    standard === 'India CPCB'
      ? INDIA_CPCB_BREAKPOINTS
      : standard === 'European AQI'
        ? EAQI_BREAKPOINTS
        : US_EPA_BREAKPOINTS;

  const subIndices: Record<keyof PollutantReadings, number> = {
    pm25: interpolate(pollutants.pm25, tableMap.pm25),
    pm10: interpolate(pollutants.pm10, tableMap.pm10),
    co: interpolate(pollutants.co, tableMap.co),
    no2: interpolate(pollutants.no2, tableMap.no2),
    so2: interpolate(pollutants.so2, tableMap.so2),
    o3: interpolate(pollutants.o3, tableMap.o3),
  };

  let dominantPollutant: keyof PollutantReadings = 'pm25';
  let maxVal = -1;
  (Object.keys(subIndices) as Array<keyof PollutantReadings>).forEach((key) => {
    if (subIndices[key] > maxVal) {
      maxVal = subIndices[key];
      dominantPollutant = key;
    }
  });

  const scaleMax = standard === 'European AQI' ? 120 : 500;
  const aqi = Math.min(scaleMax, Math.max(0, maxVal));

  return {
    standard,
    aqi,
    category: getAqiCategory(aqi, standard),
    dominantPollutant,
    dominantLabel: POLLUTANT_LABELS[dominantPollutant],
    subIndices,
    scaleMax,
  };
}

/**
 * Berkeley Earth PM2.5-to-cigarette-equivalent approximation.
 * Rule of thumb: 22 µg/m³ of PM2.5 over 24 hours ≈ 1 cigarette/day.
 */
export function calculateCigarettes(pm25: number, hours = 24): number {
  const safePm = Math.max(0, Number.isFinite(pm25) ? pm25 : 0);
  const safeHours = Math.min(24, Math.max(0, Number.isFinite(hours) ? hours : 0));
  return (safePm * safeHours) / (22 * 24);
}

export function getDisplayAqi(
  city: { usAqi: number; cpcbAqi: number; europeanAqi: number },
  standard: AqiStandard,
): number {
  if (standard === 'India CPCB') return city.cpcbAqi;
  if (standard === 'European AQI') return city.europeanAqi;
  return city.usAqi;
}

export function getStandardShortLabel(standard: AqiStandard): string {
  if (standard === 'India CPCB') return 'India CPCB';
  if (standard === 'European AQI') return 'European AQI';
  return 'US EPA';
}
