import { useEffect, useState } from 'react';
import { RefreshCw, AlertTriangle, CalendarDays } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { AqiStandard, ForecastResponse, LocationRef } from '../types/airpulse';
import { formatLocationLabel } from '../data/quickLocations';
import { formatCigarettes, formatPollutantValue, getAqiCategory } from '../lib/aqi';
import { fetchForecast } from '../lib/apiClient';

interface ForecastViewProps {
  location: LocationRef;
  standard: AqiStandard;
}

export function ForecastView({ location, standard }: ForecastViewProps) {
  const [days, setDays] = useState<number>(5);
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadForecast = async (targetDays: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchForecast(location.latitude, location.longitude, targetDays);
      setForecast(res);
    } catch (err) {
      setForecast(null);
      setError(err instanceof Error ? err.message : 'Unable to retrieve forecast data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadForecast(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location, days]);

  const chartData = (forecast?.days ?? []).map((d) => ({
    date: d.date.slice(5),
    'US AQI (peak)': d.us_aqi_max,
    'European AQI (peak)': d.european_aqi_max,
    'PM2.5 avg (µg/m³)': d.pm25_avg,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-text-primary">
            Air Quality Forecast
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            {days}-day atmospheric model prediction for {formatLocationLabel(location)}.
          </p>
        </div>

        <div className="grid grid-cols-3 w-full sm:w-auto sm:inline-flex items-center p-1 rounded-lg bg-surface-secondary border border-border-subtle gap-1 self-start lg:self-auto">
          {[3, 5, 7].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                days === d ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {d} Days
            </button>
          ))}
        </div>
      </div>

      <div className="bg-surface-secondary border border-border-subtle rounded-xl px-4 py-3 text-xs text-text-secondary flex items-center gap-2">
        <CalendarDays className="w-4 h-4 text-secondary shrink-0" />
        <span>
          Forecast figures are <strong className="text-text-primary">Open-Meteo CAMS model predictions</strong>, not confirmed future measurements. Daily cigarette-equivalents assume constant 24-hour exposure at each day’s mean PM2.5.
        </span>
      </div>

      {error ? (
        <div className="bg-surface-card border border-warning/60 rounded-2xl p-8 flex flex-col items-center text-center gap-3">
          <AlertTriangle className="w-8 h-8 text-warning" />
          <p className="text-sm text-text-secondary max-w-md">{error}</p>
          <button
            type="button"
            onClick={() => loadForecast(days)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry Forecast
          </button>
        </div>
      ) : loading && !forecast ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 animate-pulse">
          {Array.from({ length: days }).map((_, idx) => (
            <div key={idx} className="h-48 rounded-2xl bg-surface-card border border-border-subtle" />
          ))}
        </div>
      ) : (
        <>
          {/* Day Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {(forecast?.days ?? []).map((day) => {
              const primaryVal = standard === 'European AQI' ? day.european_aqi_max : day.us_aqi_max;
              const cat = getAqiCategory(primaryVal, standard === 'European AQI' ? 'European AQI' : 'US EPA');
              return (
                <article
                  key={day.date}
                  className="bg-surface-card border border-border-subtle rounded-2xl p-5 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-headline text-sm font-semibold text-text-primary tabular-nums">
                      {day.date}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${cat.badgeClass}`}>
                      {cat.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-surface-secondary border border-border-subtle rounded-lg p-2.5">
                      <span className="text-[10px] text-text-muted block">US AQI peak</span>
                      <span className="font-headline text-lg font-bold text-text-primary tabular-nums">
                        {day.us_aqi_max ?? '—'}
                      </span>
                    </div>
                    <div className="bg-surface-secondary border border-border-subtle rounded-lg p-2.5">
                      <span className="text-[10px] text-text-muted block">EAQI peak</span>
                      <span className="font-headline text-lg font-bold text-text-primary tabular-nums">
                        {day.european_aqi_max ?? '—'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-text-secondary">
                    <span>PM2.5 avg</span>
                    <strong className="text-text-primary tabular-nums">
                      {day.pm25_avg !== null ? `${formatPollutantValue(day.pm25_avg, 1)} µg/m³` : 'Unavailable'}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-xs text-text-secondary">
                    <span>PM10 avg</span>
                    <strong className="text-text-primary tabular-nums">
                      {day.pm10_avg !== null ? `${formatPollutantValue(day.pm10_avg, 1)} µg/m³` : 'Unavailable'}
                    </strong>
                  </div>
                  <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
                    <span className="text-text-muted">Est. eq/24h</span>
                    <strong className="font-headline text-base text-primary tabular-nums">
                      {formatCigarettes(day.daily_cigarettes_assumed_24h, 2)}
                    </strong>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Forecast Chart */}
          <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
            <h2 className="font-headline text-lg font-semibold text-text-primary">
              Projected US AQI, European AQI &amp; PM2.5 Outlook
            </h2>
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="var(--ap-border-subtle)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--ap-text-muted)', fontSize: 12 }} axisLine={{ stroke: 'var(--ap-border-subtle)' }} tickLine={false} />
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
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="US AQI (peak)" stroke="#FF944D" strokeWidth={2.5} connectNulls={false} />
                  <Line type="monotone" dataKey="European AQI (peak)" stroke="#A78BFA" strokeWidth={2.5} connectNulls={false} />
                  <Line type="monotone" dataKey="PM2.5 avg (µg/m³)" stroke="#20D6A1" strokeWidth={2.5} connectNulls={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </article>
        </>
      )}
    </div>
  );
}
