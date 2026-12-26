import { useEffect, useState } from 'react';
import { Search, MapPin, ArrowLeftRight, Check } from 'lucide-react';
import { AppRoute, AqiStandard, CityAirData, GeoSearchResult } from '../types/airpulse';
import { AIRPULSE_IMAGES } from '../lib/assets';
import { calculateCigarettes, getAqiCategory, getDisplayAqi } from '../lib/aqi';
import { searchLocations } from '../lib/openMeteo';

interface ExploreLocationsProps {
  cities: CityAirData[];
  activeCity: CityAirData;
  compareIds: string[];
  recentCityIds: string[];
  standard: AqiStandard;
  onSelectCity: (city: CityAirData) => void;
  onSelectGeoLocation: (geo: GeoSearchResult) => Promise<void>;
  onToggleCompare: (cityId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

// Convert lat/lon to equirectangular SVG coordinates (viewBox 0 0 1000 500)
function projectLonLat(lon: number, lat: number): { x: number; y: number } {
  const x = ((lon + 180) / 360) * 1000;
  const y = ((90 - lat) / 180) * 500;
  return { x, y };
}

// Simplified crisp continent silhouette polygons for dark/light atmospheric map
const WORLD_LAND_PATHS = [
  // North America
  'M 90 90 L 145 70 L 230 75 L 280 95 L 295 140 L 265 180 L 235 205 L 220 230 L 195 235 L 180 205 L 145 180 L 120 140 Z',
  // Greenland
  'M 310 45 L 365 40 L 380 75 L 340 100 L 315 80 Z',
  // South America
  'M 235 255 L 285 260 L 330 305 L 325 360 L 290 425 L 265 445 L 250 400 L 245 330 L 225 290 Z',
  // Europe
  'M 465 90 L 520 82 L 560 95 L 555 135 L 520 148 L 480 150 L 460 128 Z',
  // UK & Ireland
  'M 455 100 L 472 98 L 474 118 L 456 118 Z',
  // Africa
  'M 465 170 L 540 165 L 590 210 L 605 265 L 568 345 L 540 385 L 505 365 L 490 290 L 455 245 Z',
  // Asia
  'M 560 85 L 675 72 L 805 88 L 875 115 L 860 165 L 820 185 L 790 235 L 740 245 L 700 225 L 650 235 L 615 200 L 570 168 L 555 125 Z',
  // India Subcontinent bump
  'M 685 210 L 725 212 L 732 250 L 705 280 L 688 248 Z',
  // Japan
  'M 862 152 L 882 142 L 888 170 L 868 178 Z',
  // Southeast Asia / Indonesia
  'M 755 262 L 825 270 L 835 288 L 760 282 Z',
  // Australia
  'M 800 325 L 885 320 L 920 365 L 895 405 L 835 400 L 795 365 Z',
];

export function ExploreLocations({
  cities,
  activeCity,
  compareIds,
  recentCityIds,
  standard,
  onSelectCity,
  onSelectGeoLocation,
  onToggleCompare,
  onNavigate,
}: ExploreLocationsProps) {
  const [query, setQuery] = useState('');
  const [geoResults, setGeoResults] = useState<GeoSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setGeoResults([]);
      setSearching(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchLocations(trimmed);
        setGeoResults(res);
      } catch {
        setGeoResults([]);
      } finally {
        setSearching(false);
      }
    }, 320);
    return () => window.clearTimeout(timer);
  }, [query]);

  const activeAqi = getDisplayAqi(activeCity, standard);
  const activeCat = getAqiCategory(activeAqi, standard);
  const activeCigs = calculateCigarettes(activeCity.pollutants.pm25, 24);
  const isCompared = compareIds.includes(activeCity.id);

  const recentCities = recentCityIds
    .map((id) => cities.find((c) => c.id === id))
    .filter((c): c is CityAirData => Boolean(c));

  const filteredQuick = query.trim()
    ? cities.filter(
        (c) =>
          c.name.toLowerCase().includes(query.toLowerCase()) ||
          c.country.toLowerCase().includes(query.toLowerCase()),
      )
    : cities.slice(0, 4);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-3xl font-bold text-text-primary">Explore Air Quality</h1>
        <p className="text-sm text-text-secondary mt-1">
          Discover air quality across cities and countries.
        </p>
      </div>

      {/* Main Search + Quick Suggestions */}
      <section className="flex flex-col gap-3">
        <div className="relative flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-primary pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter a city, area or country..."
            className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-surface-card text-text-primary placeholder:text-text-muted border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none text-base"
          />
        </div>

        {/* Live Geocoding matches when searching */}
        {query.trim().length >= 2 && (
          <div className="bg-surface-card border border-border-subtle rounded-xl p-2 flex flex-col gap-1">
            <div className="px-2.5 py-1 text-xs font-medium text-text-muted">
              {searching ? 'Searching global stations...' : 'Matching Global Locations'}
            </div>
            {!searching && geoResults.length === 0 && filteredQuick.length === 0 && (
              <div className="px-3 py-2 text-xs text-text-muted">
                No matching locations found. Try another city name.
              </div>
            )}
            {geoResults.map((geo) => (
              <button
                key={geo.id}
                type="button"
                onClick={async () => {
                  setQuery('');
                  await onSelectGeoLocation(geo);
                }}
                className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-elevated text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin className="w-4 h-4 text-secondary shrink-0" />
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-text-primary block truncate">
                      {geo.name}
                    </span>
                    <span className="text-xs text-text-muted block truncate">
                      {[geo.admin1, geo.country].filter(Boolean).join(', ')}
                    </span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-primary shrink-0">Inspect live</span>
              </button>
            ))}
          </div>
        )}

        {/* Quick Select Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {filteredQuick.slice(0, 4).map((c) => {
            const val = getDisplayAqi(c, standard);
            const cat = getAqiCategory(val, standard);
            const selected = c.id === activeCity.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCity(c)}
                className={`flex items-center justify-between gap-2.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-surface-elevated border-primary/60'
                    : 'bg-surface-card border-border-subtle hover:border-primary/50'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin className={`w-4 h-4 shrink-0 ${cat.textClass}`} />
                  <div className="min-w-0">
                    <span className="text-sm font-semibold text-text-primary block truncate">
                      {c.name}
                    </span>
                    <span className="text-xs text-text-muted block truncate">{c.country}</span>
                  </div>
                </div>
                <span className={`font-headline text-sm font-bold tabular-nums shrink-0 ${cat.textClass}`}>
                  {val}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Global Map + Location Result Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 relative overflow-hidden bg-surface-secondary border border-border-subtle rounded-2xl min-h-[420px] flex flex-col justify-between p-4">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-text-secondary">
              Interactive Global AQI Map
            </span>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-aqi-good" /> Good
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-aqi-moderate" /> Moderate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-aqi-poor" /> Poor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-aqi-very-poor" /> Very Poor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-aqi-severe" /> Severe
              </span>
            </div>
          </div>

          {/* World SVG Map */}
          <div className="relative z-10 flex-1 my-3 rounded-xl bg-surface-base border border-border-subtle overflow-hidden">
            <svg
              viewBox="0 0 1000 500"
              className="w-full h-full min-h-[300px]"
              role="img"
              aria-label="Global air quality station map"
            >
              {/* Subtle graticule grid lines */}
              {[100, 200, 300, 400].map((y) => (
                <line
                  key={`lat-${y}`}
                  x1="0"
                  y1={y}
                  x2="1000"
                  y2={y}
                  stroke="var(--ap-border-subtle)"
                  strokeOpacity="0.35"
                  strokeDasharray="3 5"
                />
              ))}
              {[200, 400, 600, 800].map((x) => (
                <line
                  key={`lon-${x}`}
                  x1={x}
                  y1="0"
                  x2={x}
                  y2="500"
                  stroke="var(--ap-border-subtle)"
                  strokeOpacity="0.35"
                  strokeDasharray="3 5"
                />
              ))}

              {/* Continent Silhouettes */}
              {WORLD_LAND_PATHS.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="var(--ap-surface-card)"
                  stroke="var(--ap-border-subtle)"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              ))}

              {/* Interactive City Markers */}
              {cities.map((c) => {
                const { x, y } = projectLonLat(c.lon, c.lat);
                const val = getDisplayAqi(c, standard);
                const cat = getAqiCategory(val, standard);
                const isSelected = c.id === activeCity.id;
                const labelText = `${c.name} · ${val}`;
                const pillWidth = Math.max(78, labelText.length * 6.8 + 16);
                return (
                  <g
                    key={c.id}
                    transform={`translate(${x}, ${y})`}
                    onClick={() => onSelectCity(c)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle r="18" fill={cat.colorHex} fillOpacity="0.24" />
                    )}
                    <circle
                      r={isSelected ? 7.5 : 5.5}
                      fill={cat.colorHex}
                      stroke="var(--ap-surface-base)"
                      strokeWidth="2"
                    />
                    <g transform={`translate(${-pillWidth / 2}, ${-30})`}>
                      <rect
                        width={pillWidth}
                        height="20"
                        rx="10"
                        fill={isSelected ? cat.colorHex : 'var(--ap-surface-elevated)'}
                        stroke={cat.colorHex}
                        strokeWidth={isSelected ? '1.5' : '1'}
                      />
                      <text
                        x={pillWidth / 2}
                        y="13.5"
                        textAnchor="middle"
                        fill={isSelected ? '#080D18' : 'var(--ap-text-primary)'}
                        fontSize="10.5"
                        fontWeight="700"
                        className="font-headline tabular-nums"
                      >
                        {labelText}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="relative z-10 text-xs text-text-muted">
            Click any station marker to inspect AQI and cigarette-equivalent exposure.
          </p>
        </div>

        {/* Selected Location Result Card */}
        <article className="lg:col-span-4 relative overflow-hidden bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col justify-between gap-5">
          <img
            src={AIRPULSE_IMAGES.cigaretteBg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 scrim-card-t" />

          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-headline text-2xl font-bold text-text-primary truncate">
                  {activeCity.name}
                </h2>
                <p className="text-xs text-text-secondary truncate">
                  {[activeCity.region, activeCity.country].filter(Boolean).join(', ')}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${activeCat.badgeClass}`}
              >
                {activeCat.label}
              </span>
            </div>

            <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-4 flex items-center justify-between">
              <span className="text-xs text-text-secondary">{standard}</span>
              <span className="font-headline text-4xl font-bold text-text-primary tabular-nums">
                {activeAqi}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3">
                <span className="text-[11px] text-text-muted block">PM2.5</span>
                <span className="font-headline text-lg font-semibold text-text-primary tabular-nums">
                  {activeCity.pollutants.pm25.toFixed(1)} µg/m³
                </span>
              </div>
              <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3">
                <span className="text-[11px] text-text-muted block">PM10</span>
                <span className="font-headline text-lg font-semibold text-text-primary tabular-nums">
                  {activeCity.pollutants.pm10.toFixed(1)} µg/m³
                </span>
              </div>
            </div>

            <div className="bg-surface-secondary/90 border border-primary/40 rounded-xl p-3.5 flex items-center justify-between">
              <span className="text-xs text-text-secondary">Est. cigarettes/day</span>
              <span className="font-headline text-2xl font-bold text-primary tabular-nums">
                {activeCigs.toFixed(1)}
              </span>
            </div>

            <span className="text-xs text-text-muted tabular-nums">
              Updated: {activeCity.updatedAt}
            </span>
          </div>

          <div className="relative z-10 flex flex-col gap-2.5 pt-4 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => onToggleCompare(activeCity.id)}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-opacity cursor-pointer ${
                isCompared
                  ? 'bg-surface-elevated text-primary border border-primary/50'
                  : 'bg-primary text-on-primary hover:opacity-90'
              }`}
            >
              {isCompared ? <Check className="w-4 h-4" /> : <ArrowLeftRight className="w-4 h-4" />}
              <span>{isCompared ? 'Added to Comparison' : 'Add to Comparison'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface-elevated text-text-primary border border-border-subtle hover:border-primary text-xs font-semibold transition-colors cursor-pointer"
            >
              Open Full Dashboard
            </button>
          </div>
        </article>
      </section>

      {/* Recent Searches */}
      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-lg font-semibold text-text-primary">Recent Searches</h2>
        <div className="flex flex-wrap gap-2">
          {recentCities.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectCity(c)}
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                c.id === activeCity.id
                  ? 'bg-primary/15 border-primary/40 text-primary'
                  : 'bg-surface-card border-border-subtle text-text-secondary hover:border-primary hover:text-text-primary'
              }`}
            >
              {c.name}, {c.country}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
