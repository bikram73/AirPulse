import { useEffect, useState } from 'react';
import { Search, MapPin, ArrowLeftRight, Check, X, RefreshCw } from 'lucide-react';
import {
  AirQualityPayload,
  AppRoute,
  AqiStandard,
  GeoSearchResult,
  LocationRef,
} from '../types/airpulse';
import { QUICK_LOCATIONS, formatLocationLabel } from '../data/quickLocations';
import { AIRPULSE_IMAGES } from '../lib/assets';
import {
  formatCigarettes,
  formatPollutantValue,
  formatTimestamp,
  getAqiCategory,
  getDisplayAqiFromPayload,
} from '../lib/aqi';
import { geocodeSearch } from '../lib/apiClient';

interface ExploreLocationsProps {
  activeLocation: LocationRef;
  activeAirQuality: AirQualityPayload | null;
  recentLocations: LocationRef[];
  compareLocations: LocationRef[];
  standard: AqiStandard;
  onSelectLocation: (loc: LocationRef) => void;
  onRemoveRecent: (id: string) => void;
  onToggleCompare: (loc: LocationRef) => void;
  onNavigate: (route: AppRoute) => void;
}

function projectLonLat(lon: number, lat: number): { x: number; y: number } {
  const x = ((lon + 180) / 360) * 1000;
  const y = ((90 - lat) / 180) * 500;
  return { x, y };
}

const WORLD_LAND_PATHS = [
  'M 90 90 L 145 70 L 230 75 L 280 95 L 295 140 L 265 180 L 235 205 L 220 230 L 195 235 L 180 205 L 145 180 L 120 140 Z',
  'M 310 45 L 365 40 L 380 75 L 340 100 L 315 80 Z',
  'M 235 255 L 285 260 L 330 305 L 325 360 L 290 425 L 265 445 L 250 400 L 245 330 L 225 290 Z',
  'M 465 90 L 520 82 L 560 95 L 555 135 L 520 148 L 480 150 L 460 128 Z',
  'M 455 100 L 472 98 L 474 118 L 456 118 Z',
  'M 465 170 L 540 165 L 590 210 L 605 265 L 568 345 L 540 385 L 505 365 L 490 290 L 455 245 Z',
  'M 560 85 L 675 72 L 805 88 L 875 115 L 860 165 L 820 185 L 790 235 L 740 245 L 700 225 L 650 235 L 615 200 L 570 168 L 555 125 Z',
  'M 685 210 L 725 212 L 732 250 L 705 280 L 688 248 Z',
  'M 862 152 L 882 142 L 888 170 L 868 178 Z',
  'M 755 262 L 825 270 L 835 288 L 760 282 Z',
  'M 800 325 L 885 320 L 920 365 L 895 405 L 835 400 L 795 365 Z',
];

export function ExploreLocations({
  activeLocation,
  activeAirQuality,
  recentLocations,
  compareLocations,
  standard,
  onSelectLocation,
  onRemoveRecent,
  onToggleCompare,
  onNavigate,
}: ExploreLocationsProps) {
  const [query, setQuery] = useState('');
  const [geoResults, setGeoResults] = useState<GeoSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setGeoResults([]);
      setSearching(false);
      setSearchError(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await geocodeSearch(trimmed);
        if (!cancelled) setGeoResults(res);
      } catch (err) {
        if (!cancelled) {
          setGeoResults([]);
          setSearchError(err instanceof Error ? err.message : 'Unable to search locations.');
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const activeAqi = getDisplayAqiFromPayload(activeAirQuality, standard);
  const activeCat = getAqiCategory(activeAqi, standard);
  const isCompared = compareLocations.some((l) => l.id === activeLocation.id);

  const selectGeo = (geo: GeoSearchResult) => {
    setQuery('');
    onSelectLocation({
      id: geo.id,
      name: geo.name,
      admin1: geo.admin1 ?? null,
      country: geo.country,
      latitude: geo.latitude,
      longitude: geo.longitude,
      timezone: geo.timezone ?? null,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-2xl sm:text-3xl font-bold text-text-primary">Explore Air Quality</h1>
        <p className="text-sm text-text-secondary mt-1">
          Search any city, town, state, or country worldwide via Open-Meteo Geocoding.
        </p>
      </div>

      {/* Search + Quick Location Buttons (coordinate-only, no fake AQI badges) */}
      <section className="flex flex-col gap-3">
        <div className="relative flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-primary pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter a city, town, area, state or country..."
            className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-surface-card text-text-primary placeholder:text-text-muted border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none text-base"
          />
        </div>

        {query.trim().length >= 2 && (
          <div className="bg-surface-card border border-border-subtle rounded-xl p-2 flex flex-col gap-1">
            <div className="px-2.5 py-1 text-xs font-medium text-text-muted flex items-center gap-2">
              {searching && <RefreshCw className="w-3 h-3 animate-spin" />}
              <span>{searching ? 'Searching Open-Meteo Geocoding...' : 'Matching Global Locations'}</span>
            </div>
            {searchError && (
              <div className="px-3 py-2 text-xs text-warning">{searchError}</div>
            )}
            {!searching && !searchError && geoResults.length === 0 && (
              <div className="px-3 py-2 text-xs text-text-muted">
                No matching locations found. Try a broader city or country name.
              </div>
            )}
            {geoResults.map((geo) => (
              <button
                key={geo.id}
                type="button"
                onClick={() => selectGeo(geo)}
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
                <span className="text-xs font-semibold text-primary shrink-0">Load live</span>
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {QUICK_LOCATIONS.slice(0, 6).map((loc) => {
            const selected = loc.id === activeLocation.id;
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => onSelectLocation(loc)}
                className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-surface-elevated border-primary/60 text-primary'
                    : 'bg-surface-card border-border-subtle hover:border-primary/50 text-text-primary'
                }`}
              >
                <MapPin className={`w-4 h-4 shrink-0 ${selected ? 'text-primary' : 'text-text-muted'}`} />
                <div className="min-w-0">
                  <span className="text-sm font-semibold block truncate">{loc.name}</span>
                  <span className="text-[11px] text-text-muted block truncate">{loc.country}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive World Map + Live Result Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 relative overflow-hidden bg-surface-secondary border border-border-subtle rounded-2xl min-h-[260px] sm:min-h-[340px] lg:min-h-[420px] flex flex-col justify-between p-3 sm:p-4">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <span className="text-xs font-semibold text-text-secondary">
              Interactive Location Map (Active Marker Shows Live Data)
            </span>
            <span className="text-[11px] text-text-muted">
              Only fetched locations display AQI readings
            </span>
          </div>

          <div className="relative z-10 flex-1 my-3 rounded-xl bg-surface-base border border-border-subtle overflow-hidden">
            <svg viewBox="0 0 1000 500" className="w-full h-full min-h-[190px] sm:min-h-[260px] lg:min-h-[300px]" role="img" aria-label="Global air quality map">
              {[100, 200, 300, 400].map((y) => (
                <line key={`lat-${y}`} x1="0" y1={y} x2="1000" y2={y} stroke="var(--ap-border-subtle)" strokeOpacity="0.35" strokeDasharray="3 5" />
              ))}
              {[200, 400, 600, 800].map((x) => (
                <line key={`lon-${x}`} x1={x} y1="0" x2={x} y2="500" stroke="var(--ap-border-subtle)" strokeOpacity="0.35" strokeDasharray="3 5" />
              ))}

              {WORLD_LAND_PATHS.map((d, i) => (
                <path key={i} d={d} fill="var(--ap-surface-card)" stroke="var(--ap-border-subtle)" strokeWidth="1.5" strokeLinejoin="round" />
              ))}

              {/* Unfetched quick-jump pins (coordinates only, no fabricated AQI) */}
              {QUICK_LOCATIONS.filter((l) => l.id !== activeLocation.id).map((loc) => {
                const { x, y } = projectLonLat(loc.longitude, loc.latitude);
                return (
                  <g
                    key={loc.id}
                    transform={`translate(${x}, ${y})`}
                    onClick={() => onSelectLocation(loc)}
                    className="cursor-pointer opacity-75 hover:opacity-100"
                  >
                    <circle r="4.5" fill="var(--ap-text-muted)" stroke="var(--ap-surface-base)" strokeWidth="1.5" />
                    <text x="0" y="-10" textAnchor="middle" fill="var(--ap-text-secondary)" fontSize="9.5" fontWeight="600">
                      {loc.name}
                    </text>
                  </g>
                );
              })}

              {/* Active location marker with live fetched AQI */}
              {(() => {
                const { x, y } = projectLonLat(activeLocation.longitude, activeLocation.latitude);
                const labelText = activeAqi !== null ? `${activeLocation.name} · ${activeAqi}` : `${activeLocation.name}`;
                const pillWidth = Math.max(84, labelText.length * 6.8 + 18);
                return (
                  <g transform={`translate(${x}, ${y})`}>
                    <circle r="18" fill={activeCat.colorHex} fillOpacity="0.25" />
                    <circle r="7.5" fill={activeCat.colorHex} stroke="var(--ap-surface-base)" strokeWidth="2" />
                    <g transform={`translate(${-pillWidth / 2}, -31)`}>
                      <rect width={pillWidth} height="21" rx="10.5" fill={activeCat.colorHex} />
                      <text x={pillWidth / 2} y="14" textAnchor="middle" fill="#080D18" fontSize="10.5" fontWeight="700" className="font-headline tabular-nums">
                        {labelText}
                      </text>
                    </g>
                  </g>
                );
              })()}
            </svg>
          </div>

          <p className="relative z-10 text-xs text-text-muted">
            Click any city pin or search above to fetch live Open-Meteo telemetry for that location.
          </p>
        </div>

        {/* Selected Location Card */}
        <article className="lg:col-span-4 relative overflow-hidden bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col justify-between gap-5">
          <img src={AIRPULSE_IMAGES.cigaretteBg} alt="" aria-hidden="true" referrerPolicy="no-referrer" className="absolute inset-0 w-full h-full object-cover opacity-20" />
          <div className="absolute inset-0 scrim-card-t" />

          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-headline text-2xl font-bold text-text-primary truncate">
                  {activeLocation.name}
                </h2>
                <p className="text-xs text-text-secondary truncate">
                  {formatLocationLabel(activeLocation)}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${activeCat.badgeClass}`}>
                {activeCat.label}
              </span>
            </div>

            <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-text-secondary block">{standard}</span>
                <span className="text-[11px] text-text-muted">
                  {standard === 'India CPCB' ? 'Calculated estimate' : 'Open-Meteo reported'}
                </span>
              </div>
              <span className="font-headline text-3xl font-bold text-text-primary tabular-nums">
                {activeAqi !== null ? activeAqi : 'Unavailable'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3">
                <span className="text-[11px] text-text-muted block">PM2.5</span>
                <span className="font-headline text-lg font-semibold text-text-primary tabular-nums">
                  {activeAirQuality?.current.pm25 !== null && activeAirQuality?.current.pm25 !== undefined
                    ? `${formatPollutantValue(activeAirQuality.current.pm25, 1)} µg/m³`
                    : 'Unavailable'}
                </span>
              </div>
              <div className="bg-surface-secondary/90 border border-border-subtle rounded-xl p-3">
                <span className="text-[11px] text-text-muted block">PM10</span>
                <span className="font-headline text-lg font-semibold text-text-primary tabular-nums">
                  {activeAirQuality?.current.pm10 !== null && activeAirQuality?.current.pm10 !== undefined
                    ? `${formatPollutantValue(activeAirQuality.current.pm10, 1)} µg/m³`
                    : 'Unavailable'}
                </span>
              </div>
            </div>

            <div className="bg-surface-secondary/90 border border-primary/40 rounded-xl p-3.5 flex items-center justify-between">
              <span className="text-xs text-text-secondary">Est. cigarettes/day</span>
              <span className="font-headline text-xl font-bold text-primary tabular-nums">
                {activeAirQuality?.current.daily_cigarettes !== null && activeAirQuality?.current.daily_cigarettes !== undefined
                  ? formatCigarettes(activeAirQuality.current.daily_cigarettes, 2)
                  : 'Unavailable'}
              </span>
            </div>

            <span className="text-xs text-text-muted tabular-nums">
              Updated: {formatTimestamp(activeAirQuality?.updated_at)}
            </span>
          </div>

          <div className="relative z-10 flex flex-col gap-2.5 pt-4 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => onToggleCompare(activeLocation)}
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

      {/* Removable Recent Searches */}
      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-lg font-semibold text-text-primary">Recent Searches</h2>
        {recentLocations.length === 0 ? (
          <p className="text-xs text-text-muted">No recent searches saved.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {recentLocations.map((loc) => (
              <div
                key={loc.id}
                className={`inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  loc.id === activeLocation.id
                    ? 'bg-primary/15 border-primary/40 text-primary'
                    : 'bg-surface-card border-border-subtle text-text-secondary'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectLocation(loc)}
                  className="hover:text-text-primary cursor-pointer"
                >
                  {loc.name}, {loc.country}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveRecent(loc.id)}
                  aria-label={`Remove ${loc.name} from recent searches`}
                  className="p-0.5 rounded hover:bg-surface-elevated text-text-muted hover:text-text-primary cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
