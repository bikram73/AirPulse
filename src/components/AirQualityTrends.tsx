import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AqiStandard, CityAirData } from '../types/airpulse';
import { AIRPULSE_IMAGES } from '../lib/assets';

interface AirQualityTrendsProps {
  cities: CityAirData[];
  activeCity: CityAirData;
  standard: AqiStandard;
  onSelectCity: (city: CityAirData) => void;
}

type SeriesFilter = 'all' | 'pm25' | 'pm10' | 'aqi' | 'cigarettes';
type RangeFilter = '7D' | '48H' | '24H';

export function AirQualityTrends({
  cities,
  activeCity,
  standard,
  onSelectCity,
}: AirQualityTrendsProps) {
  const [seriesFilter, setSeriesFilter] = useState<SeriesFilter>('all');
  const [range, setRange] = useState<RangeFilter>('7D');

  const data =
    range === '24H' ? activeCity.hourly24h : range === '48H' ? activeCity.hourly48h : activeCity.hourly7d;
  const aqiKey = standard === 'India CPCB' ? 'aqiCpcb' : 'aqiUs';
  const aqiTitle = standard === 'India CPCB' ? 'India CPCB AQI Trend' : 'US AQI Trend';

  const stats = (key: 'pm25' | 'pm10' | 'aqiUs' | 'aqiCpcb' | 'cigarettes') => {
    const vals = data.map((p) => p[key]);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);
    return { min, max, avg };
  };

  const pm25Stats = stats('pm25');
  const pm10Stats = stats('pm10');
  const aqiStats = stats(aqiKey);
  const cigStats = stats('cigarettes');

  const show = (id: SeriesFilter) => seriesFilter === 'all' || seriesFilter === id;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-text-primary">Air Quality Trends</h1>
          <p className="text-sm text-text-secondary mt-1">
            Analyze changes in particulate matter and pollution over time.
          </p>
        </div>
        <span className="text-xs text-text-secondary">
          CAMS Model-Based Historical Series · {activeCity.fullName}
        </span>
      </div>

      {/* Filters */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-text-muted">Location</span>
          <select
            value={activeCity.id}
            onChange={(e) => {
              const found = cities.find((c) => c.id === e.target.value);
              if (found) onSelectCity(found);
            }}
            className="px-3 py-2 rounded-lg bg-surface-secondary text-text-primary border border-border-subtle text-sm focus:border-primary focus:outline-none cursor-pointer"
          >
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}, {c.country}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-text-muted">Primary Series</span>
          <select
            value={seriesFilter}
            onChange={(e) => setSeriesFilter(e.target.value as SeriesFilter)}
            className="px-3 py-2 rounded-lg bg-surface-secondary text-text-primary border border-border-subtle text-sm focus:border-primary focus:outline-none cursor-pointer"
          >
            <option value="all">All Metrics (PM2.5, PM10, AQI, Cigarettes)</option>
            <option value="pm25">PM2.5 Only</option>
            <option value="pm10">PM10 Only</option>
            <option value="aqi">AQI Only</option>
            <option value="cigarettes">Cigarette-Equivalent Only</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-text-muted">Date Range</span>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as RangeFilter)}
            className="px-3 py-2 rounded-lg bg-surface-secondary text-text-primary border border-border-subtle text-sm focus:border-primary focus:outline-none cursor-pointer"
          >
            <option value="7D">Last 7 Days</option>
            <option value="48H">Last 48 Hours</option>
            <option value="24H">Last 24 Hours</option>
          </select>
        </label>
      </section>

      {/* 4 Smooth Recharts Area/Line Charts */}
      <section className={`grid grid-cols-1 ${seriesFilter === 'all' ? 'lg:grid-cols-2' : ''} gap-6`}>
        {show('pm25') && (
          <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-headline text-lg font-semibold text-text-primary">
                  1. PM2.5 Hourly Trend
                </h2>
                <p className="text-xs text-text-muted tabular-nums mt-0.5">
                  Min {pm25Stats.min.toFixed(1)} · Avg {pm25Stats.avg.toFixed(1)} · Max{' '}
                  {pm25Stats.max.toFixed(1)} µg/m³
                </p>
              </div>
              <span className="text-xs font-mono text-primary">µg/m³</span>
            </div>
            <div className="w-full h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradPm25" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#20D6A1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#20D6A1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="var(--ap-border-subtle)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                  <Area type="monotone" dataKey="pm25" name="PM2.5 (µg/m³)" stroke="#20D6A1" strokeWidth={2.5} fill="url(#gradPm25)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>
        )}

        {show('pm10') && (
          <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-headline text-lg font-semibold text-text-primary">
                  2. PM10 Hourly Trend
                </h2>
                <p className="text-xs text-text-muted tabular-nums mt-0.5">
                  Min {pm10Stats.min.toFixed(1)} · Avg {pm10Stats.avg.toFixed(1)} · Max{' '}
                  {pm10Stats.max.toFixed(1)} µg/m³
                </p>
              </div>
              <span className="text-xs font-mono text-secondary">µg/m³</span>
            </div>
            <div className="w-full h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradPm10" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#42B8FF" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#42B8FF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="var(--ap-border-subtle)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                  <Area type="monotone" dataKey="pm10" name="PM10 (µg/m³)" stroke="#42B8FF" strokeWidth={2.5} fill="url(#gradPm10)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>
        )}

        {show('aqi') && (
          <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-headline text-lg font-semibold text-text-primary">
                  3. {aqiTitle}
                </h2>
                <p className="text-xs text-text-muted tabular-nums mt-0.5">
                  Min {Math.round(aqiStats.min)} · Avg {Math.round(aqiStats.avg)} · Max{' '}
                  {Math.round(aqiStats.max)}
                </p>
              </div>
              <span className="text-xs font-mono text-aqi-poor">0–500</span>
            </div>
            <div className="w-full h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradAqi" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF944D" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#FF944D" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="var(--ap-border-subtle)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                  <Area type="monotone" dataKey={aqiKey} name={aqiTitle} stroke="#FF944D" strokeWidth={2.5} fill="url(#gradAqi)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>
        )}

        {show('cigarettes') && (
          <article className="relative overflow-hidden bg-surface-card border border-primary/40 rounded-2xl p-6 flex flex-col gap-4">
            <img
              src={AIRPULSE_IMAGES.cigaretteBg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-15"
            />
            <div className="relative z-10 flex items-start justify-between gap-2">
              <div>
                <h2 className="font-headline text-lg font-semibold text-text-primary">
                  4. Cigarette-Equivalent Trend
                </h2>
                <p className="text-xs text-text-muted tabular-nums mt-0.5">
                  Min {cigStats.min.toFixed(2)} · Avg {cigStats.avg.toFixed(2)} · Max{' '}
                  {cigStats.max.toFixed(2)} cigs/day
                </p>
              </div>
              <span className="text-xs font-mono text-primary">cigs/day</span>
            </div>
            <div className="relative z-10 w-full h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradCig" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#20D6A1" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#20D6A1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="var(--ap-border-subtle)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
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
                  <Area type="monotone" dataKey="cigarettes" name="Cigarettes/day" stroke="#20D6A1" strokeWidth={2.5} fill="url(#gradCig)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>
        )}
      </section>
    </div>
  );
}
