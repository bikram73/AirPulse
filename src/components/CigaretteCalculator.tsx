import { useEffect, useState } from 'react';
import { RotateCcw, Download, AlertTriangle, Clock, Activity, ArrowLeftRight } from 'lucide-react';
import {
  AirQualityPayload,
  AqiStandard,
  AqiToCigarettesResponse,
  BackendStandard,
  CigaretteCumulativeResponse,
  CigaretteDurationResponse,
  CigarettesToAqiResponse,
  LocationRef,
} from '../types/airpulse';
import { QUICK_LOCATIONS, formatLocationLabel } from '../data/quickLocations';
import {
  postAqiToCigarettes,
  postCalculateCigarettesCumulative,
  postCalculateCigarettesDuration,
  postCigarettesToAqi,
} from '../lib/apiClient';
import { getCategoryByKey } from '../lib/aqi';
import { AIRPULSE_IMAGES } from '../lib/assets';
import { AqiGauge } from './AqiGauge';

interface CigaretteCalculatorProps {
  activeLocation: LocationRef;
  airQuality: AirQualityPayload | null;
  onSelectLocation: (loc: LocationRef) => void;
}

type CalcMode = 'duration' | 'cumulative' | 'aqi_to_cig' | 'cig_to_aqi';

const DURATION_PRESETS = [1, 4, 8, 12, 24];

const MODE_TABS: Array<{ id: CalcMode; label: string }> = [
  { id: 'duration', label: 'PM2.5 → Cigarettes' },
  { id: 'aqi_to_cig', label: 'AQI → Cigarettes' },
  { id: 'cig_to_aqi', label: 'Cigarettes → AQI' },
  { id: 'cumulative', label: 'Cumulative Hourly' },
];

export function CigaretteCalculator({
  activeLocation,
  airQuality,
  onSelectLocation,
}: CigaretteCalculatorProps) {
  const [mode, setMode] = useState<CalcMode>('duration');

  // Shared exposure duration & standard for manual modes
  const [hoursInput, setHoursInput] = useState<string>('24');
  const [std, setStd] = useState<BackendStandard>('cpcb');

  // Mode inputs
  const [pm25Input, setPm25Input] = useState<string>(
    airQuality?.current.pm25 != null ? String(airQuality.current.pm25) : '88',
  );
  const [aqiInput, setAqiInput] = useState<string>(
    airQuality?.calculated_aqi.cpcb.aqi != null
      ? String(airQuality.calculated_aqi.cpcb.aqi)
      : '193',
  );
  const [cigInput, setCigInput] = useState<string>('4');

  // Results
  const [durationResult, setDurationResult] = useState<CigaretteDurationResponse | null>(null);
  const [cumulativeResult, setCumulativeResult] = useState<CigaretteCumulativeResponse | null>(null);
  const [aqiToCigResult, setAqiToCigResult] = useState<AqiToCigarettesResponse | null>(null);
  const [cigToAqiResult, setCigToAqiResult] = useState<CigarettesToAqiResponse | null>(null);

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

  const runAqiToCigCalc = async (aqiStr: string, hrStr: string, nextStd: BackendStandard) => {
    setError(null);
    const aqiVal = Number(aqiStr);
    const hrs = Number(hrStr);
    if (aqiStr.trim() === '' || !Number.isFinite(aqiVal)) {
      setAqiToCigResult(null);
      setError('Please enter a valid AQI value (0–500).');
      return;
    }
    if (hrStr.trim() === '' || !Number.isFinite(hrs)) {
      setAqiToCigResult(null);
      setError('Please enter a valid exposure duration in hours.');
      return;
    }
    setLoading(true);
    try {
      const res = await postAqiToCigarettes({ aqi: aqiVal, standard: nextStd, exposure_hours: hrs });
      setAqiToCigResult(res);
    } catch (err) {
      setAqiToCigResult(null);
      setError(err instanceof Error ? err.message : 'Conversion failed.');
    } finally {
      setLoading(false);
    }
  };

  const runCigToAqiCalc = async (cigStr: string, hrStr: string, nextStd: BackendStandard) => {
    setError(null);
    const cigs = Number(cigStr);
    const hrs = Number(hrStr);
    if (cigStr.trim() === '' || !Number.isFinite(cigs)) {
      setCigToAqiResult(null);
      setError('Please enter a valid number of cigarettes.');
      return;
    }
    if (hrStr.trim() === '' || !Number.isFinite(hrs)) {
      setCigToAqiResult(null);
      setError('Please enter a valid exposure duration in hours.');
      return;
    }
    setLoading(true);
    try {
      const res = await postCigarettesToAqi({ cigarettes: cigs, standard: nextStd, exposure_hours: hrs });
      setCigToAqiResult(res);
    } catch (err) {
      setCigToAqiResult(null);
      setError(err instanceof Error ? err.message : 'Conversion failed.');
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
    setError(null);
    if (mode === 'duration') {
      runDurationCalc(pm25Input, hoursInput);
    } else if (mode === 'aqi_to_cig') {
      runAqiToCigCalc(aqiInput, hoursInput, std);
    } else if (mode === 'cig_to_aqi') {
      runCigToAqiCalc(cigInput, hoursInput, std);
    } else {
      runCumulativeCalc(cumulativeHours);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, cumulativeHours, std, airQuality]);

  const handleLoadActivePm25 = () => {
    if (airQuality?.current.pm25 == null) {
      setError('Current PM2.5 is unavailable for the selected location.');
      return;
    }
    const nextPm = String(airQuality.current.pm25);
    setPm25Input(nextPm);
    runDurationCalc(nextPm, hoursInput);
  };

  const handleLoadActiveAqi = () => {
    const val = std === 'cpcb' ? airQuality?.calculated_aqi.cpcb.aqi : airQuality?.current.us_aqi;
    if (val == null) {
      setError(`Current ${std === 'cpcb' ? 'India CPCB' : 'US EPA'} AQI is unavailable for ${activeLocation.name}.`);
      return;
    }
    const nextAqi = String(val);
    setAqiInput(nextAqi);
    runAqiToCigCalc(nextAqi, hoursInput, std);
  };

  const handlePresetHours = (h: number) => {
    const s = String(h);
    setHoursInput(s);
    if (mode === 'duration') runDurationCalc(pm25Input, s);
    else if (mode === 'aqi_to_cig') runAqiToCigCalc(aqiInput, s, std);
    else if (mode === 'cig_to_aqi') runCigToAqiCalc(cigInput, s, std);
  };

  const handleReset = () => {
    setError(null);
    if (mode === 'duration') {
      setPm25Input('88');
      setHoursInput('8');
      runDurationCalc('88', '8');
    } else if (mode === 'aqi_to_cig') {
      setAqiInput('193');
      setHoursInput('24');
      runAqiToCigCalc('193', '24', std);
    } else if (mode === 'cig_to_aqi') {
      setCigInput('4');
      setHoursInput('24');
      runCigToAqiCalc('4', '24', std);
    }
  };

  const renderStandardSelector = () => (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-text-primary">AQI Standard (PM2.5 Table)</span>
      <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-lg bg-surface-secondary border border-border-subtle gap-1 w-full sm:w-fit">
        <button
          type="button"
          onClick={() => setStd('cpcb')}
          className={`px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
            std === 'cpcb' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          India CPCB
        </button>
        <button
          type="button"
          onClick={() => setStd('us_epa')}
          className={`px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
            std === 'us_epa' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          US EPA (2024)
        </button>
      </div>
    </div>
  );

  const renderDurationControls = () => (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
        <Clock className="w-3.5 h-3.5 text-primary" />
        <span>Exposure Duration (hours)</span>
      </span>
      <div className="grid grid-cols-5 sm:flex sm:flex-wrap gap-2">
        {DURATION_PRESETS.map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => handlePresetHours(h)}
            className={`px-2 sm:px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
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
        placeholder="Custom hours (e.g. 8 or 24)"
        className="w-full px-4 py-2.5 rounded-xl bg-surface-secondary border border-border-subtle text-text-primary text-base sm:text-sm tabular-nums focus:border-primary focus:outline-none mt-1"
      />
    </div>
  );

  const aqiToCigCat = getCategoryByKey(aqiToCigResult?.category_key, aqiToCigResult?.category);
  const cigToAqiCat = getCategoryByKey(cigToAqiResult?.category_key, cigToAqiResult?.category);
  const gaugeStd: AqiStandard = std === 'cpcb' ? 'India CPCB' : 'US EPA';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-text-primary">
            Cigarette-Equivalent Calculator &amp; AQI Converter
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Convert manually between PM2.5, AQI, and Berkeley Earth cigarette-equivalents (~22 µg/m³ over 24h ≈ 1 cigarette/day), or inspect live cumulative hourly exposure.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-surface-secondary border border-border-subtle gap-1 w-full sm:w-fit">
          {MODE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`px-2.5 sm:px-3.5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-lg text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap truncate ${
                mode === tab.id ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Controls */}
        <article className="lg:col-span-6 bg-surface-card border border-border-subtle rounded-2xl p-4 sm:p-6 flex flex-col gap-5">
          {mode === 'duration' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-lg font-semibold text-text-primary">
                  PM2.5 to Cigarette-Equivalents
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

              {renderDurationControls()}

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
          )}

          {mode === 'aqi_to_cig' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-lg font-semibold text-text-primary">
                  Manual AQI → Cigarettes
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLoadActiveAqi}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated border border-border-subtle hover:border-primary text-xs font-semibold text-text-primary cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-primary" />
                    <span>Use {activeLocation.name} AQI</span>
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

              {renderStandardSelector()}

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-primary">
                  Enter AQI Value (0 – 500)
                </span>
                <input
                  type="number"
                  min="0"
                  max="500"
                  step="any"
                  value={aqiInput}
                  onChange={(e) => setAqiInput(e.target.value)}
                  placeholder="e.g. 193"
                  className="w-full px-4 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-text-primary font-headline text-lg tabular-nums focus:border-primary focus:outline-none"
                />
              </label>

              {renderDurationControls()}

              <button
                type="button"
                disabled={loading}
                onClick={() => runAqiToCigCalc(aqiInput, hoursInput, std)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:opacity-90 cursor-pointer disabled:opacity-60"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>{loading ? 'Converting...' : 'Convert AQI to Cigarettes'}</span>
              </button>
            </>
          )}

          {mode === 'cig_to_aqi' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-lg font-semibold text-text-primary">
                  Manual Cigarettes → AQI
                </h2>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary border border-border-subtle hover:border-primary text-xs font-semibold text-text-secondary cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              {renderStandardSelector()}

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-primary">
                  Number of Cigarette-Equivalents
                </span>
                <input
                  type="number"
                  min="0"
                  max="1000"
                  step="any"
                  value={cigInput}
                  onChange={(e) => setCigInput(e.target.value)}
                  placeholder="e.g. 4"
                  className="w-full px-4 py-3 rounded-xl bg-surface-secondary border border-border-subtle text-text-primary font-headline text-lg tabular-nums focus:border-primary focus:outline-none"
                />
              </label>

              {renderDurationControls()}

              <button
                type="button"
                disabled={loading}
                onClick={() => runCigToAqiCalc(cigInput, hoursInput, std)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:opacity-90 cursor-pointer disabled:opacity-60"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>{loading ? 'Converting...' : 'Convert Cigarettes to AQI'}</span>
              </button>
            </>
          )}

          {mode === 'cumulative' && (
            <>
              <div>
                <h2 className="font-headline text-lg font-semibold text-text-primary">
                  Cumulative Hourly Exposure
                </h2>
                <p className="text-xs text-text-secondary mt-1">
                  Uses actual hourly PM2.5 readings for{' '}
                  <strong className="text-text-primary">{formatLocationLabel(activeLocation)}</strong>.
                  Missing hours are excluded rather than treated as zero.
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

        {/* Results Panel */}
        <article className="lg:col-span-6 relative overflow-hidden bg-surface-card border border-primary/40 rounded-2xl p-6 flex flex-col gap-5">
          <img
            src={AIRPULSE_IMAGES.cigaretteBg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-30"
          />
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
            ) : mode === 'aqi_to_cig' && aqiToCigResult ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">
                    {aqiToCigResult.standard_label} · AQI {aqiToCigResult.input_aqi}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${aqiToCigCat.badgeClass}`}>
                    {aqiToCigCat.label}
                  </span>
                </div>

                <div>
                  <p className="font-headline text-6xl font-bold text-primary tabular-nums leading-none">
                    {aqiToCigResult.exposure_cigarettes.toFixed(2)}
                  </p>
                  <p className="text-sm text-text-primary font-medium mt-2">
                    Estimated cigarette-equivalents for {aqiToCigResult.exposure_hours} hour(s)
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3.5">
                    <span className="text-[11px] text-text-muted block">Inverted PM2.5 (est.)</span>
                    <span className="font-headline text-xl font-bold text-secondary tabular-nums">
                      {aqiToCigResult.estimated_pm25.toFixed(2)} µg/m³
                    </span>
                  </div>
                  <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3.5">
                    <span className="text-[11px] text-text-muted block">24-hour daily rate</span>
                    <span className="font-headline text-xl font-bold text-text-primary tabular-nums">
                      {aqiToCigResult.daily_cigarettes.toFixed(2)} / day
                    </span>
                  </div>
                </div>

                <div className="bg-surface-secondary/85 border border-border-subtle rounded-xl p-4 flex flex-col gap-1 text-xs font-mono text-text-secondary">
                  <span>Step 1: Invert AQI {aqiToCigResult.input_aqi} → {aqiToCigResult.estimated_pm25.toFixed(2)} µg/m³ PM2.5</span>
                  <span>Step 2: ({aqiToCigResult.estimated_pm25.toFixed(2)} × {aqiToCigResult.exposure_hours}) / (22 × 24) = {aqiToCigResult.exposure_cigarettes.toFixed(4)}</span>
                </div>

                <p className="text-xs text-warning leading-relaxed">{aqiToCigResult.assumption_note}</p>

                <p className="text-xs text-text-muted leading-relaxed border-t border-border-subtle pt-3">
                  {aqiToCigResult.disclaimer}
                </p>
              </>
            ) : mode === 'cig_to_aqi' && cigToAqiResult ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">
                    {cigToAqiResult.standard_label} · {cigToAqiResult.input_cigarettes} eq / {cigToAqiResult.exposure_hours}h
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${cigToAqiCat.badgeClass}`}>
                    {cigToAqiCat.label}
                  </span>
                </div>

                <AqiGauge
                  value={cigToAqiResult.estimated_aqi}
                  category={cigToAqiCat}
                  standard={gaugeStd}
                  sublabel={`Estimated ${std === 'cpcb' ? 'CPCB' : 'US EPA'} AQI`}
                />

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3.5">
                    <span className="text-[11px] text-text-muted block">Equivalent PM2.5</span>
                    <span className="font-headline text-xl font-bold text-secondary tabular-nums">
                      {cigToAqiResult.estimated_pm25.toFixed(2)} µg/m³
                    </span>
                  </div>
                  <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3.5">
                    <span className="text-[11px] text-text-muted block">24-hour daily rate</span>
                    <span className="font-headline text-xl font-bold text-text-primary tabular-nums">
                      {cigToAqiResult.daily_equivalent_cigarettes.toFixed(2)} / day
                    </span>
                  </div>
                </div>

                {cigToAqiResult.exceeds_upper_breakpoint && (
                  <p className="text-xs text-danger">
                    Equivalent PM2.5 exceeds the highest official breakpoint (AQI capped at 500).
                  </p>
                )}

                <div className="bg-surface-secondary/85 border border-border-subtle rounded-xl p-4 flex flex-col gap-1 text-xs font-mono text-text-secondary">
                  <span>Step 1: PM2.5 = ({cigToAqiResult.input_cigarettes} × 22 × 24) / {cigToAqiResult.exposure_hours} = {cigToAqiResult.estimated_pm25.toFixed(2)} µg/m³</span>
                  <span>Step 2: Map PM2.5 → {cigToAqiResult.estimated_aqi} ({cigToAqiResult.category})</span>
                </div>

                <p className="text-xs text-warning leading-relaxed">{cigToAqiResult.assumption_note}</p>

                <p className="text-xs text-text-muted leading-relaxed border-t border-border-subtle pt-3">
                  {cigToAqiResult.disclaimer}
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
                {loading ? 'Calculating...' : 'Enter valid inputs to calculate.'}
              </div>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
