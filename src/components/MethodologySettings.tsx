import { RotateCcw, Sun, Moon, BookOpen, SlidersHorizontal, Radio, Wind } from 'lucide-react';
import { AqiStandard, DataProvider, HealthCapabilities } from '../types/airpulse';

interface MethodologySettingsProps {
  focusSettings: boolean;
  standard: AqiStandard;
  onChangeStandard: (s: AqiStandard) => void;
  provider: DataProvider;
  onChangeProvider: (p: DataProvider) => void;
  capabilities: HealthCapabilities;
  isDark: boolean;
  onToggleTheme: () => void;
  ambientBg: boolean;
  onToggleAmbientBg: () => void;
  onResetDefaults: () => void;
}

export function MethodologySettings({
  focusSettings,
  standard,
  onChangeStandard,
  provider,
  onChangeProvider,
  capabilities,
  isDark,
  onToggleTheme,
  ambientBg,
  onToggleAmbientBg,
  onResetDefaults,
}: MethodologySettingsProps) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-3xl font-bold text-text-primary">
          {focusSettings ? 'Settings & Methodology' : 'Methodology & Settings'}
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Scientific formulas, data provider transparency, and local display preferences.
        </p>
      </div>

      {/* Preferences Section */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-primary" />
          <h2 className="font-headline text-xl font-semibold text-text-primary">Preferences</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-text-secondary">Default AQI Standard</span>
            <div className="flex flex-wrap gap-2">
              {(['India CPCB', 'US EPA', 'European AQI'] as AqiStandard[]).map((std) => (
                <button
                  key={std}
                  type="button"
                  onClick={() => onChangeStandard(std)}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    standard === std
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-secondary text-text-secondary border-border-subtle hover:border-primary'
                  }`}
                >
                  {std}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-text-secondary">Appearance</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-surface-secondary border border-border-subtle hover:border-primary text-xs font-semibold text-text-primary w-fit cursor-pointer transition-colors"
              >
                {isDark ? <Sun className="w-4 h-4 text-primary" /> : <Moon className="w-4 h-4 text-primary" />}
                <span>Switch to {isDark ? 'Light' : 'Dark'} Mode</span>
              </button>
              <button
                type="button"
                onClick={onToggleAmbientBg}
                aria-pressed={ambientBg}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold w-fit cursor-pointer transition-colors ${
                  ambientBg
                    ? 'bg-primary/15 text-primary border-primary/40 hover:border-primary'
                    : 'bg-surface-secondary text-text-secondary border-border-subtle hover:border-primary'
                }`}
              >
                <Wind className="w-4 h-4" />
                <span>Interactive Background: {ambientBg ? 'On' : 'Off'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Optional Ground-Station Provider Toggle */}
        <div className="border-t border-border-subtle pt-4 flex flex-col gap-2">
          <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-secondary" />
            <span>Air-Quality Data Provider</span>
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onChangeProvider('open-meteo')}
              className={`px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                provider === 'open-meteo'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-secondary text-text-secondary border-border-subtle hover:border-primary'
              }`}
            >
              Open-Meteo (Copernicus CAMS) · Default
            </button>
            <button
              type="button"
              disabled={!capabilities.waqi}
              onClick={() => onChangeProvider('waqi')}
              className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                !capabilities.waqi
                  ? 'bg-surface-secondary/50 text-text-muted border-border-subtle cursor-not-allowed'
                  : provider === 'waqi'
                    ? 'bg-primary text-on-primary border-primary cursor-pointer'
                    : 'bg-surface-secondary text-text-secondary border-border-subtle hover:border-primary cursor-pointer'
              }`}
            >
              WAQI Ground Stations {!capabilities.waqi ? '(Not configured)' : ''}
            </button>
          </div>
          {!capabilities.waqi && (
            <p className="text-[11px] text-text-muted">
              Optional ground-station feed is disabled because no server-side WAQI token is configured. AirPulse operates fully with Open-Meteo (no API key required).
            </p>
          )}
        </div>

        <div className="border-t border-border-subtle pt-4 flex items-center justify-between flex-wrap gap-3">
          <p className="text-xs text-text-muted">
            Preferences and saved coordinate lists are stored only in your browser’s local storage. No account or database is used.
          </p>
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-secondary border border-border-subtle hover:border-primary text-xs font-semibold text-text-secondary cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>
        </div>
      </section>

      {/* Scientific Methodology */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            <h2 className="font-headline text-lg font-semibold text-text-primary">
              Cigarette-Equivalent Approximation (Berkeley Earth)
            </h2>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            AirPulse implements the deterministic Berkeley Earth educational rule of thumb:
            22 µg/m³ of PM2.5 over 24 hours corresponds roughly to 1 cigarette per day.
          </p>
          <div className="bg-surface-secondary border border-border-subtle rounded-xl p-4 font-mono text-xs text-text-primary flex flex-col gap-1.5">
            <span>Daily: C = PM2.5 / 22</span>
            <span>Duration: C_T = (PM2.5 × T) / (22 × 24)</span>
            <span>Cumulative: SUM(PM2.5_hourly × hours) / (22 × 24)</span>
          </div>
          <p className="text-xs text-text-muted leading-relaxed">
            Missing hourly PM2.5 readings are excluded rather than treated as zero. Equivalence is
            never calculated from AQI. This is an approximate educational comparison — not a
            medical equivalence to smoking tobacco.
          </p>
        </article>

        <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-secondary" />
            <h2 className="font-headline text-lg font-semibold text-text-primary">
              India CPCB NAQI &amp; US EPA (2024) Calculation
            </h2>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed">
            Sub-indices are computed server-side using official pollutant breakpoint tables and
            piecewise linear interpolation:
          </p>
          <div className="bg-surface-secondary border border-border-subtle rounded-xl p-4 font-mono text-xs text-text-primary flex flex-col gap-1.5">
            <span>Ip = ((I_HI - I_LO) / (B_HI - B_LO)) × (Cp - B_LO) + I_LO</span>
            <span>AQI = max(I_PM2.5, I_PM10, I_NO2, I_SO2, I_CO, I_O3, ...)</span>
          </div>
          <ul className="text-xs text-text-secondary flex flex-col gap-1.5 list-disc pl-4">
            <li>India CPCB covers 8 pollutants (PM2.5, PM10, NO2, SO2, CO in mg/m³, O3, NH3, Pb).</li>
            <li>Official CPCB AQI requires at least 3 valid pollutant sub-indices including PM2.5 or PM10.</li>
            <li>US EPA uses the updated 2024 PM2.5 breakpoints (Good: 0.0–9.0 µg/m³) with standard truncation.</li>
            <li>When required data is missing, AirPulse reports AQI as unavailable rather than inventing values.</li>
          </ul>
        </article>
      </section>

      {/* Attribution & Distinction */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-2 text-xs text-text-secondary leading-relaxed">
        <h2 className="font-headline text-base font-semibold text-text-primary">
          Data Attribution &amp; Source Distinction
        </h2>
        <p>
          Air quality data provided by{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            Open-Meteo
          </a>
          , using{' '}
          <a href="https://atmosphere.copernicus.eu/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            Copernicus Atmosphere Monitoring Service (CAMS)
          </a>{' '}
          data. Open-Meteo values are atmospheric model estimates and are never labeled as official
          CPCB or EPA ground-station regulatory readings. Provider-reported US AQI, European AQI,
          calculated standard AQI, forecasts, and optional ground-station observations are always
          displayed separately.
        </p>
      </section>
    </div>
  );
}
