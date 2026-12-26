import { useState } from 'react';
import {
  MapPin,
  Clock,
  Info,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Minus,
  Wind,
  Cloud,
  Sun,
  FlaskConical,
  Sparkles,
  CircleDot,
  ShieldCheck,
  ShieldAlert,
  BadgeCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AppRoute, AqiStandard, CityAirData } from '../types/airpulse';
import { AIRPULSE_IMAGES } from '../lib/assets';
import {
  calculateAqi,
  calculateCigarettes,
  getAqiCategory,
  getDisplayAqi,
  getStandardShortLabel,
} from '../lib/aqi';
import { AqiGauge } from './AqiGauge';

interface OverviewDashboardProps {
  city: CityAirData;
  standard: AqiStandard;
  onNavigate: (route: AppRoute) => void;
}

type TrendRange = '24H' | '48H' | '7D';

export function OverviewDashboard({ city, standard, onNavigate }: OverviewDashboardProps) {
  const [range, setRange] = useState<TrendRange>('24H');

  const displayAqi = getDisplayAqi(city, standard);
  const category = getAqiCategory(displayAqi, standard);
  const calc = calculateAqi(city.pollutants, standard);
  const eaqiCategory = getAqiCategory(city.europeanAqi, 'European AQI');
  const cigDaily = calculateCigarettes(city.pollutants.pm25, 24);

  const chartSeries =
    range === '24H' ? city.hourly24h : range === '48H' ? city.hourly48h : city.hourly7d;
  const aqiDataKey = standard === 'India CPCB' ? 'aqiCpcb' : 'aqiUs';
  const aqiSeriesLabel = standard === 'India CPCB' ? 'India CPCB AQI' : 'US AQI';

  const pollutantCards = [
    {
      label: 'PM2.5',
      value: city.pollutants.pm25.toFixed(1),
      delta: city.deltas.pm25,
      icon: CircleDot,
      colorClass: getAqiCategory(calc.subIndices.pm25, standard).textClass,
    },
    {
      label: 'PM10',
      value: city.pollutants.pm10.toFixed(1),
      delta: city.deltas.pm10,
      icon: Sparkles,
      colorClass: getAqiCategory(calc.subIndices.pm10, standard).textClass,
    },
    {
      label: 'CO',
      value: String(Math.round(city.pollutants.co)),
      delta: city.deltas.co,
      icon: Cloud,
      colorClass: 'text-secondary',
    },
    {
      label: 'NO2',
      value: city.pollutants.no2.toFixed(1),
      delta: city.deltas.no2,
      icon: Wind,
      colorClass: 'text-secondary',
    },
    {
      label: 'SO2',
      value: city.pollutants.so2.toFixed(1),
      delta: city.deltas.so2,
      icon: FlaskConical,
      colorClass: 'text-primary',
    },
    {
      label: 'O3',
      value: city.pollutants.o3.toFixed(1),
      delta: city.deltas.o3,
      icon: Sun,
      colorClass: 'text-aqi-satisfactory',
    },
  ];

  const renderDelta = (delta: number) => {
    if (delta > 0) {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-aqi-poor tabular-nums">
          <TrendingUp className="w-3.5 h-3.5" /> +{delta}% vs 24h
        </span>
      );
    }
    if (delta < 0) {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-primary tabular-nums">
          <TrendingDown className="w-3.5 h-3.5" /> {delta}% vs 24h
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
        <Minus className="w-3.5 h-3.5" /> Stable
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-text-primary">Air Quality Overview</h1>
          <p className="text-sm text-text-secondary mt-1">
            Monitor the air around you and understand your exposure.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            <span className="text-text-primary font-medium">{city.fullName}</span>
          </span>
          <span aria-hidden="true" className="text-border-subtle">·</span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-text-muted" />
            {city.updatedAt}
          </span>
        </div>
      </section>

      {/* Main AQI Card & Cigarette Equivalence Signature Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Main AQI Card */}
        <article className="lg:col-span-7 relative overflow-hidden bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col justify-between gap-6">
          <img
            src={AIRPULSE_IMAGES.heroAtmosphere}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 scrim-aqi-card" />

          <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-text-secondary block mb-1">
                {getStandardShortLabel(standard)} Air Quality Index
              </span>
              <h2 className="font-headline text-2xl font-semibold text-text-primary">
                {city.fullName}
              </h2>
            </div>
            <span
              className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold ${category.badgeClass}`}
            >
              {category.label}
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            <AqiGauge value={displayAqi} category={category} standard={standard} />

            <div className="flex flex-col gap-3">
              <div className="bg-surface-secondary/85 border border-border-subtle rounded-xl p-3.5 flex items-center justify-between gap-3">
                <span className="text-xs text-text-secondary">Dominant Pollutant</span>
                <span className={`font-headline text-base font-semibold ${category.textClass}`}>
                  {calc.dominantLabel}
                </span>
              </div>
              <div className="bg-surface-secondary/85 border border-border-subtle rounded-xl p-3.5 flex items-center justify-between gap-3">
                <span className="text-xs text-text-secondary">European AQI</span>
                <span className="font-headline text-base font-semibold text-text-primary tabular-nums">
                  {city.europeanAqi} ({eaqiCategory.label})
                </span>
              </div>
              <div className="bg-surface-secondary/85 border border-border-subtle rounded-xl p-3.5 flex items-center justify-between gap-3">
                <span className="text-xs text-text-secondary">Data Provider</span>
                <span className="text-xs font-semibold text-primary">Open-Meteo CAMS</span>
              </div>
            </div>
          </div>
        </article>

        {/* Signature Cigarette Equivalence Card */}
        <article className="lg:col-span-5 relative overflow-hidden bg-surface-card border border-primary/40 rounded-2xl p-6 flex flex-col justify-between gap-5">
          <img
            src={AIRPULSE_IMAGES.cigaretteBg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 scrim-card-t" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-primary block">
                Cigarette Equivalence
              </span>
              <p className="text-xs text-text-secondary mt-0.5">Your air exposure equivalent</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('cigarette-calculator')}
              aria-label="Open Cigarette Equivalence Calculator"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-elevated/80 border border-border-subtle text-secondary hover:border-primary transition-colors cursor-pointer"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>

          <div className="relative z-10 my-1">
            <p className="font-headline text-[54px] font-bold text-primary tabular-nums leading-none">
              {cigDaily.toFixed(1)}
            </p>
            <p className="text-sm text-text-primary font-medium mt-2">
              Estimated cigarette-equivalents/day
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-text-secondary">
              <span>
                PM2.5:{' '}
                <strong className="text-text-primary font-headline tabular-nums">
                  {city.pollutants.pm25.toFixed(1)} µg/m³
                </strong>
              </span>
              <span>
                Formula: <code className="font-mono text-secondary">PM2.5 / 22</code>
              </span>
            </div>
          </div>

          <div className="relative z-10 pt-4 border-t border-border-subtle flex flex-col gap-2">
            <p className="text-xs text-text-muted">
              An educational particulate exposure comparison, not a medical equivalence to smoking.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('cigarette-calculator')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline self-start cursor-pointer"
            >
              <span>Adjust exposure duration</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </article>
      </section>

      {/* Six Pollutant Statistics Cards */}
      <section aria-labelledby="pollutantsHeading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="pollutantsHeading" className="font-headline text-xl font-semibold text-text-primary">
            Pollutant Breakdown
          </h2>
          <span className="text-xs text-text-muted">Hourly surface concentrations</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {pollutantCards.map((p) => {
            const Icon = p.icon;
            return (
              <article
                key={p.label}
                className="bg-surface-card border border-border-subtle rounded-xl p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-text-secondary">{p.label}</span>
                  <Icon className={`w-4 h-4 ${p.colorClass}`} />
                </div>
                <p className="font-headline text-2xl font-semibold text-text-primary tabular-nums leading-tight">
                  {p.value}{' '}
                  <span className="text-[11px] text-text-muted font-body font-normal">µg/m³</span>
                </p>
                {renderDelta(p.delta)}
              </article>
            );
          })}
        </div>
      </section>

      {/* Interactive Trend Chart & Health Recommendation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Trend Chart */}
        <article className="lg:col-span-8 bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-xl font-semibold text-text-primary">
                Air Quality Trend
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                PM2.5, PM10, and {aqiSeriesLabel} progression
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Trend time range"
              className="inline-flex items-center p-1 rounded-lg bg-surface-secondary border border-border-subtle gap-1"
            >
              {(['24H', '48H', '7D'] as TrendRange[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={range === r}
                  onClick={() => setRange(r)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    range === r
                      ? 'bg-primary text-on-primary'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-text-secondary">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-1 rounded-full bg-primary inline-block" /> PM2.5 (µg/m³)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-1 rounded-full bg-secondary inline-block" /> PM10 (µg/m³)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-1 rounded-full bg-aqi-poor inline-block" /> {aqiSeriesLabel}
            </span>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="var(--ap-border-subtle)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }}
                  axisLine={{ stroke: 'var(--ap-border-subtle)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--ap-surface-elevated)',
                    border: '1px solid var(--ap-border-subtle)',
                    borderRadius: '10px',
                    color: 'var(--ap-text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey={aqiDataKey}
                  name={aqiSeriesLabel}
                  stroke="#FF944D"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="pm10"
                  name="PM10 (µg/m³)"
                  stroke="#42B8FF"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="pm25"
                  name="PM2.5 (µg/m³)"
                  stroke="#20D6A1"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* Health Advisory */}
        <article
          className={`lg:col-span-4 bg-surface-card border ${category.borderClass} rounded-2xl p-6 flex flex-col justify-between gap-4`}
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-xl font-semibold text-text-primary">
                Health Advisory
              </h2>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${category.badgeClass}`}>
                {category.label}
              </span>
            </div>

            <div className="bg-surface-secondary border border-border-subtle rounded-xl p-4">
              <span className="text-xs font-semibold text-text-primary block mb-1">
                General Public
              </span>
              <p className="text-xs text-text-secondary leading-relaxed">
                {category.generalAdvice}
              </p>
            </div>

            <div className="bg-surface-secondary border border-border-subtle rounded-xl p-4">
              <span className={`text-xs font-semibold block mb-1 ${category.textClass}`}>
                Sensitive Groups
              </span>
              <p className="text-xs text-text-secondary leading-relaxed">
                {category.sensitiveAdvice}
              </p>
            </div>

            <ul className="flex flex-col gap-2.5 text-xs text-text-secondary pt-1">
              {category.actions.map((act, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  {displayAqi > 100 ? (
                    <ShieldAlert className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  )}
                  <span>{act}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </section>

      {/* Data Source Footer */}
      <footer className="bg-surface-card border border-border-subtle rounded-xl px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary">
        <div className="flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-primary shrink-0" />
          <span>
            Powered by{' '}
            <a
              href="https://open-meteo.com/en/docs/air-quality-api"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline font-medium"
            >
              Open-Meteo
            </a>{' '}
            (Copernicus CAMS Atmospheric Data)
          </span>
        </div>
        <span className="text-text-muted tabular-nums">Last synced: {city.updatedAt}</span>
      </footer>
    </div>
  );
}
