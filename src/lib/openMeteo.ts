import { CityAirData, ForecastDay, GeoSearchResult, HourlyPoint } from '../types/airpulse';
import { calculateAqi, calculateCigarettes } from './aqi';

export async function searchLocations(query: string): Promise<GeoSearchResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Geocoding lookup failed');
  const data = await res.json();
  if (!Array.isArray(data?.results)) return [];
  return data.results.map((r: Record<string, unknown>) => ({
    id: `${String(r.name).toLowerCase().replace(/\s+/g, '-')}-${Number(r.latitude).toFixed(2)}-${Number(r.longitude).toFixed(2)}`,
    name: String(r.name ?? ''),
    admin1: r.admin1 ? String(r.admin1) : undefined,
    country: String(r.country ?? ''),
    latitude: Number(r.latitude ?? 0),
    longitude: Number(r.longitude ?? 0),
    timezone: r.timezone ? String(r.timezone) : 'auto',
  }));
}

function formatNowTime(): string {
  const now = new Date();
  const datePart = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} • ${timePart}`;
}

export async function fetchOpenMeteoCityData(
  meta: {
    id: string;
    name: string;
    region: string;
    country: string;
    lat: number;
    lon: number;
    timezone?: string;
  },
): Promise<CityAirData> {
  const params = new URLSearchParams({
    latitude: meta.lat.toFixed(4),
    longitude: meta.lon.toFixed(4),
    current: 'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,european_aqi',
    hourly: 'pm10,pm2_5,ozone,nitrogen_dioxide,us_aqi',
    past_days: '7',
    forecast_days: '6',
    timezone: meta.timezone || 'auto',
  });

  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Air quality telemetry request failed');
  const json = await res.json();

  const cur = json.current ?? {};
  const pollutants = {
    pm25: Number((cur.pm2_5 ?? 0).toFixed(1)),
    pm10: Number((cur.pm10 ?? 0).toFixed(1)),
    co: Math.round(cur.carbon_monoxide ?? 0),
    no2: Number((cur.nitrogen_dioxide ?? 0).toFixed(1)),
    so2: Number((cur.sulphur_dioxide ?? 0).toFixed(1)),
    o3: Number((cur.ozone ?? 0).toFixed(1)),
  };

  const cpcbAqi = calculateAqi(pollutants, 'India CPCB').aqi;
  const usAqi = Number.isFinite(cur.us_aqi)
    ? Math.round(cur.us_aqi)
    : calculateAqi(pollutants, 'US EPA').aqi;
  const europeanAqi = Number.isFinite(cur.european_aqi)
    ? Math.round(cur.european_aqi)
    : calculateAqi(pollutants, 'European AQI').aqi;

  const times: string[] = Array.isArray(json.hourly?.time) ? json.hourly.time : [];
  const hPm25: number[] = Array.isArray(json.hourly?.pm2_5) ? json.hourly.pm2_5 : [];
  const hPm10: number[] = Array.isArray(json.hourly?.pm10) ? json.hourly.pm10 : [];
  const hO3: number[] = Array.isArray(json.hourly?.ozone) ? json.hourly.ozone : [];
  const hNo2: number[] = Array.isArray(json.hourly?.nitrogen_dioxide) ? json.hourly.nitrogen_dioxide : [];
  const hUsAqi: number[] = Array.isArray(json.hourly?.us_aqi) ? json.hourly.us_aqi : [];

  const nowMs = Date.now();
  let nowIdx = times.findIndex((t) => new Date(t).getTime() >= nowMs);
  if (nowIdx < 0) nowIdx = Math.max(0, times.length - 1);

  const buildSlice = (hoursBack: number, step: number, mode: '24H' | '48H' | '7D'): HourlyPoint[] => {
    const start = Math.max(0, nowIdx - hoursBack);
    const out: HourlyPoint[] = [];
    for (let i = start; i <= nowIdx; i += step) {
      const t = times[i];
      if (!t) continue;
      const pm25 = Number((hPm25[i] ?? pollutants.pm25).toFixed(1));
      const pm10 = Number((hPm10[i] ?? pollutants.pm10).toFixed(1));
      const aqiUsVal = Number.isFinite(hUsAqi[i])
        ? Math.round(hUsAqi[i])
        : calculateAqi({ ...pollutants, pm25, pm10 }, 'US EPA').aqi;
      const aqiCpcbVal = calculateAqi({ ...pollutants, pm25, pm10 }, 'India CPCB').aqi;
      const d = new Date(t);
      const label =
        i >= nowIdx - step + 1
          ? 'Now'
          : mode === '24H'
            ? `${String(d.getHours()).padStart(2, '0')}:00`
            : mode === '48H'
              ? `${d.toLocaleDateString('en-US', { weekday: 'short' })} ${String(d.getHours()).padStart(2, '0')}:00`
              : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      out.push({
        time: t,
        label,
        pm25,
        pm10,
        aqiUs: aqiUsVal,
        aqiCpcb: aqiCpcbVal,
        cigarettes: Number(calculateCigarettes(pm25, 24).toFixed(2)),
      });
    }
    return out;
  };

  const hourly24h = buildSlice(24, 2, '24H');
  const hourly48h = buildSlice(48, 3, '48H');
  const hourly7d = buildSlice(168, 12, '7D');

  const prev24Idx = Math.max(0, nowIdx - 24);
  const pctDelta = (curVal: number, prevVal?: number) => {
    if (!prevVal || prevVal <= 0) return 0;
    return Math.round(((curVal - prevVal) / prevVal) * 100);
  };

  // Group future hours into 6 daily forecast buckets
  const forecastMap = new Map<string, { pm25: number[]; pm10: number[]; o3: number[]; no2: number[]; usAqi: number[] }>();
  for (let i = nowIdx; i < times.length; i++) {
    const dayKey = times[i]?.slice(0, 10);
    if (!dayKey) continue;
    const entry = forecastMap.get(dayKey) ?? { pm25: [], pm10: [], o3: [], no2: [], usAqi: [] };
    if (Number.isFinite(hPm25[i])) entry.pm25.push(hPm25[i]);
    if (Number.isFinite(hPm10[i])) entry.pm10.push(hPm10[i]);
    if (Number.isFinite(hO3[i])) entry.o3.push(hO3[i]);
    if (Number.isFinite(hNo2[i])) entry.no2.push(hNo2[i]);
    if (Number.isFinite(hUsAqi[i])) entry.usAqi.push(hUsAqi[i]);
    forecastMap.set(dayKey, entry);
  }

  const avg = (arr: number[], fallback: number) =>
    arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : fallback;

  const forecast: ForecastDay[] = Array.from(forecastMap.entries())
    .slice(0, 6)
    .map(([dayKey, bucket]) => {
      const d = new Date(`${dayKey}T12:00:00`);
      const pm25 = Math.round(avg(bucket.pm25, pollutants.pm25));
      const pm10 = Math.round(avg(bucket.pm10, pollutants.pm10));
      const o3 = Math.round(avg(bucket.o3, pollutants.o3));
      const no2 = Math.round(avg(bucket.no2, pollutants.no2));
      const aqiUsDay = Math.round(avg(bucket.usAqi, usAqi));
      const aqiCpcbDay = calculateAqi({ pm25, pm10, co: pollutants.co, no2, so2: pollutants.so2, o3 }, 'India CPCB').aqi;
      return {
        date: dayKey,
        dayLabel: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        shortDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        aqiUs: aqiUsDay,
        aqiCpcb: aqiCpcbDay,
        pm25,
        pm10,
        o3,
        no2,
        cigarettes: Number(calculateCigarettes(pm25, 24).toFixed(1)),
      };
    });

  const fullName = [meta.name, meta.region, meta.country].filter(Boolean).join(', ');

  return {
    id: meta.id,
    name: meta.name,
    region: meta.region,
    country: meta.country,
    fullName,
    lat: meta.lat,
    lon: meta.lon,
    timezone: json.timezone || meta.timezone || 'UTC',
    usAqi,
    cpcbAqi,
    europeanAqi,
    pollutants,
    deltas: {
      pm25: pctDelta(pollutants.pm25, hPm25[prev24Idx]),
      pm10: pctDelta(pollutants.pm10, hPm10[prev24Idx]),
      co: 0,
      no2: pctDelta(pollutants.no2, hNo2[prev24Idx]),
      so2: 0,
      o3: pctDelta(pollutants.o3, hO3[prev24Idx]),
    },
    updatedAt: formatNowTime(),
    isLive: true,
    hourly24h,
    hourly48h,
    hourly7d,
    forecast,
  };
}
