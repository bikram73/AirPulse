import { useState } from 'react';
import { Info, RotateCcw, MapPin } from 'lucide-react';
import { AqiStandard, CityAirData, PollutantReadings } from '../types/airpulse';
import { calculateAqi, POLLUTANT_LABELS } from '../lib/aqi';

interface AqiCalculatorProps {
  activeCity: CityAirData;
  defaultStandard: AqiStandard;
}

const INPUT_FIELDS: Array<{ key: keyof PollutantReadings; label: string; step: string }> = [
  { key: 'pm25', label: 'PM2.5 (µg/m³)', step: '0.1' },
  { key: 'pm10', label: 'PM10 (µg/m³)', step: '0.1' },
  { key: 'no2', label: 'NO2 (µg/m³)', step: '0.1' },
  { key: 'so2', label: 'SO2 (µg/m³)', step: '0.1' },
  { key: 'co', label: 'CO (µg/m³)', step: '1' },
  { key: 'o3', label: 'O3 (µg/m³)', step: '0.1' },
];

export function AqiCalculator({ activeCity, defaultStandard }: AqiCalculatorProps) {
  const [std, setStd] = useState<'US EPA' | 'India CPCB'>(
    defaultStandard === 'India CPCB' ? 'India CPCB' : 'US EPA',
  );
  const [values, setValues] = useState<PollutantReadings>({
    pm25: activeCity.pollutants.pm25,
    pm10: activeCity.pollutants.pm10,
    no2: activeCity.pollutants.no2,
    so2: activeCity.pollutants.so2,
    co: activeCity.pollutants.co,
    o3: activeCity.pollutants.o3,
  });

  const result = calculateAqi(values, std);
  const markerPct = Math.min(99, Math.max(1, (result.aqi / 500) * 100));

  const updateField = (key: keyof PollutantReadings, raw: string) => {
    const parsed = parseFloat(raw);
    setValues((prev) => ({
      ...prev,
      [key]: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
    }));
  };

  const loadActiveCity = () => {
    setValues({ ...activeCity.pollutants });
  };

  const resetZero = () => {
    setValues({ pm25: 0, pm10: 0, no2: 0, so2: 0, co: 0, o3: 0 });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-text-primary">AQI Calculator</h1>
          <p className="text-sm text-text-secondary mt-1">
            Understand air-quality levels using recognized AQI standards.
          </p>
        </div>

        {/* Standard Segmented Control */}
        <div
          role="tablist"
          aria-label="AQI Standard"
          className="inline-flex items-center p-1 rounded-lg bg-surface-secondary border border-border-subtle gap-1 self-start"
        >
          {(['US EPA', 'India CPCB'] as const).map((option) => (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={std === option}
              onClick={() => setStd(option)}
              className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                std === option
                  ? 'bg-primary text-on-primary'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 6 Pollutant Inputs */}
        <div className="lg:col-span-6 bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-xl font-semibold text-text-primary">
              Pollutant Concentrations
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadActiveCity}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary border border-border-subtle hover:border-primary text-xs font-medium text-text-secondary hover:text-primary transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" /> Load {activeCity.name}
              </button>
              <button
                type="button"
                onClick={resetZero}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-secondary border border-border-subtle hover:border-primary text-xs font-medium text-text-muted hover:text-text-primary transition-colors cursor-pointer"
                aria-label="Reset pollutant values"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {INPUT_FIELDS.map((field) => (
              <label key={field.key} className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-secondary">{field.label}</span>
                <input
                  type="number"
                  min="0"
                  step={field.step}
                  value={values[field.key]}
                  onChange={(e) => updateField(field.key, e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-surface-secondary text-text-primary border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none font-headline text-base tabular-nums"
                />
              </label>
            ))}
          </div>

          <div className="bg-surface-secondary border border-border-subtle rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-text-secondary">
            <Info className="w-4 h-4 text-info shrink-0 mt-0.5" />
            <span>
              Valid official AQI requires non-negative concentrations and at least PM2.5 or PM10
              plus two gaseous pollutants for India CPCB reporting.
            </span>
          </div>
        </div>

        {/* Right: Result Card */}
        <div className="lg:col-span-6 bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-primary block">{std} Standard</span>
              <h2 className="font-headline text-xl font-semibold text-text-primary">
                Calculated AQI
              </h2>
            </div>
            <span className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${result.category.badgeClass}`}>
              {result.category.label}
            </span>
          </div>

          <div className="bg-surface-secondary border border-border-subtle rounded-xl p-6 flex items-center justify-between gap-4">
            <div>
              <p className="font-headline text-[54px] font-bold text-text-primary tabular-nums leading-none">
                {result.aqi}
              </p>
              <span className="text-xs text-text-secondary mt-2 block">
                Dominant Pollutant:{' '}
                <strong className={`font-headline font-semibold ${result.category.textClass}`}>
                  {result.dominantLabel}
                </strong>
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-text-muted block">Scale</span>
              <span className="font-headline text-lg font-semibold text-text-primary tabular-nums">
                0 – 500
              </span>
            </div>
          </div>

          {/* Visual AQI Scale with Live Marker */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-text-secondary">Visual AQI Scale</span>
            <div className="relative pt-3">
              <div
                className="absolute top-0 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[7px] border-l-transparent border-r-transparent border-t-text-primary"
                style={{ left: `${markerPct}%`, transition: 'left 300ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
              <div className="grid grid-cols-6 h-3 rounded-full overflow-hidden">
                <div className="bg-aqi-good" title="Good (0–50)" />
                <div className="bg-aqi-satisfactory" title="Satisfactory (51–100)" />
                <div className="bg-aqi-moderate" title="Moderate (101–150)" />
                <div className="bg-aqi-poor" title="Poor (151–200)" />
                <div className="bg-aqi-very-poor" title="Very Poor (201–300)" />
                <div className="bg-aqi-severe" title="Severe (301–500)" />
              </div>
            </div>
            <div className="flex justify-between text-[11px] text-text-muted tabular-nums">
              <span>0</span>
              <span>50</span>
              <span>100</span>
              <span>200</span>
              <span>300</span>
              <span>500</span>
            </div>
          </div>

          {/* All 6 Sub-Indices */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-text-secondary">Pollutant Sub-Indices</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              {(Object.keys(POLLUTANT_LABELS) as Array<keyof PollutantReadings>).map((key) => {
                const sub = result.subIndices[key];
                const isDom = key === result.dominantPollutant && result.aqi > 0;
                return (
                  <div
                    key={key}
                    className={`rounded-lg p-2.5 flex items-center justify-between border ${
                      isDom
                        ? 'bg-primary/10 border-primary/40'
                        : 'bg-surface-secondary border-border-subtle'
                    }`}
                  >
                    <span className={isDom ? 'text-primary font-semibold' : 'text-text-secondary'}>
                      {POLLUTANT_LABELS[key]}
                    </span>
                    <strong className="font-headline text-sm text-text-primary tabular-nums">
                      {sub}
                    </strong>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Linear Interpolation Formula */}
          <div className="bg-surface-secondary border border-border-subtle rounded-xl p-4 text-xs text-text-secondary">
            <span className="font-semibold text-text-primary block mb-1">
              Linear Interpolation Formula
            </span>
            <code className="font-mono text-primary">
              I = ((I_hi - I_lo) / (C_hi - C_lo)) × (C - C_lo) + I_lo
            </code>
          </div>
        </div>
      </section>
    </div>
  );
}
