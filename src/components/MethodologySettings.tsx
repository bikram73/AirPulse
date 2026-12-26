import { useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { AqiStandard } from '../types/airpulse';
import { AIRPULSE_IMAGES } from '../lib/assets';

interface MethodologySettingsProps {
  focusSettings?: boolean;
  standard: AqiStandard;
  onChangeStandard: (std: AqiStandard) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onResetDefaults: () => void;
}

const POLLUTANT_DEFS = [
  {
    name: 'PM2.5 (Fine Particulate Matter)',
    desc: 'Particles ≤ 2.5 µm capable of penetrating deep into alveoli and entering the bloodstream.',
  },
  {
    name: 'PM10 (Coarse Particulate Matter)',
    desc: 'Dust, pollen, and road particles ≤ 10 µm that irritate upper airways.',
  },
  {
    name: 'CO (Carbon Monoxide)',
    desc: 'Colorless gas from incomplete combustion that reduces oxygen transport in blood.',
  },
  {
    name: 'NO2 (Nitrogen Dioxide)',
    desc: 'Traffic and power-generation emission that inflames airways and worsens asthma.',
  },
  {
    name: 'SO2 (Sulfur Dioxide)',
    desc: 'Industrial fossil-fuel gas contributing to respiratory irritation and acid aerosols.',
  },
  {
    name: 'O3 (Ground-Level Ozone)',
    desc: 'Photochemical oxidant formed by sunlight reacting with NOx and VOCs.',
  },
];

export function MethodologySettings({
  focusSettings,
  standard,
  onChangeStandard,
  isDark,
  onToggleTheme,
  onResetDefaults,
}: MethodologySettingsProps) {
  useEffect(() => {
    if (focusSettings) {
      document.getElementById('settings-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusSettings]);

  return (
    <div className="max-w-5xl w-full mx-auto flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-3xl font-bold text-text-primary">
          Understanding Air Quality
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Methodology, pollutant definitions, AQI standards, and scientific disclaimers.
        </p>
      </div>

      {/* Section A: What is AQI? */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-2">
        <h2 className="font-headline text-xl font-semibold text-text-primary">A. What is AQI?</h2>
        <p className="text-sm text-text-secondary leading-relaxed max-w-3xl">
          The Air Quality Index (AQI) translates complex atmospheric pollutant concentrations into
          a single standardized number (0–500 in US EPA and India CPCB; 0–100+ in European AQI) so
          the public can quickly assess short-term health risk.
        </p>
      </section>

      {/* Section B: Understanding Pollutants */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
        <h2 className="font-headline text-xl font-semibold text-text-primary">
          B. Understanding Pollutants
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs sm:text-sm">
          {POLLUTANT_DEFS.map((p) => (
            <div key={p.name} className="bg-surface-secondary border border-border-subtle rounded-xl p-4">
              <strong className="font-headline text-text-primary block mb-1">{p.name}</strong>
              <span className="text-text-secondary leading-relaxed">{p.desc}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Section C: Cigarette Equivalence */}
      <section className="relative overflow-hidden bg-surface-card border border-primary/40 rounded-2xl p-6 flex flex-col gap-3">
        <img
          src={AIRPULSE_IMAGES.cigaretteBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 scrim-card-t" />
        <div className="relative z-10 flex flex-col gap-2">
          <h2 className="font-headline text-xl font-semibold text-text-primary">
            C. Cigarette Equivalence (Berkeley Earth Approximation)
          </h2>
          <p className="text-sm text-text-secondary leading-relaxed max-w-3xl">
            AirPulse uses the widely cited Berkeley Earth approximation:{' '}
            <code className="font-mono text-primary">PM2.5 / 22</code> cigarette-equivalents per 24
            hours. For partial-day exposure, AirPulse scales linearly by duration:{' '}
            <code className="font-mono text-secondary">(PM2.5 × hours) / (22 × 24)</code>.
          </p>
          <p className="text-xs text-text-muted">
            This is an educational particulate exposure comparison, not literal cigarette consumption
            or equivalent clinical risk.
          </p>
        </div>
      </section>

      {/* Section D: AQI Standards Compared */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
        <h2 className="font-headline text-xl font-semibold text-text-primary">
          D. AQI Standards Compared
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs sm:text-sm">
          <div className="bg-surface-secondary border border-border-subtle rounded-xl p-4">
            <strong className="font-headline text-primary block mb-1">India CPCB AQI</strong>
            <span className="text-text-secondary leading-relaxed">
              0–500 scale across 6 categories (Good to Severe) using 24-hour PM2.5/PM10 breakpoints.
            </span>
          </div>
          <div className="bg-surface-secondary border border-border-subtle rounded-xl p-4">
            <strong className="font-headline text-secondary block mb-1">US EPA AQI</strong>
            <span className="text-text-secondary leading-relaxed">
              0–500 scale with NowCast weighting and stricter PM2.5 thresholds in moderate bands.
            </span>
          </div>
          <div className="bg-surface-secondary border border-border-subtle rounded-xl p-4">
            <strong className="font-headline text-text-primary block mb-1">European AQI (EAQI)</strong>
            <span className="text-text-secondary leading-relaxed">
              0–100+ index derived from hourly Copernicus CAMS concentrations.
            </span>
          </div>
        </div>
      </section>

      {/* Section E & F: Data Providers & Scientific Disclaimer */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-2">
          <h2 className="font-headline text-lg font-semibold text-text-primary">
            E. Data Providers & Limitations
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
            Powered by{' '}
            <a
              href="https://open-meteo.com/en/docs/air-quality-api"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline font-medium"
            >
              Open-Meteo Air Quality API
            </a>{' '}
            using Copernicus Atmosphere Monitoring Service (CAMS) global/European models (~11km
            resolution). Model data smooths hyper-local street-canyon spikes compared to physical
            reference monitors.
          </p>
        </article>

        <article className="bg-surface-card border border-warning/40 rounded-2xl p-6 flex flex-col gap-2">
          <h2 className="font-headline text-lg font-semibold text-warning">
            F. Scientific Disclaimer
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
            AirPulse is an educational environmental analytics tool. Do not use its estimates for
            medical diagnosis or emergency decision-making; always consult local public health
            authorities during severe pollution events.
          </p>
        </article>
      </section>

      {/* Application Settings */}
      <section
        id="settings-panel"
        className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-xl font-semibold text-text-primary">
            Application Settings
          </h2>
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary border border-border-subtle hover:border-primary text-xs font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Saved Preferences
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-text-secondary">Default AQI Standard</span>
            <select
              value={standard}
              onChange={(e) => onChangeStandard(e.target.value as AqiStandard)}
              className="px-3.5 py-2.5 rounded-lg bg-surface-secondary text-text-primary border border-border-subtle focus:border-primary focus:outline-none cursor-pointer"
            >
              <option value="US EPA">US EPA AQI (0–500)</option>
              <option value="India CPCB">India CPCB AQI (0–500)</option>
              <option value="European AQI">European AQI (EAQI)</option>
            </select>
          </label>

          <div className="flex flex-col gap-1.5 justify-end">
            <span className="text-xs font-semibold text-text-secondary">Color Theme</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-full px-4 py-2.5 rounded-lg bg-surface-elevated text-text-primary border border-border-subtle hover:border-primary text-xs font-semibold transition-colors cursor-pointer"
            >
              Switch to {isDark ? 'Light' : 'Dark'} Mode
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
