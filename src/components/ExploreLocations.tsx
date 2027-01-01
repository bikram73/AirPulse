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
import { InteractiveWorldMap } from './InteractiveWorldMap';

interface ExploreLocationsProps {
  activeLocation: LocationRef;
  activeAirQuality: AirQualityPayload | null;
  recentLocations: LocationRef[];
  compareLocations: LocationRef[];
  standard: AqiStandard;
  isDark: boolean;
  onSelectLocation: (loc: LocationRef) => void;
  onRemoveRecent: (id: string) => void;
  onToggleCompare: (loc: LocationRef) => void;
  onNavigate: (route: AppRoute) => void;
}

export function ExploreLocations({
  activeLocation,
  activeAirQuality,
  recentLocations,
  compareLocations,
  standard,
  isDark,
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
        <div className="lg:col-span-8 relative overflow-hidden bg-surface-secondary border border-border-subtle rounded-2xl min-h-[380px] sm:min-h-[450px] lg:min-h-[520px] shadow-xl">
          <InteractiveWorldMap
            activeLocation={activeLocation}
            activeAqi={activeAqi}
            activeColorHex={activeCat.colorHex}
            isDark={isDark}
            onSelectLocation={onSelectLocation}
          />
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
