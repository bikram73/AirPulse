import { CityAirData, ForecastDay, HourlyPoint } from '../types/airpulse';
import { calculateAqi, calculateCigarettes } from '../lib/aqi';

function buildHourlySeries(
  basePm25: number,
  basePm10: number,
  count: number,
  stepHours: number,
  patternOffset: number,
  mode: '24H' | '48H' | '7D',
): HourlyPoint[] {
  const points: HourlyPoint[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const idxFromEnd = count - 1 - i;
    const d = new Date(now.getTime() - idxFromEnd * stepHours * 3600 * 1000);
    // Realistic diurnal wave: slightly elevated morning & evening peaks
    const wave =
      Math.sin((i + patternOffset) * 0.65) * 0.14 +
      Math.cos((i + patternOffset) * 0.3) * 0.08;
    const factor = Math.max(0.55, 1 + wave * (i === count - 1 ? 0 : 1));
    const pm25 = Number((basePm25 * factor).toFixed(1));
    const pm10 = Number((basePm10 * (0.95 + wave * 0.85 * (i === count - 1 ? 0 : 1))).toFixed(1));
    const usAqi = calculateAqi(
      { pm25, pm10, co: 450, no2: 32, so2: 11, o3: 58 },
      'US EPA',
    ).aqi;
    const cpcbAqi = calculateAqi(
      { pm25, pm10, co: 450, no2: 32, so2: 11, o3: 58 },
      'India CPCB',
    ).aqi;

    let label = '';
    if (i === count - 1) {
      label = 'Now';
    } else if (mode === '24H') {
      label = `${String(d.getHours()).padStart(2, '0')}:00`;
    } else if (mode === '48H') {
      const dayTag = d.getDate() === now.getDate() ? 'Today' : 'Yest';
      label = `${dayTag} ${String(d.getHours()).padStart(2, '0')}:00`;
    } else {
      label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    points.push({
      time: d.toISOString(),
      label,
      pm25,
      pm10,
      aqiUs: usAqi,
      aqiCpcb: cpcbAqi,
      cigarettes: Number(calculateCigarettes(pm25, 24).toFixed(2)),
    });
  }
  return points;
}

function buildForecast(basePm25: number, basePm10: number, curve: number[]): ForecastDay[] {
  const days = ['Sun, Dec 27', 'Mon, Dec 28', 'Tue, Dec 29', 'Wed, Dec 30', 'Thu, Dec 31', 'Fri, Jan 1'];
  const shorts = ['Dec 27', 'Dec 28', 'Dec 29', 'Dec 30', 'Dec 31', 'Jan 1'];
  return curve.map((mult, idx) => {
    const pm25 = Math.round(basePm25 * mult);
    const pm10 = Math.round(basePm10 * (mult * 0.96 + 0.04));
    const aqiUs = calculateAqi(
      { pm25, pm10, co: 480, no2: 30, so2: 10, o3: 55 },
      'US EPA',
    ).aqi;
    const aqiCpcb = calculateAqi(
      { pm25, pm10, co: 480, no2: 30, so2: 10, o3: 55 },
      'India CPCB',
    ).aqi;
    return {
      date: `2026-12-${27 + idx}`,
      dayLabel: days[idx] ?? `Day ${idx + 1}`,
      shortDate: shorts[idx] ?? `D+${idx + 1}`,
      aqiUs,
      aqiCpcb,
      pm25,
      pm10,
      o3: Math.round(52 + (1 - mult) * 18),
      no2: Math.round(28 * mult + 8),
      cigarettes: Number(calculateCigarettes(pm25, 24).toFixed(1)),
    };
  });
}

// Baseline city profiles matching the exact Stitch design values
export const DEFAULT_CITIES: CityAirData[] = [
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    region: 'Karnataka',
    country: 'India',
    fullName: 'Bengaluru, Karnataka, India',
    lat: 12.9716,
    lon: 77.5946,
    timezone: 'Asia/Kolkata',
    usAqi: 168,
    cpcbAqi: 194,
    europeanAqi: 74,
    pollutants: { pm25: 88.0, pm10: 124.0, co: 540, no2: 38.4, so2: 12.1, o3: 64.2 },
    deltas: { pm25: 6, pm10: 3, co: -4, no2: 0, so2: -2, o3: 5 },
    updatedAt: 'Dec 26, 2026 • 18:25 IST',
    hourly24h: buildHourlySeries(88, 124, 13, 2, 1, '24H'),
    hourly48h: buildHourlySeries(86, 120, 17, 3, 2, '48H'),
    hourly7d: buildHourlySeries(82, 116, 14, 12, 3, '7D'),
    forecast: [
      { date: '2026-12-27', dayLabel: 'Sun, Dec 27', shortDate: 'Dec 27', aqiUs: 158, aqiCpcb: 174, pm25: 76, pm10: 112, o3: 62, no2: 36, cigarettes: 3.5 },
      { date: '2026-12-28', dayLabel: 'Mon, Dec 28', shortDate: 'Dec 28', aqiUs: 132, aqiCpcb: 146, pm25: 54, pm10: 88, o3: 58, no2: 31, cigarettes: 2.5 },
      { date: '2026-12-29', dayLabel: 'Tue, Dec 29', shortDate: 'Dec 29', aqiUs: 118, aqiCpcb: 128, pm25: 46, pm10: 76, o3: 55, no2: 29, cigarettes: 2.1 },
      { date: '2026-12-30', dayLabel: 'Wed, Dec 30', shortDate: 'Dec 30', aqiUs: 84, aqiCpcb: 92, pm25: 28, pm10: 52, o3: 48, no2: 22, cigarettes: 1.3 },
      { date: '2026-12-31', dayLabel: 'Thu, Dec 31', shortDate: 'Dec 31', aqiUs: 72, aqiCpcb: 78, pm25: 22, pm10: 44, o3: 46, no2: 19, cigarettes: 1.0 },
      { date: '2027-01-01', dayLabel: 'Fri, Jan 1', shortDate: 'Jan 1', aqiUs: 48, aqiCpcb: 52, pm25: 12, pm10: 24, o3: 42, no2: 15, cigarettes: 0.5 },
    ],
  },
  {
    id: 'new-delhi',
    name: 'New Delhi',
    region: 'Delhi',
    country: 'India',
    fullName: 'New Delhi, Delhi, India',
    lat: 28.6139,
    lon: 77.209,
    timezone: 'Asia/Kolkata',
    usAqi: 284,
    cpcbAqi: 318,
    europeanAqi: 108,
    pollutants: { pm25: 142.0, pm10: 236.0, co: 1180, no2: 68.2, so2: 19.4, o3: 72.5 },
    deltas: { pm25: 11, pm10: 8, co: 5, no2: 4, so2: 1, o3: 3 },
    updatedAt: 'Dec 26, 2026 • 18:25 IST',
    hourly24h: buildHourlySeries(142, 236, 13, 2, 2, '24H'),
    hourly48h: buildHourlySeries(138, 228, 17, 3, 4, '48H'),
    hourly7d: buildHourlySeries(134, 220, 14, 12, 1, '7D'),
    forecast: buildForecast(142, 236, [1.05, 0.94, 0.88, 0.78, 0.85, 0.72]),
  },
  {
    id: 'london',
    name: 'London',
    region: 'England',
    country: 'United Kingdom',
    fullName: 'London, United Kingdom',
    lat: 51.5074,
    lon: -0.1278,
    timezone: 'Europe/London',
    usAqi: 34,
    cpcbAqi: 28,
    europeanAqi: 22,
    pollutants: { pm25: 9.2, pm10: 16.4, co: 290, no2: 19.8, so2: 4.3, o3: 48.0 },
    deltas: { pm25: -6, pm10: -4, co: -2, no2: -3, so2: 0, o3: 2 },
    updatedAt: 'Dec 26, 2026 • 18:25 IST',
    hourly24h: buildHourlySeries(9.2, 16.4, 13, 2, 3, '24H'),
    hourly48h: buildHourlySeries(9.8, 17.5, 17, 3, 1, '48H'),
    hourly7d: buildHourlySeries(10.5, 18.2, 14, 12, 2, '7D'),
    forecast: buildForecast(9.2, 16.4, [0.95, 1.15, 0.85, 0.9, 1.05, 0.8]),
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    region: 'Kanto',
    country: 'Japan',
    fullName: 'Tokyo, Kanto, Japan',
    lat: 35.6762,
    lon: 139.6503,
    timezone: 'Asia/Tokyo',
    usAqi: 46,
    cpcbAqi: 36,
    europeanAqi: 28,
    pollutants: { pm25: 11.4, pm10: 21.0, co: 310, no2: 24.5, so2: 5.8, o3: 54.6 },
    deltas: { pm25: -2, pm10: 1, co: -1, no2: 0, so2: -1, o3: 3 },
    updatedAt: 'Dec 26, 2026 • 18:25 IST',
    hourly24h: buildHourlySeries(11.4, 21.0, 13, 2, 4, '24H'),
    hourly48h: buildHourlySeries(11.8, 21.5, 17, 3, 2, '48H'),
    hourly7d: buildHourlySeries(12.2, 22.8, 14, 12, 5, '7D'),
    forecast: buildForecast(11.4, 21.0, [1.0, 1.12, 0.92, 0.84, 0.96, 0.88]),
  },
  {
    id: 'new-york',
    name: 'New York',
    region: 'New York',
    country: 'United States',
    fullName: 'New York, United States',
    lat: 40.7128,
    lon: -74.006,
    timezone: 'America/New_York',
    usAqi: 52,
    cpcbAqi: 44,
    europeanAqi: 31,
    pollutants: { pm25: 13.1, pm10: 22.6, co: 340, no2: 28.1, so2: 6.1, o3: 58.2 },
    deltas: { pm25: 2, pm10: 1, co: 0, no2: -2, so2: 0, o3: 4 },
    updatedAt: 'Dec 26, 2026 • 18:25 IST',
    hourly24h: buildHourlySeries(13.1, 22.6, 13, 2, 2, '24H'),
    hourly48h: buildHourlySeries(13.5, 24.0, 17, 3, 3, '48H'),
    hourly7d: buildHourlySeries(14.0, 24.5, 14, 12, 1, '7D'),
    forecast: buildForecast(13.1, 22.6, [0.9, 1.05, 1.2, 0.85, 0.78, 0.95]),
  },
  {
    id: 'singapore',
    name: 'Singapore',
    region: 'Central',
    country: 'Singapore',
    fullName: 'Singapore',
    lat: 1.3521,
    lon: 103.8198,
    timezone: 'Asia/Singapore',
    usAqi: 61,
    cpcbAqi: 54,
    europeanAqi: 36,
    pollutants: { pm25: 17.2, pm10: 29.4, co: 380, no2: 26.4, so2: 9.2, o3: 49.5 },
    deltas: { pm25: 4, pm10: 2, co: 1, no2: 2, so2: 0, o3: -1 },
    updatedAt: 'Dec 26, 2026 • 18:25 IST',
    hourly24h: buildHourlySeries(17.2, 29.4, 13, 2, 5, '24H'),
    hourly48h: buildHourlySeries(16.8, 28.0, 17, 3, 3, '48H'),
    hourly7d: buildHourlySeries(16.0, 27.4, 14, 12, 2, '7D'),
    forecast: buildForecast(17.2, 29.4, [1.08, 0.96, 0.88, 0.82, 0.92, 0.76]),
  },
  {
    id: 'paris',
    name: 'Paris',
    region: 'Île-de-France',
    country: 'France',
    fullName: 'Paris, France',
    lat: 48.8566,
    lon: 2.3522,
    timezone: 'Europe/Paris',
    usAqi: 42,
    cpcbAqi: 34,
    europeanAqi: 26,
    pollutants: { pm25: 10.6, pm10: 19.2, co: 270, no2: 22.9, so2: 3.9, o3: 52.0 },
    deltas: { pm25: -3, pm10: -1, co: -2, no2: 1, so2: 0, o3: 2 },
    updatedAt: 'Dec 26, 2026 • 18:25 IST',
    hourly24h: buildHourlySeries(10.6, 19.2, 13, 2, 1, '24H'),
    hourly48h: buildHourlySeries(11.0, 20.0, 17, 3, 4, '48H'),
    hourly7d: buildHourlySeries(11.4, 20.6, 14, 12, 2, '7D'),
    forecast: buildForecast(10.6, 19.2, [0.92, 1.0, 1.15, 0.88, 0.82, 0.9]),
  },
  {
    id: 'sydney',
    name: 'Sydney',
    region: 'New South Wales',
    country: 'Australia',
    fullName: 'Sydney, Australia',
    lat: -33.8688,
    lon: 151.2093,
    timezone: 'Australia/Sydney',
    usAqi: 26,
    cpcbAqi: 21,
    europeanAqi: 18,
    pollutants: { pm25: 6.4, pm10: 14.2, co: 210, no2: 14.2, so2: 3.1, o3: 41.8 },
    deltas: { pm25: -8, pm10: -5, co: -3, no2: -4, so2: 0, o3: -1 },
    updatedAt: 'Dec 26, 2026 • 18:25 IST',
    hourly24h: buildHourlySeries(6.4, 14.2, 13, 2, 3, '24H'),
    hourly48h: buildHourlySeries(6.8, 15.0, 17, 3, 1, '48H'),
    hourly7d: buildHourlySeries(7.1, 15.8, 14, 12, 4, '7D'),
    forecast: buildForecast(6.4, 14.2, [1.0, 0.9, 1.1, 0.95, 0.85, 1.05]),
  },
];
