import { useEffect, useState } from 'react';
import { RotateCcw, Download, AlertTriangle, Clock, Activity } from 'lucide-react';
import {
  AirQualityPayload,
  CigaretteCumulativeResponse,
  CigaretteDurationResponse,
  LocationRef,
} from '../types/airpulse';
import { QUICK_LOCATIONS, formatLocationLabel } from '../data/quickLocations';
import {
  postCalculateCigarettesCumulative,
  postCalculateCigarettesDuration,
} from '../lib/apiClient';
import { AIRPULSE_IMAGES } from '../lib/assets';

interface CigaretteCalculatorProps {
  activeLocation: LocationRef;
  airQuality: AirQualityPayload | null;
  onSelectLocation: (loc: LocationRef) => void;
}

const DURATION_PRESETS = [1, 4, 8, 12, 24];

export function CigaretteCalculator({
  activeLocation,
  airQuality,
  onSelectLocation,
}: CigaretteCalculatorProps) {
  const [mode, setMode] = useState<'duration' | 'cumulative'>('duration');
  const [pm25Input, setPm25Input] = useState<string>(
    airQuality?.current.pm25 != null ? String(airQuality.current.pm25) : '88',
  );
  const [hoursInput, setHoursInput] = useState<string>('8');

  const [durationResult, setDurationResult] = useState<CigaretteDurationResponse | null>(null);
  const [cumulativeResult, setCumulativeResult] = useState<CigaretteCumulativeResponse | null>(null);
  const [cumulativeHours, setCumulativeHours] = useState<number>(24);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const runDurationCalc = async (pmStr: string, hrStr: string) => {
    setError(null);
    const pm = Number(pmStr);
    const hrs = Number(hrStr);
    if (pmStr.trim() === '' || !Number.isFinite(pm)) {
      setDurationResult(null);
      setError('Please enter a valid PM2.5 concentration.');
      return;
    }
    if (hrStr.trim() === '' || !Number.isFinite(hrs)) {
      setDurationResult(null);
      setError('Please enter a valid exposure duration in hours.');
      return;
    }
    setLoading(true);
    try {
      const res = await postCalculateCigarettesDuration({ pm25: pm, exposure_hours: hrs });
      setDurationResult(res);
    } catch (err) {
      setDurationResult(null);
      setError(err instanceof Error ? err.message : 'Calculation failed.');
    } finally {
      setLoading(false);
    }
  };

  const runCumulativeCalc = async (windowHours: number) => {
    if (!airQuality) {
      setCumulativeResult(null);
      setError('Live hourly PM2.5 data is unavailable for this location.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const cutoff = airQuality.updated_at;
      const past = cutoff
        ? airQuality.hourly.filter((h) => h.time <= cutoff)
        : airQuality.hourly;
      const slice = past.length > windowHours ? past.slice(past.length - windowHours) : past;
      const hourlyPm25 = slice.map((h) => h.pm25);
      const res = await postCalculateCigarettesCumulative({
        hourly_pm25: hourlyPm25,
        hours_per_reading: 1,
      });
      setCumulativeResult(res);
    } catch (err) {
      setCumulativeResult(null);
      setError(err instanceof Error ? err.message : 'Cumulative calculation failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode === 'duration') {
      runDurationCalc(pm25Input, hoursInput);
    } else {
      runCumulativeCalc(cumulativeHours);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, cumulativeHours, airQuality]);

  const handleLoadActivePm25 = () => {
    if (airQuality?.current.pm25 == null) {
      setError('Current PM2.5 is unavailable for the selected location.');
      return;
    }
    const nextPm = String(airQuality.current.pm25);
    setPm25Input(nextPm);
    runDurationCalc(nextPm, hoursInput);
  };

  const handleReset = () => {
    setPm25Input('88');
    setHoursInput('8');
    setError(null);
    runDurationCalc('88', '8');
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-text-primary">
            Cigarette-Equivalent Calculator
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Educational Berkeley Earth PM2.5 comparison (~22 µg/m³ over 24h ≈ 1 cigarette/day). Never calculated from AQI.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-surface-secondary border border-border-subtle gap-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('duration')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'duration' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Constant Exposure
          </button>
          <button
            type="button"
            onClick={() => setMode('cumulative')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'cumulative' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Cumulative Hourly
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <article className="lg:col-span-6 bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-5">
          {mode === 'duration' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-lg font-semibold text-text-primary">
                  Exposure Parameters
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={airQuality?.current.pm25 == null}
                    onClick={handleLoadActivePm25}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated border border-border-subtle hover:border-primary text-xs font-semibold text-text-primary cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5 text-primary" />
                    <span>Use {activeLocation.name} PM2.5</span>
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

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-primary">
                  Average PM2.5 Concentration (µg/m³)
                </span>
                <input
                  type="number"
                  step="any"
                  value={pm25Input}
                  onChange={(e) => setPm25Input(e.target.value)}
                  placeholder="e.g. 88"
                  className="w-full px-4 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-text-primary font-headline text-lg tabular-nums focus:border-primary focus:outline-none"
                />
              </label>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary" />
                  <span>Exposure Duration (hours)</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {DURATION_PRESETS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => {
                        const s = String(h);
                        setHoursInput(s);
                        runDurationCalc(pm25Input, s);
                      }}
                      className={`px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                        hoursInput === String(h)
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-secondary text-text-secondary border-border-subtle hover:border-primary'
                      }`}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  step="any"
                  value={hoursInput}
                  onChange={(e) => setHoursInput(e.target.value)}
                  placeholder="Custom hours (e.g. 8)"
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-text-primary text-sm tabular-nums focus:border-primary focus:outline-none mt-1"
                />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => runDurationCalc(pm25Input, hoursInput)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:opacity-90 cursor-pointer disabled:opacity-60"
              >
                <Activity className="w-4 h-4" />
                <span>{loading ? 'Calculating...' : 'Calculate Equivalence'}</span>
              </button>
            </>
          ) : (
            <>
              <div>
                <h2 className="font-headline text-lg font-semibold text-text-primary">
                  Cumulative Hourly Exposure
                </h2>
                <p className="text-xs text-text-secondary mt-1">
                  Uses actual hourly PM2.5 readings for <strong className="text-text-primary">{formatLocationLabel(activeLocation)}</strong>. Missing hours are excluded rather than treated as zero.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {QUICK_LOCATIONS.slice(0, 6).map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => onSelectLocation(loc)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      loc.id === activeLocation.id
                        ? 'bg-primary/15 border-primary/50 text-primary'
                        : 'bg-surface-secondary border-border-subtle text-text-secondary hover:border-primary'
                    }`}
                  >
                    {loc.name}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-text-primary">Historical Window</span>
                <div className="flex gap-2">
                  {[12, 24, 48].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setCumulativeHours(w)}
                      className={`px-4 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                        cumulativeHours === w
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-secondary text-text-secondary border-border-subtle hover:border-primary'
                      }`}
                    >
                      Last {w}h
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="bg-surface-secondary border border-warning/60 rounded-xl p-3.5 text-xs text-warning flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </article>

        {/* Results */}
        <article className="lg:col-span-6 relative overflow-hidden bg-surface-card border border-primary/40 rounded-2xl p-6 flex flex-col gap-5">
          <img src={AIRPULSE_IMAGES.cigaretteBg} alt="" aria-hidden="true" referrerPolicy="no-referrer" className="absolute inset-0 w-full h-full object-cover opacity-30" />
          <div className="absolute inset-0 scrim-card-t" />

          <div className="relative z-10 flex flex-col gap-5">
            {mode === 'duration' && durationResult ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">
                    Exposure Result ({durationResult.exposure_hours}h)
                  </span>
                  <span className="text-xs text-text-secondary tabular-nums">
                    PM2.5: {durationResult.pm25} µg/m³
                  </span>
                </div>

                <div>
                  <p className="font-headline text-6xl font-bold text-primary tabular-nums leading-none">
                    {durationResult.exposure_equivalent.toFixed(2)}
                  </p>
                  <p className="text-sm text-text-primary font-medium mt-2">
                    Estimated cigarette-equivalents for {durationResult.exposure_hours} hour(s)
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3.5">
                    <span className="text-[11px] text-text-muted block">24-hour daily rate</span>
                    <span className="font-headline text-xl font-bold text-text-primary tabular-nums">
                      {durationResult.daily_equivalent.toFixed(2)} / day
                    </span>
                  </div>
                  <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3.5">
                    <span className="text-[11px] text-text-muted block">Exact (4 decimals)</span>
                    <span className="font-headline text-xl font-bold text-secondary tabular-nums">
                      {durationResult.exposure_equivalent.toFixed(4)}
                    </span>
                  </div>
                </div>

                <div className="bg-surface-secondary/85 border border-border-subtle rounded-xl p-4 flex flex-col gap-1 text-xs font-mono text-text-secondary">
                  <span>Daily: C = {durationResult.pm25} / 22 = {durationResult.daily_equivalent.toFixed(2)}</span>
                  <span>
                    Duration: C_T = ({durationResult.pm25} × {durationResult.exposure_hours}) / (22 × 24) = {durationResult.exposure_equivalent.toFixed(4)}
                  </span>
                </div>

                <p className="text-xs text-text-muted leading-relaxed border-t border-border-subtle pt-4">
                  {durationResult.disclaimer}
                </p>
              </>
            ) : mode === 'cumulative' && cumulativeResult ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">
                    Cumulative Hourly Result ({cumulativeResult.valid_hours} valid hrs)
                  </span>
                  <span className="text-xs text-text-secondary tabular-nums">
                    Excluded missing: {cumulativeResult.missing_hours}
                  </span>
                </div>

                <div>
                  <p className="font-headline text-6xl font-bold text-primary tabular-nums leading-none">
                    {cumulativeResult.cumulative_equivalent !== null
                      ? cumulativeResult.cumulative_equivalent.toFixed(2)
                      : 'Unavailable'}
                  </p>
                  <p className="text-sm text-text-primary font-medium mt-2">
                    Cumulative estimated cigarette-equivalents
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3.5">
                    <span className="text-[11px] text-text-muted block">Mean valid PM2.5</span>
                    <span className="font-headline text-xl font-bold text-text-primary tabular-nums">
                      {cumulativeResult.average_pm25 !== null ? `${cumulativeResult.average_pm25} µg/m³` : 'Unavailable'}
                    </span>
                  </div>
                  <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3.5">
                    <span className="text-[11px] text-text-muted block">Valid / Total hours</span>
                    <span className="font-headline text-xl font-bold text-secondary tabular-nums">
                      {cumulativeResult.valid_hours} / {cumulativeResult.total_hours_input}
                    </span>
                  </div>
                </div>

                {cumulativeResult.warning && (
                  <p className="text-xs text-warning">{cumulativeResult.warning}</p>
                )}

                <p className="text-xs text-text-muted leading-relaxed border-t border-border-subtle pt-4">
                  {cumulativeResult.disclaimer}
                </p>
              </>
            ) : (
              <div className="py-12 text-center text-sm text-text-secondary">
                {loading ? 'Calculating...' : 'Enter valid PM2.5 and exposure duration values to compute cigarette equivalence.'}
              </div>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
