import { useEffect, useState } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AqiStandard, HistoryResponse, LocationRef } from '../types/airpulse';
import { QUICK_LOCATIONS, formatLocationLabel } from '../data/quickLocations';
import { fetchHistory } from '../lib/apiClient';

interface AirQualityTrendsProps {
  activeLocation: LocationRef;
  standard: AqiStandard;
  onSelectLocation: (loc: LocationRef) => void;
}

const RANGE_OPTIONS = [
  { label: '24H', days: 1 },
  { label: '48H', days: 2 },
  { label: '7D', days: 7 },
  { label: '30D', days: 30 },
] as const;

export function AirQualityTrends({
  activeLocation,
  standard,
  onSelectLocation,
}: AirQualityTrendsProps) {
  const [days, setDays] = useState<number>(2);
  const [history, setHistory] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = async (targetDays: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHistory(activeLocation.latitude, activeLocation.longitude, targetDays);
      setHistory(res);
    } catch (err) {
      setHistory(null);
      setError(err instanceof Error ? err.message : 'Unable to retrieve historical air quality data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocation, days]);

  const points = (history?.hourly ?? []).map((h) => ({
    label: days <= 2 ? `${h.time.slice(5, 10)} ${h.time.slice(11, 16)}` : h.time.slice(5, 13) + 'h',
    pm25: h.pm25,
    pm10: h.pm10,
    us_aqi: h.us_aqi,
    european_aqi: h.european_aqi,
    cigarettes_hourly: h.cigarettes_hourly,
  }));

  const validPm = points.filter((p) => p.pm25 !== null).map((p) => p.pm25 as number);
  const missingPmCount = points.length - validPm.length;
  const avgPm = validPm.length ? validPm.reduce((a, b) => a + b, 0) / validPm.length : null;
  const peakPm = validPm.length ? Math.max(...validPm) : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-text-primary">Air Quality Trends</h1>
          <p className="text-sm text-text-secondary mt-1">
            Historical Open-Meteo / Copernicus CAMS model archive for {formatLocationLabel(activeLocation)}.
          </p>
        </div>

        <div className="grid grid-cols-4 w-full sm:w-auto sm:inline-flex items-center p-1 rounded-lg bg-surface-secondary border border-border-subtle gap-1 self-start lg:self-auto">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.days}
              type="button"
              onClick={() => setDays(opt.days)}
              className={`px-2.5 sm:px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                days === opt.days
                  ? 'bg-primary text-on-primary'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Location Switcher */}
      <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto no-scrollbar pb-1">
        {QUICK_LOCATIONS.slice(0, 6).map((loc) => (
          <button
            key={loc.id}
            type="button"
            onClick={() => onSelectLocation(loc)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
              loc.id === activeLocation.id
                ? 'bg-primary/15 border-primary/50 text-primary'
                : 'bg-surface-card border-border-subtle text-text-secondary hover:border-primary'
            }`}
          >
            {loc.name}
          </button>
        ))}
      </div>

      {error ? (
        <div className="bg-surface-card border border-warning/60 rounded-2xl p-8 flex flex-col items-center text-center gap-3">
          <AlertTriangle className="w-8 h-8 text-warning" />
          <p className="text-sm text-text-secondary max-w-md">{error}</p>
          <button
            type="button"
            onClick={() => loadHistory(days)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-card border border-border-subtle rounded-xl p-4">
              <span className="text-xs text-text-muted block">Mean PM2.5</span>
              <span className="font-headline text-2xl font-bold text-text-primary tabular-nums">
                {avgPm !== null ? `${avgPm.toFixed(1)} µg/m³` : loading ? '...' : 'Unavailable'}
              </span>
            </div>
            <div className="bg-surface-card border border-border-subtle rounded-xl p-4">
              <span className="text-xs text-text-muted block">Peak PM2.5</span>
              <span className="font-headline text-2xl font-bold text-aqi-poor tabular-nums">
                {peakPm !== null ? `${peakPm.toFixed(1)} µg/m³` : loading ? '...' : 'Unavailable'}
              </span>
            </div>
            <div className="bg-surface-card border border-border-subtle rounded-xl p-4">
              <span className="text-xs text-text-muted block">Valid Hours</span>
              <span className="font-headline text-2xl font-bold text-primary tabular-nums">
                {loading ? '...' : validPm.length}
              </span>
            </div>
            <div className="bg-surface-card border border-border-subtle rounded-xl p-4">
              <span className="text-xs text-text-muted block">Missing Hours (gaps)</span>
              <span className="font-headline text-2xl font-bold text-text-secondary tabular-nums">
                {loading ? '...' : missingPmCount}
              </span>
            </div>
          </div>

          {/* Particulate + AQI Chart */}
          <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-lg font-semibold text-text-primary">
                PM2.5, PM10 &amp; {standard === 'European AQI' ? 'European AQI' : 'US AQI'} Progression
              </h2>
              <span className="text-xs text-text-muted">
                Missing hours remain visible gaps (never filled with zero)
              </span>
            </div>
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={points} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="var(--ap-border-subtle)" vertical={false} />
                  <XAxis dataKey="label" minTickGap={36} tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }} axisLine={{ stroke: 'var(--ap-border-subtle)' }} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--ap-surface-elevated)',
                      border: '1px solid var(--ap-border-subtle)',
                      borderRadius: '10px',
                      color: 'var(--ap-text-primary)',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="us_aqi" name="US AQI" stroke="#FF944D" strokeWidth={2} dot={false} connectNulls={false} />
                  <Line type="monotone" dataKey="european_aqi" name="European AQI" stroke="#A78BFA" strokeWidth={2} dot={false} connectNulls={false} />
                  <Line type="monotone" dataKey="pm10" name="PM10 (µg/m³)" stroke="#42B8FF" strokeWidth={2} dot={false} connectNulls={false} />
                  <Line type="monotone" dataKey="pm25" name="PM2.5 (µg/m³)" stroke="#20D6A1" strokeWidth={2.5} dot={false} connectNulls={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </article>

          {/* Hourly Cigarette-Equivalent Exposure */}
          <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
            <h2 className="font-headline text-lg font-semibold text-text-primary">
              Hourly PM2.5 Cigarette-Equivalent Burden
            </h2>
            <div className="w-full h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={points} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="var(--ap-border-subtle)" vertical={false} />
                  <XAxis dataKey="label" minTickGap={36} tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }} axisLine={{ stroke: 'var(--ap-border-subtle)' }} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--ap-surface-elevated)',
                      border: '1px solid var(--ap-border-subtle)',
                      borderRadius: '10px',
                      color: 'var(--ap-text-primary)',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="cigarettes_hourly" name="Cig-eq / hour" stroke="#20D6A1" fill="#20D6A1" fillOpacity={0.18} strokeWidth={2} connectNulls={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-text-muted">
              {history?.notice || 'Historical series reflects Open-Meteo / Copernicus CAMS model archive values.'}
            </p>
          </article>
        </>
      )}
    </div>
  );
}
