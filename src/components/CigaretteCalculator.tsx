import { useRef, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { CityAirData } from '../types/airpulse';
import { AIRPULSE_IMAGES } from '../lib/assets';
import { calculateCigarettes } from '../lib/aqi';

interface CigaretteCalculatorProps {
  cities: CityAirData[];
  activeCity: CityAirData;
}

const PRESET_HOURS = [1, 4, 8, 12, 24] as const;

export function CigaretteCalculator({ cities, activeCity }: CigaretteCalculatorProps) {
  const [selectedCityId, setSelectedCityId] = useState(activeCity.id);
  const [pm25, setPm25] = useState<number>(activeCity.pollutants.pm25);
  const [hours, setHours] = useState<number>(24);
  const [customActive, setCustomActive] = useState(false);
  const customInputRef = useRef<HTMLInputElement>(null);

  const dailyEq = calculateCigarettes(pm25, 24);
  const exposureEq = calculateCigarettes(pm25, hours);
  const barPct = Math.min(100, (exposureEq / 10) * 100);

  const handleCityChange = (id: string) => {
    setSelectedCityId(id);
    const found = cities.find((c) => c.id === id);
    if (found) {
      setPm25(found.pollutants.pm25);
    }
  };

  const handlePresetHours = (h: number) => {
    setCustomActive(false);
    setHours(h);
  };

  const handleCustomClick = () => {
    setCustomActive(true);
    customInputRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="text-xs font-semibold text-primary block mb-1">Signature Tool</span>
        <h1 className="font-headline text-3xl font-bold text-text-primary">
          Cigarette Equivalence Calculator
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Understand particulate exposure through an educational comparison.
        </p>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Input Panel */}
        <div className="lg:col-span-5 bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-6">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-text-secondary">
              1. Search Location (Auto-fill PM2.5)
            </span>
            <select
              value={selectedCityId}
              onChange={(e) => handleCityChange(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg bg-surface-secondary text-text-primary border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none text-sm cursor-pointer"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}, {c.country} ({c.pollutants.pm25.toFixed(1)} µg/m³)
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-text-secondary">
              2. PM2.5 Concentration (µg/m³)
            </span>
            <input
              type="number"
              min="0"
              step="0.1"
              value={pm25}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setPm25(Number.isFinite(v) && v >= 0 ? v : 0);
              }}
              className="px-4 py-3 rounded-lg bg-surface-secondary text-text-primary border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none font-headline text-2xl font-semibold tabular-nums"
            />
          </label>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-text-secondary">3. Exposure Duration</span>
            <div className="grid grid-cols-3 gap-2">
              {PRESET_HOURS.map((h) => {
                const active = !customActive && hours === h;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => handlePresetHours(h)}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-secondary text-text-secondary border-border-subtle hover:border-primary hover:text-text-primary'
                    }`}
                  >
                    {h} {h === 1 ? 'hour' : 'hours'}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleCustomClick}
                className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  customActive
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-secondary text-text-secondary border-border-subtle hover:border-primary hover:text-text-primary'
                }`}
              >
                Custom
              </button>
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-text-secondary">
              4. Custom Hours (0.5 – 24h)
            </span>
            <input
              ref={customInputRef}
              type="number"
              min="0.5"
              max="24"
              step="0.5"
              value={hours}
              onChange={(e) => {
                setCustomActive(true);
                const v = parseFloat(e.target.value);
                if (Number.isFinite(v)) {
                  setHours(Math.min(24, Math.max(0, v)));
                } else {
                  setHours(0);
                }
              }}
              className="px-3.5 py-2.5 rounded-lg bg-surface-secondary text-text-primary border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none font-headline text-base font-semibold tabular-nums"
            />
          </label>
        </div>

        {/* Right: Atmospheric Result Panel */}
        <div className="lg:col-span-7 relative overflow-hidden bg-surface-card border border-primary/40 rounded-2xl p-6 flex flex-col justify-between gap-6">
          <img
            src={AIRPULSE_IMAGES.cigaretteBg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 scrim-card-t" />

          <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-primary">Berkeley Earth Equivalence</span>
            <span className="text-text-secondary tabular-nums">{hours}h Exposure</span>
          </div>

          <div className="relative z-10 flex flex-col gap-2">
            <p className="font-headline text-[56px] font-bold text-primary tabular-nums leading-none">
              {exposureEq.toFixed(2)}
            </p>
            <p className="font-headline text-lg font-semibold text-text-primary">
              Estimated cigarette-equivalents for {hours}h exposure
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3.5">
              <span className="text-[11px] text-text-muted block">PM2.5 Level</span>
              <strong className="font-headline text-lg font-semibold text-text-primary tabular-nums">
                {pm25.toFixed(1)} µg/m³
              </strong>
            </div>
            <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3.5">
              <span className="text-[11px] text-text-muted block">Daily Equivalent (24h)</span>
              <strong className="font-headline text-lg font-semibold text-secondary tabular-nums">
                {dailyEq.toFixed(2)}
              </strong>
            </div>
            <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3.5">
              <span className="text-[11px] text-text-muted block">Selected Exposure</span>
              <strong className="font-headline text-lg font-semibold text-primary tabular-nums">
                {exposureEq.toFixed(2)}
              </strong>
            </div>
          </div>

          {/* Formulas & Scale Bar */}
          <div className="relative z-10 bg-surface-secondary/90 border border-border-subtle rounded-xl p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-text-secondary">
                Daily: <code className="font-mono text-primary">PM2.5 / 22</code>
              </span>
              <span className="text-text-secondary">
                Exposure: <code className="font-mono text-secondary">(PM2.5 × hours) / (22 × 24)</code>
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-surface-elevated overflow-hidden">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: `${barPct}%`, transition: 'width 320ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-text-muted tabular-nums">
              <span>0 cigs</span>
              <span>5 cigs (110 µg/m³)</span>
              <span>10+ cigs (220+ µg/m³)</span>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="relative z-10 bg-surface-base/90 border border-warning/40 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-text-secondary leading-relaxed">
            <FlaskConical className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <span>
              <strong className="text-text-primary">Scientific Disclaimer:</strong> Based on the
              Berkeley Earth rule of thumb (~22 µg/m³ of PM2.5 ≈ 1 cigarette/day). This is an
              educational particulate exposure comparison — it does not imply that ambient air
              pollution and smoking have identical chemical composition or health effects.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
