import { useEffect, useState } from 'react';
import { RotateCcw, Download, AlertTriangle, Calculator } from 'lucide-react';
import {
  AirQualityPayload,
  AqiStandard,
  BackendStandard,
  LocationRef,
  StandardAqiOutput,
} from '../types/airpulse';
import { formatLocationLabel } from '../data/quickLocations';
import { getCategoryByKey } from '../lib/aqi';
import { postCalculateAqi } from '../lib/apiClient';
import { AqiGauge } from './AqiGauge';

interface AqiCalculatorProps {
  activeLocation: LocationRef;
  airQuality: AirQualityPayload | null;
  defaultStandard: AqiStandard;
}

const POLLUTANT_FIELDS = [
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', avg: '24-hour', cpcbOnly: false },
  { key: 'pm10', label: 'PM10', unit: 'µg/m³', avg: '24-hour', cpcbOnly: false },
  { key: 'no2', label: 'NO2', unit: 'µg/m³', avg: '24h (CPCB) / 1h (EPA)', cpcbOnly: false },
  { key: 'so2', label: 'SO2', unit: 'µg/m³', avg: '24h (CPCB) / 1h (EPA)', cpcbOnly: false },
  { key: 'co', label: 'CO', unit: 'µg/m³', avg: '8-hour', cpcbOnly: false },
  { key: 'o3', label: 'O3', unit: 'µg/m³', avg: '8-hour', cpcbOnly: false },
  { key: 'nh3', label: 'NH3', unit: 'µg/m³', avg: '24-hour', cpcbOnly: true },
  { key: 'pb', label: 'Pb (Lead)', unit: 'µg/m³', avg: '24-hour', cpcbOnly: true },
] as const;

type PollutantKey = (typeof POLLUTANT_FIELDS)[number]['key'];

const EMPTY_INPUTS: Record<PollutantKey, string> = {
  pm25: '',
  pm10: '',
  no2: '',
  so2: '',
  co: '',
  o3: '',
  nh3: '',
  pb: '',
};

export function AqiCalculator({
  activeLocation,
  airQuality,
  defaultStandard,
}: AqiCalculatorProps) {
  const [std, setStd] = useState<BackendStandard>(
    defaultStandard === 'US EPA' ? 'us_epa' : 'cpcb',
  );
  const [enforceCompleteness, setEnforceCompleteness] = useState<boolean>(true);
  const [inputs, setInputs] = useState<Record<PollutantKey, string>>(() => ({
    pm25: airQuality?.current.pm25 != null ? String(airQuality.current.pm25) : '',
    pm10: airQuality?.current.pm10 != null ? String(airQuality.current.pm10) : '',
    no2: airQuality?.current.no2 != null ? String(airQuality.current.no2) : '',
    so2: airQuality?.current.so2 != null ? String(airQuality.current.so2) : '',
    co: airQuality?.current.co != null ? String(airQuality.current.co) : '',
    o3: airQuality?.current.o3 != null ? String(airQuality.current.o3) : '',
    nh3: '',
    pb: '',
  }));

  const [result, setResult] = useState<StandardAqiOutput | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const runCalculation = async (
    nextStd: BackendStandard,
    nextInputs: Record<PollutantKey, string>,
    nextEnforce: boolean,
  ) => {
    const pollutants: Record<string, number | null> = {};
    for (const f of POLLUTANT_FIELDS) {
      const raw = nextInputs[f.key].trim();
      if (raw === '') {
        pollutants[f.key] = null;
      } else {
        const parsed = Number(raw);
        if (!Number.isFinite(parsed) || parsed < 0) {
          setCalcError(`${f.label} must be a non-negative number.`);
          setResult(null);
          return;
        }
        pollutants[f.key] = parsed;
      }
    }

    setIsCalculating(true);
    setCalcError(null);
    try {
      const data = await postCalculateAqi({
        standard: nextStd,
        pollutants,
        enforce_completeness: nextEnforce,
      });
      setResult(data);
    } catch (err) {
      setResult(null);
      setCalcError(err instanceof Error ? err.message : 'Unable to calculate AQI.');
    } finally {
      setIsCalculating(false);
    }
  };

  useEffect(() => {
    runCalculation(std, inputs, enforceCompleteness);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [std, enforceCompleteness]);

  const handleLoadActiveCity = () => {
    if (!airQuality) return;
    const next: Record<PollutantKey, string> = {
      pm25: airQuality.current.pm25 != null ? String(airQuality.current.pm25) : '',
      pm10: airQuality.current.pm10 != null ? String(airQuality.current.pm10) : '',
      no2: airQuality.current.no2 != null ? String(airQuality.current.no2) : '',
      so2: airQuality.current.so2 != null ? String(airQuality.current.so2) : '',
      co: airQuality.current.co != null ? String(airQuality.current.co) : '',
      o3: airQuality.current.o3 != null ? String(airQuality.current.o3) : '',
      nh3: '',
      pb: '',
    };
    setInputs(next);
    runCalculation(std, next, enforceCompleteness);
  };

  const handleReset = () => {
    setInputs(EMPTY_INPUTS);
    setResult(null);
    setCalcError(null);
  };

  const handleChange = (key: PollutantKey, val: string) => {
    setInputs((prev) => ({ ...prev, [key]: val }));
  };

  const visibleFields = POLLUTANT_FIELDS.filter((f) => std === 'cpcb' || !f.cpcbOnly);
  const catMeta = getCategoryByKey(result?.category_key, result?.category);
  const gaugeStd: AqiStandard = std === 'cpcb' ? 'India CPCB' : 'US EPA';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-text-primary">AQI Calculator</h1>
          <p className="text-sm text-text-secondary mt-1">
            Deterministic piecewise linear interpolation using official CPCB NAQI and US EPA breakpoint tables.
          </p>
        </div>
        <div className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex items-center p-1 rounded-lg bg-surface-secondary border border-border-subtle gap-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setStd('cpcb')}
            className={`px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              std === 'cpcb' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            India CPCB
          </button>
          <button
            type="button"
            onClick={() => setStd('us_epa')}
            className={`px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              std === 'us_epa' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            US EPA (2024)
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Inputs */}
        <article className="lg:col-span-7 bg-surface-card border border-border-subtle rounded-2xl p-4 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-lg font-semibold text-text-primary">
                Pollutant Concentrations (µg/m³)
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                Leave missing pollutants blank — missing fields are never treated as zero.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!airQuality}
                onClick={handleLoadActiveCity}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated border border-border-subtle hover:border-primary text-xs font-semibold text-text-primary cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 text-primary" />
                <span>Load {activeLocation.name}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary border border-border-subtle hover:border-primary text-xs font-semibold text-text-secondary cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {visibleFields.map((f) => (
              <label key={f.key} className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between text-xs">
                  <strong className="text-text-primary">{f.label}</strong>
                  <span className="text-text-muted">{f.avg}</span>
                </span>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={inputs[f.key]}
                    onChange={(e) => handleChange(f.key, e.target.value)}
                    placeholder="Optional (blank = missing)"
                    className="w-full pl-3.5 pr-16 py-2.5 rounded-lg bg-surface-secondary border border-border-subtle text-text-primary placeholder:text-text-muted text-base sm:text-sm tabular-nums focus:border-primary focus:outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-text-muted">
                    {f.unit}
                  </span>
                </div>
              </label>
            ))}
          </div>

          {std === 'cpcb' && (
            <label className="flex items-start gap-2.5 bg-surface-secondary border border-border-subtle rounded-xl p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={enforceCompleteness}
                onChange={(e) => setEnforceCompleteness(e.target.checked)}
                className="mt-0.5 accent-[#20D6A1]"
              />
              <span className="text-xs text-text-secondary leading-relaxed">
                <strong className="text-text-primary">Enforce official CPCB minimum data check</strong> —
                requires at least 3 valid pollutant sub-indices including PM2.5 or PM10.
              </span>
            </label>
          )}

          {std === 'cpcb' && (
            <p className="text-[11px] text-text-muted">
              Note: CPCB tables express CO in mg/m³; the backend automatically divides CO µg/m³ inputs by 1000.
            </p>
          )}

          <button
            type="button"
            disabled={isCalculating}
            onClick={() => runCalculation(std, inputs, enforceCompleteness)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:opacity-90 cursor-pointer disabled:opacity-60"
          >
            <Calculator className="w-4 h-4" />
            <span>{isCalculating ? 'Calculating...' : 'Calculate Standard AQI'}</span>
          </button>

          {calcError && (
            <div className="bg-surface-secondary border border-warning/60 rounded-xl p-3 text-xs text-warning flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{calcError}</span>
            </div>
          )}
        </article>

        {/* Results */}
        <article className="lg:col-span-5 bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-lg font-semibold text-text-primary">
                Calculated Result
              </h2>
              <p className="text-xs text-text-muted">
                {std === 'cpcb' ? 'India CPCB NAQI' : 'US EPA AQI (2024)'}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${catMeta.badgeClass}`}>
              {result?.status === 'calculated' ? catMeta.label : 'Unavailable'}
            </span>
          </div>

          <AqiGauge
            value={result?.status === 'calculated' ? result.aqi : null}
            category={catMeta}
            standard={gaugeStd}
            sublabel={
              result?.status === 'calculated'
                ? `${std === 'cpcb' ? 'CPCB NAQI' : 'US EPA'} (0–500)`
                : 'Insufficient data'
            }
          />

          {result?.status === 'unavailable' && (
            <div className="bg-surface-secondary border border-warning/50 rounded-xl p-4 text-xs text-warning leading-relaxed">
              {result.reason}
            </div>
          )}

          {result?.exceeds_upper_breakpoint && (
            <div className="bg-surface-secondary border border-danger/50 rounded-xl p-3 text-xs text-danger">
              One or more pollutants exceed the highest documented breakpoint (capped at AQI 500).
            </div>
          )}

          {result?.status === 'calculated' && (
            <div className="bg-surface-secondary border border-border-subtle rounded-xl p-4 flex items-center justify-between text-sm">
              <span className="text-text-secondary">Dominant Pollutant</span>
              <span className={`font-headline font-bold ${catMeta.textClass}`}>
                {result.dominant_label}
              </span>
            </div>
          )}

          {/* Sub-index breakdown */}
          {result && result.details.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold text-text-secondary">Sub-Index Breakdown</h3>
              <div className="divide-y divide-border-subtle border border-border-subtle rounded-xl overflow-hidden">
                {result.details.map((d) => (
                  <div key={d.key} className="px-3.5 py-2.5 bg-surface-secondary flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-text-primary">{d.label}</span>
                      <span className="text-text-muted ml-2 tabular-nums">
                        {d.concentration} {d.unit} · {d.averaging_period}
                      </span>
                    </div>
                    <span className="font-headline font-bold text-text-primary tabular-nums">
                      {d.sub_index}
                      {d.exceeds_upper_breakpoint ? '+' : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-text-muted leading-relaxed border-t border-border-subtle pt-3">
            Formula: <code className="font-mono text-text-secondary">Ip = ((I_HI - I_LO) / (B_HI - B_LO)) × (Cp - B_LO) + I_LO</code>,{' '}
            <code className="font-mono text-text-secondary">AQI = max(Ip)</code>.
            When loading {formatLocationLabel(activeLocation)}, inputs reflect current model snapshot values rather than regulatory 24h station averages.
          </p>
        </article>
      </section>
    </div>
  );
}
