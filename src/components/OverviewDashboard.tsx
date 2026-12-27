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
  RefreshCw,
  AlertTriangle,
  Radio,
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
import {
  AirQualityPayload,
  AppRoute,
  AqiStandard,
  DataProvider,
  LocationRef,
  WaqiStationData,
} from '../types/airpulse';
import { formatLocationLabel } from '../data/quickLocations';
import { AIRPULSE_IMAGES } from '../lib/assets';
import {
  formatCigarettes,
  formatPollutantValue,
  formatTimestamp,
  getAqiCategory,
  getCategoryByKey,
} from '../lib/aqi';
import { postAiExplain } from '../lib/apiClient';
import { AqiGauge } from './AqiGauge';

interface OverviewDashboardProps {
  location: LocationRef;
  airQuality: AirQualityPayload | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  standard: AqiStandard;
  provider: DataProvider;
  waqiData: WaqiStationData | null;
  waqiError: string | null;
  isLoadingWaqi: boolean;
  geminiAvailable: boolean;
  onNavigate: (route: AppRoute) => void;
}

type TrendRange = '24H' | '48H';

export function OverviewDashboard({
  location,
  airQuality,
  isLoading,
  error,
  onRetry,
  standard,
  provider,
  waqiData,
  waqiError,
  isLoadingWaqi,
  geminiAvailable,
  onNavigate,
}: OverviewDashboardProps) {
  const [range, setRange] = useState<TrendRange>('24H');
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const handleExplainWithAi = async () => {
    if (!airQuality) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await postAiExplain({
        mode: 'single',
        location_label: formatLocationLabel(location),
        data: {
          source: airQuality.source,
          source_type: airQuality.source_type,
          updated_at: airQuality.updated_at,
          us_aqi_provider_reported: airQuality.current.us_aqi,
          european_aqi_provider_reported: airQuality.current.european_aqi,
          cpcb_calculated: {
            status: airQuality.calculated_aqi.cpcb.status,
            aqi: airQuality.calculated_aqi.cpcb.aqi,
            reason: airQuality.calculated_aqi.cpcb.reason,
          },
          pollutants_ug_m3: {
            pm25: airQuality.current.pm25,
            pm10: airQuality.current.pm10,
            co: airQuality.current.co,
            no2: airQuality.current.no2,
            so2: airQuality.current.so2,
            o3: airQuality.current.o3,
          },
          daily_cigarette_equivalent: airQuality.current.daily_cigarettes,
        },
      });
      setAiExplanation(res.explanation);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate explanation right now.');
    } finally {
      setAiLoading(false);
    }
  };

  // Loading skeleton state (never shows mock readings!)
  if (isLoading && !airQuality) {
    return (
      <div className="flex flex-col gap-6 animate-pulse">
        <div className="h-12 w-72 rounded-xl bg-surface-card border border-border-subtle" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-72 rounded-2xl bg-surface-card border border-border-subtle" />
          <div className="lg:col-span-5 h-72 rounded-2xl bg-surface-card border border-border-subtle" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-28 rounded-xl bg-surface-card border border-border-subtle" />
          ))}
        </div>
      </div>
    );
  }

  // Honest error state with Retry (never invents readings!)
  if (error || !airQuality) {
    return (
      <div className="bg-surface-card border border-border-subtle rounded-2xl p-8 flex flex-col items-center text-center gap-4 max-w-2xl mx-auto my-8">
        <AlertTriangle className="w-10 h-10 text-warning" />
        <h1 className="font-headline text-2xl font-bold text-text-primary">
          Air Quality Data Unavailable
        </h1>
        <p className="text-sm text-text-secondary max-w-md">
          {error || 'No live readings were returned for this location.'} AirPulse does not display
          fabricated or placeholder readings when live telemetry cannot be reached.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-90 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Retry Live Fetch</span>
        </button>
      </div>
    );
  }

  const { current, deltas_24h: deltas, calculated_aqi: calcAqi } = airQuality;

  // Separate, clearly labeled AQI metrics
  const usCat = getCategoryByKey(current.us_aqi_category_key, current.us_aqi_category);
  const euCat = getCategoryByKey(current.european_aqi_category_key, current.european_aqi_category);
  const cpcbCat =
    calcAqi.cpcb.status === 'calculated'
      ? getCategoryByKey(calcAqi.cpcb.category_key, calcAqi.cpcb.category)
      : getAqiCategory(null, 'India CPCB');

  // Gauge uses the user's selected default standard transparently
  const primaryGaugeValue =
    standard === 'India CPCB'
      ? calcAqi.cpcb.aqi
      : standard === 'European AQI'
        ? current.european_aqi
        : current.us_aqi;
  const primaryGaugeCat =
    standard === 'India CPCB' ? cpcbCat : standard === 'European AQI' ? euCat : usCat;
  const primaryGaugeSublabel =
    standard === 'India CPCB'
      ? 'Calculated CPCB (model snapshot)'
      : standard === 'European AQI'
        ? 'Provider European AQI (0–120)'
        : 'Provider US AQI (0–500)';

  // Build historical slice up to current updated_at for chart
  const cutoff = airQuality.updated_at;
  const pastHourly = cutoff
    ? airQuality.hourly.filter((h) => h.time <= cutoff)
    : airQuality.hourly;
  const targetLen = range === '24H' ? 24 : 48;
  const chartSlice = (pastHourly.length > targetLen
    ? pastHourly.slice(pastHourly.length - targetLen)
    : pastHourly
  ).map((h) => ({
    label: h.time.slice(11, 16),
    pm25: h.pm25,
    pm10: h.pm10,
    us_aqi: h.us_aqi,
    european_aqi: h.european_aqi,
  }));

  const pollutantCards = [
    { label: 'PM2.5', value: current.pm25, decimals: 1, delta: deltas.pm25, unit: airQuality.units.pm25, icon: CircleDot },
    { label: 'PM10', value: current.pm10, decimals: 1, delta: deltas.pm10, unit: airQuality.units.pm10, icon: Sparkles },
    { label: 'CO', value: current.co, decimals: 0, delta: deltas.co, unit: airQuality.units.co, icon: Cloud },
    { label: 'NO2', value: current.no2, decimals: 1, delta: deltas.no2, unit: airQuality.units.no2, icon: Wind },
    { label: 'SO2', value: current.so2, decimals: 1, delta: deltas.so2, unit: airQuality.units.so2, icon: FlaskConical },
    { label: 'O3', value: current.o3, decimals: 1, delta: deltas.o3, unit: airQuality.units.o3, icon: Sun },
  ];

  const renderDelta = (delta: number | null) => {
    if (delta === null) {
      return <span className="text-xs text-text-muted">24h delta unavailable</span>;
    }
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
        <Minus className="w-3.5 h-3.5" /> Stable vs 24h
      </span>
    );
  };

  const advisory =
    standard === 'European AQI' ? current.advisory_eaqi : current.advisory_us;

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-text-primary">Air Quality Overview</h1>
          <p className="text-sm text-text-secondary mt-1">
            Live atmospheric model telemetry separated by standard and data source.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            <span className="text-text-primary font-medium">{formatLocationLabel(location)}</span>
          </span>
          <span aria-hidden="true" className="text-border-subtle">·</span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-text-muted" />
            {formatTimestamp(airQuality.updated_at)} ({airQuality.timezone})
          </span>
        </div>
      </section>

      {/* Transparent Data Source Notice */}
      <div className="bg-surface-secondary border border-border-subtle rounded-xl px-4 py-3 text-xs text-text-secondary flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong className="text-text-primary">Source: {airQuality.source}</strong> · Model-based estimate — not an official CPCB or EPA ground-station reading.
        </span>
        {geminiAvailable && (
          <button
            type="button"
            onClick={handleExplainWithAi}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/15 text-secondary border border-secondary/30 hover:bg-secondary/25 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'Summarizing...' : 'Explain Current Air'}</span>
          </button>
        )}
      </div>

      {/* Optional AI Summary Card */}
      {(aiExplanation || aiError) && (
        <article className="bg-surface-card border border-secondary/40 rounded-xl p-4 flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-secondary">Plain-Language Summary (from validated readings)</span>
          {aiError ? (
            <p className="text-xs text-warning">{aiError}</p>
          ) : (
            <p className="text-sm text-text-primary leading-relaxed">{aiExplanation}</p>
          )}
        </article>
      )}

      {/* Optional WAQI Station Feed Banner when enabled */}
      {provider === 'waqi' && (
        <article className="bg-surface-card border border-primary/30 rounded-xl p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
              <Radio className="w-4 h-4" />
              WAQI Ground-Station Observation
            </span>
            {waqiData?.updated_at && (
              <span className="text-[11px] text-text-muted tabular-nums">
                {formatTimestamp(waqiData.updated_at)}
              </span>
            )}
          </div>
          {isLoadingWaqi ? (
            <p className="text-xs text-text-secondary">Fetching nearest monitoring station...</p>
          ) : waqiError ? (
            <p className="text-xs text-warning">{waqiError}</p>
          ) : waqiData ? (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-text-secondary">
                <span>
                  Station:{' '}
                  {waqiData.station_url && /^https?:\/\//i.test(waqiData.station_url) ? (
                    <a
                      href={waqiData.station_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-text-primary font-semibold underline decoration-border-subtle hover:decoration-primary"
                    >
                      {waqiData.station_name || 'Nearest station'}
                    </a>
                  ) : (
                    <strong className="text-text-primary">{waqiData.station_name || 'Nearest station'}</strong>
                  )}
                </span>
                <span>
                  Station AQI (IAQI): <strong className="text-text-primary tabular-nums">{waqiData.aqi ?? 'Unavailable'}</strong>{' '}
                  {waqiData.aqi_category ? `(${waqiData.aqi_category})` : ''}
                </span>
                <span className="text-text-muted">Dominant: {waqiData.dominant_pollutant ?? 'Unavailable'}</span>
              </div>
              <p className="text-[11px] text-text-muted leading-relaxed">
                {waqiData.notice} Open-Meteo remains the source for raw µg/m³ concentrations, forecasts, and cigarette-equivalence calculations.
              </p>
              {waqiData.attributions.length > 0 && (
                <p className="text-[11px] text-text-muted">
                  Attribution: {waqiData.attributions.join(' · ')}
                </p>
              )}
            </div>
          ) : null}
        </article>
      )}

      {/* Main AQI Card & Cigarette Equivalence Signature Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Main AQI Card — shows US AQI, European AQI, and Calculated CPCB separately */}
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
                {standard} · {standard === 'India CPCB' ? 'Calculated from CAMS snapshot' : 'Provider-reported (Open-Meteo)'}
              </span>
              <h2 className="font-headline text-2xl font-semibold text-text-primary">
                {formatLocationLabel(location)}
              </h2>
            </div>
            <span className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold ${primaryGaugeCat.badgeClass}`}>
              {primaryGaugeCat.label}
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            <AqiGauge
              value={primaryGaugeValue}
              category={primaryGaugeCat}
              standard={standard}
              sublabel={primaryGaugeSublabel}
            />

            <div className="flex flex-col gap-3">
              <div className="bg-surface-secondary/85 border border-border-subtle rounded-xl p-3 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-text-secondary block">US AQI</span>
                  <span className="text-[11px] text-text-muted">Provider-reported</span>
                </div>
                <span className={`font-headline text-base font-semibold tabular-nums ${usCat.textClass}`}>
                  {current.us_aqi !== null ? `${current.us_aqi} · ${usCat.label}` : 'Unavailable'}
                </span>
              </div>
              <div className="bg-surface-secondary/85 border border-border-subtle rounded-xl p-3 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-text-secondary block">European AQI</span>
                  <span className="text-[11px] text-text-muted">Provider-reported</span>
                </div>
                <span className={`font-headline text-base font-semibold tabular-nums ${euCat.textClass}`}>
                  {current.european_aqi !== null ? `${current.european_aqi} · ${euCat.label}` : 'Unavailable'}
                </span>
              </div>
              <div className="bg-surface-secondary/85 border border-border-subtle rounded-xl p-3 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-text-secondary block">India CPCB (Calc.)</span>
                  <span className="text-[11px] text-text-muted">Model snapshot check</span>
                </div>
                <span className={`font-headline text-sm font-semibold tabular-nums ${cpcbCat.textClass}`}>
                  {calcAqi.cpcb.status === 'calculated' && calcAqi.cpcb.aqi !== null
                    ? `${calcAqi.cpcb.aqi} · ${cpcbCat.label}`
                    : 'Unavailable'}
                </span>
              </div>
            </div>
          </div>

          {calcAqi.cpcb.status === 'unavailable' && standard === 'India CPCB' && (
            <p className="relative z-10 text-xs text-warning">{calcAqi.cpcb.reason}</p>
          )}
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
              <span className="text-xs font-semibold text-primary block">Cigarette Equivalence</span>
              <p className="text-xs text-text-secondary mt-0.5">Derived from PM2.5 only (never AQI)</p>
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
            <p className="font-headline text-[50px] font-bold text-primary tabular-nums leading-none">
              {current.daily_cigarettes !== null
                ? formatCigarettes(current.daily_cigarettes, 2)
                : 'Unavailable'}
            </p>
            <p className="text-sm text-text-primary font-medium mt-2">
              Estimated cigarette-equivalents/day
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-text-secondary">
              <span>
                PM2.5:{' '}
                <strong className="text-text-primary font-headline tabular-nums">
                  {current.pm25 !== null ? `${formatPollutantValue(current.pm25, 1)} ${airQuality.units.pm25}` : 'Unavailable'}
                </strong>
              </span>
              <span>
                Formula: <code className="font-mono text-secondary">PM2.5 / 22</code>
              </span>
            </div>
          </div>

          <div className="relative z-10 pt-4 border-t border-border-subtle flex flex-col gap-2">
            <p className="text-xs text-text-muted leading-relaxed">
              This is an approximate educational comparison based on PM2.5 exposure — not a medical equivalence to smoking tobacco.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('cigarette-calculator')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline self-start cursor-pointer"
            >
              <span>Adjust duration or cumulative hours</span>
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
          <span className="text-xs text-text-muted">
            Current surface model concentrations · Missing values shown as Unavailable
          </span>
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
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <p className="font-headline text-2xl font-semibold text-text-primary tabular-nums leading-tight">
                  {p.value !== null ? (
                    <>
                      {formatPollutantValue(p.value, p.decimals)}{' '}
                      <span className="text-[11px] text-text-muted font-body font-normal">{p.unit}</span>
                    </>
                  ) : (
                    <span className="text-sm text-text-muted font-body font-normal">Unavailable</span>
                  )}
                </p>
                {renderDelta(p.delta)}
              </article>
            );
          })}
        </div>
      </section>

      {/* Trend Chart & Health Advisory */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <article className="lg:col-span-8 bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-xl font-semibold text-text-primary">
                Recent Hourly Trend
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                PM2.5, PM10, US AQI, and European AQI · Open-Meteo CAMS model series
              </p>
            </div>
            <div className="inline-flex items-center p-1 rounded-lg bg-surface-secondary border border-border-subtle gap-1">
              {(['24H', '48H'] as TrendRange[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    range === r ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartSlice} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="var(--ap-border-subtle)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }} axisLine={{ stroke: 'var(--ap-border-subtle)' }} tickLine={false} />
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
          <button
            type="button"
            onClick={() => onNavigate('trends')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:underline self-start cursor-pointer"
          >
            <span>Explore up to 30 days of historical trends</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </article>

        <article className={`lg:col-span-4 bg-surface-card border ${primaryGaugeCat.borderClass} rounded-2xl p-6 flex flex-col gap-4`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-xl font-semibold text-text-primary">Health Guidance</h2>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${primaryGaugeCat.badgeClass}`}>
              {primaryGaugeCat.label}
            </span>
          </div>

          <div className="bg-surface-secondary border border-border-subtle rounded-xl p-4">
            <span className="text-xs font-semibold text-text-primary block mb-1">General Public</span>
            <p className="text-xs text-text-secondary leading-relaxed">
              {advisory?.general ?? primaryGaugeCat.generalAdvice}
            </p>
          </div>

          <div className="bg-surface-secondary border border-border-subtle rounded-xl p-4">
            <span className={`text-xs font-semibold block mb-1 ${primaryGaugeCat.textClass}`}>
              Sensitive Groups
            </span>
            <p className="text-xs text-text-secondary leading-relaxed">
              {advisory?.sensitive ?? primaryGaugeCat.sensitiveAdvice}
            </p>
          </div>

          <ul className="flex flex-col gap-2.5 text-xs text-text-secondary pt-1">
            {primaryGaugeCat.actions.map((act, idx) => (
              <li key={idx} className="flex items-start gap-2">
                {primaryGaugeValue !== null && primaryGaugeValue > 100 ? (
                  <ShieldAlert className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                )}
                <span>{act}</span>
              </li>
            ))}
          </ul>

          <p className="text-[11px] text-text-muted mt-auto pt-2 border-t border-border-subtle">
            Educational guidance only — not individualized medical advice.
          </p>
        </article>
      </section>
    </div>
  );
}
