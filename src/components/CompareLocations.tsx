import { Plus, X, BadgeCheck } from 'lucide-react';
import { AqiStandard, CityAirData } from '../types/airpulse';
import { AIRPULSE_IMAGES } from '../lib/assets';
import { calculateCigarettes, getAqiCategory, getDisplayAqi } from '../lib/aqi';

interface CompareLocationsProps {
  cities: CityAirData[];
  compareIds: string[];
  standard: AqiStandard;
  onAddCity: (cityId: string) => void;
  onRemoveCity: (cityId: string) => void;
}

export function CompareLocations({
  cities,
  compareIds,
  standard,
  onAddCity,
  onRemoveCity,
}: CompareLocationsProps) {
  const selectedCities = compareIds
    .map((id) => cities.find((c) => c.id === id))
    .filter((c): c is CityAirData => Boolean(c));

  const availableCities = cities.filter((c) => !compareIds.includes(c.id));

  const getMetricValue = (c: CityAirData, key: 'aqi' | 'pm25' | 'pm10' | 'no2' | 'cigs') => {
    if (key === 'aqi') return getDisplayAqi(c, standard);
    if (key === 'pm25') return c.pollutants.pm25;
    if (key === 'pm10') return c.pollutants.pm10;
    if (key === 'no2') return c.pollutants.no2;
    return Number(calculateCigarettes(c.pollutants.pm25, 24).toFixed(1));
  };

  const maxAqi = Math.max(50, ...selectedCities.map((c) => getDisplayAqi(c, standard)));
  const maxPm25 = Math.max(10, ...selectedCities.map((c) => c.pollutants.pm25));
  const maxPm10 = Math.max(20, ...selectedCities.map((c) => c.pollutants.pm10));
  const maxCigs = Math.max(1, ...selectedCities.map((c) => calculateCigarettes(c.pollutants.pm25, 24)));

  const sortedByAqi = [...selectedCities].sort(
    (a, b) => getDisplayAqi(b, standard) - getDisplayAqi(a, standard),
  );

  const minMaxFor = (key: 'aqi' | 'pm25' | 'pm10' | 'no2' | 'cigs') => {
    const vals = selectedCities.map((c) => getMetricValue(c, key));
    return {
      min: Math.min(...vals),
      max: Math.max(...vals),
    };
  };

  const bounds = {
    aqi: minMaxFor('aqi'),
    pm25: minMaxFor('pm25'),
    pm10: minMaxFor('pm10'),
    no2: minMaxFor('no2'),
    cigs: minMaxFor('cigs'),
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-text-primary">Compare Air Quality</h1>
          <p className="text-sm text-text-secondary mt-1">
            Compare pollution levels between multiple locations (2–5 cities).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {selectedCities.length < 5 && availableCities.length > 0 && (
            <div className="relative inline-flex items-center">
              <Plus className="w-4 h-4 text-primary absolute left-3 pointer-events-none" />
              <select
                aria-label="Add city to comparison"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    onAddCity(e.target.value);
                    e.target.value = '';
                  }
                }}
                className="pl-9 pr-8 py-2 rounded-lg bg-surface-card border border-border-subtle text-xs font-semibold text-text-primary focus:border-primary focus:outline-none cursor-pointer"
              >
                <option value="" disabled>
                  Add City ({selectedCities.length}/5)
                </option>
                {availableCities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}, {c.country}
                  </option>
                ))}
              </select>
            </div>
          )}
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary">
            <BadgeCheck className="w-4 h-4" />
            Normalized to {standard}
          </span>
        </div>
      </div>

      {/* City Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {selectedCities.map((c) => {
          const val = getDisplayAqi(c, standard);
          const cat = getAqiCategory(val, standard);
          const cigs = calculateCigarettes(c.pollutants.pm25, 24);
          return (
            <article
              key={c.id}
              className={`bg-surface-card border ${cat.borderClass} rounded-xl p-4 flex flex-col gap-3`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-headline text-lg font-semibold text-text-primary truncate">
                    {c.name}
                  </h2>
                  <span className="text-xs text-text-muted">{c.country}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${cat.badgeClass}`}
                  >
                    {val}
                  </span>
                  {selectedCities.length > 2 && (
                    <button
                      type="button"
                      onClick={() => onRemoveCity(c.id)}
                      aria-label={`Remove ${c.name}`}
                      className="w-6 h-6 inline-flex items-center justify-center rounded-md text-text-muted hover:text-aqi-severe hover:bg-surface-elevated transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-text-muted block">PM2.5</span>
                  <strong className="font-headline text-sm text-text-primary tabular-nums">
                    {c.pollutants.pm25.toFixed(1)} µg/m³
                  </strong>
                </div>
                <div>
                  <span className="text-text-muted block">PM10</span>
                  <strong className="font-headline text-sm text-text-primary tabular-nums">
                    {c.pollutants.pm10.toFixed(1)} µg/m³
                  </strong>
                </div>
              </div>
              <div className="pt-2.5 border-t border-border-subtle flex justify-between text-xs">
                <span className="text-text-secondary">Cigarettes/day</span>
                <strong className={`font-headline text-sm tabular-nums ${cat.textClass}`}>
                  {cigs.toFixed(1)}
                </strong>
              </div>
            </article>
          );
        })}
      </section>

      {/* 4 Comparison Bar Charts */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
          <h3 className="font-headline text-lg font-semibold text-text-primary">
            1. {standard} Comparison
          </h3>
          <div className="flex flex-col gap-3 text-xs">
            {sortedByAqi.map((c) => {
              const val = getDisplayAqi(c, standard);
              const cat = getAqiCategory(val, standard);
              const pct = Math.max(4, Math.round((val / maxAqi) * 100));
              return (
                <div key={c.id} className="flex items-center gap-3">
                  <span className="w-24 text-text-secondary truncate">{c.name}</span>
                  <div className="flex-1 h-3 bg-surface-secondary rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${cat.bgClass}`}
                      style={{ width: `${pct}%`, transition: 'width 400ms ease' }}
                    />
                  </div>
                  <span className="w-10 text-right font-headline font-semibold text-text-primary tabular-nums">
                    {val}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
          <h3 className="font-headline text-lg font-semibold text-text-primary">
            2. PM2.5 Comparison (µg/m³)
          </h3>
          <div className="flex flex-col gap-3 text-xs">
            {sortedByAqi.map((c) => {
              const val = c.pollutants.pm25;
              const cat = getAqiCategory(getDisplayAqi(c, standard), standard);
              const pct = Math.max(4, Math.round((val / maxPm25) * 100));
              return (
                <div key={c.id} className="flex items-center gap-3">
                  <span className="w-24 text-text-secondary truncate">{c.name}</span>
                  <div className="flex-1 h-3 bg-surface-secondary rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${cat.bgClass}`}
                      style={{ width: `${pct}%`, transition: 'width 400ms ease' }}
                    />
                  </div>
                  <span className="w-12 text-right font-headline font-semibold text-text-primary tabular-nums">
                    {val.toFixed(1)}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        <article className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
          <h3 className="font-headline text-lg font-semibold text-text-primary">
            3. PM10 Comparison (µg/m³)
          </h3>
          <div className="flex flex-col gap-3 text-xs">
            {sortedByAqi.map((c) => {
              const val = c.pollutants.pm10;
              const cat = getAqiCategory(getDisplayAqi(c, standard), standard);
              const pct = Math.max(4, Math.round((val / maxPm10) * 100));
              return (
                <div key={c.id} className="flex items-center gap-3">
                  <span className="w-24 text-text-secondary truncate">{c.name}</span>
                  <div className="flex-1 h-3 bg-surface-secondary rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${cat.bgClass}`}
                      style={{ width: `${pct}%`, transition: 'width 400ms ease' }}
                    />
                  </div>
                  <span className="w-12 text-right font-headline font-semibold text-text-primary tabular-nums">
                    {val.toFixed(1)}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        <article className="relative overflow-hidden bg-surface-card border border-primary/40 rounded-2xl p-6 flex flex-col gap-4">
          <img
            src={AIRPULSE_IMAGES.cigaretteBg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-15"
          />
          <div className="relative z-10 flex flex-col gap-4">
            <h3 className="font-headline text-lg font-semibold text-text-primary">
              4. Cigarette-Equivalence Comparison (/day)
            </h3>
            <div className="flex flex-col gap-3 text-xs">
              {sortedByAqi.map((c) => {
                const cigs = calculateCigarettes(c.pollutants.pm25, 24);
                const cat = getAqiCategory(getDisplayAqi(c, standard), standard);
                const pct = Math.max(4, Math.round((cigs / maxCigs) * 100));
                return (
                  <div key={c.id} className="flex items-center gap-3">
                    <span className="w-24 text-text-secondary truncate">{c.name}</span>
                    <div className="flex-1 h-3 bg-surface-secondary rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${cat.bgClass}`}
                        style={{ width: `${pct}%`, transition: 'width 400ms ease' }}
                      />
                    </div>
                    <span className="w-10 text-right font-headline font-semibold text-text-primary tabular-nums">
                      {cigs.toFixed(1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </article>
      </section>

      {/* Detailed Pollutant Matrix */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border-subtle flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-xl font-semibold text-text-primary">
            Detailed Pollutant Matrix
          </h2>
          <span className="text-xs text-text-muted">Green = Lowest · Red/Orange = Highest</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-surface-secondary text-text-secondary border-b border-border-subtle">
              <tr>
                <th className="px-6 py-3 font-semibold text-xs">City</th>
                <th className="px-4 py-3 font-semibold text-xs text-right">{standard}</th>
                <th className="px-4 py-3 font-semibold text-xs text-right">PM2.5 (µg/m³)</th>
                <th className="px-4 py-3 font-semibold text-xs text-right">PM10 (µg/m³)</th>
                <th className="px-4 py-3 font-semibold text-xs text-right">NO2 (µg/m³)</th>
                <th className="px-6 py-3 font-semibold text-xs text-right">Cigarettes/day</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle tabular-nums">
              {selectedCities.map((c) => {
                const aqi = getMetricValue(c, 'aqi');
                const pm25 = getMetricValue(c, 'pm25');
                const pm10 = getMetricValue(c, 'pm10');
                const no2 = getMetricValue(c, 'no2');
                const cigs = getMetricValue(c, 'cigs');

                const colorCell = (val: number, b: { min: number; max: number }) => {
                  if (b.min === b.max) return 'text-text-primary';
                  if (val === b.min) return 'text-aqi-good font-semibold';
                  if (val === b.max) return 'text-aqi-very-poor font-semibold';
                  return 'text-text-primary';
                };

                return (
                  <tr key={c.id} className="hover:bg-surface-elevated/40 transition-colors">
                    <td className="px-6 py-3.5 font-medium text-text-primary whitespace-nowrap">
                      {c.name}, {c.country}
                    </td>
                    <td className={`px-4 py-3.5 font-headline text-right whitespace-nowrap ${colorCell(aqi, bounds.aqi)}`}>
                      {aqi}
                      {bounds.aqi.min !== bounds.aqi.max && aqi === bounds.aqi.max && (
                        <span className="text-[11px] ml-1.5 font-body font-normal">(Highest)</span>
                      )}
                      {bounds.aqi.min !== bounds.aqi.max && aqi === bounds.aqi.min && (
                        <span className="text-[11px] ml-1.5 font-body font-normal">(Lowest)</span>
                      )}
                    </td>
                    <td className={`px-4 py-3.5 font-headline text-right ${colorCell(pm25, bounds.pm25)}`}>
                      {pm25.toFixed(1)}
                    </td>
                    <td className={`px-4 py-3.5 font-headline text-right ${colorCell(pm10, bounds.pm10)}`}>
                      {pm10.toFixed(1)}
                    </td>
                    <td className={`px-4 py-3.5 font-headline text-right ${colorCell(no2, bounds.no2)}`}>
                      {no2.toFixed(1)}
                    </td>
                    <td className={`px-6 py-3.5 font-headline text-right ${colorCell(cigs, bounds.cigs)}`}>
                      {cigs.toFixed(1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
