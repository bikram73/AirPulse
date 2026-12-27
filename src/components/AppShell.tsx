import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Compass,
  Calculator,
  FlaskConical,
  ArrowLeftRight,
  TrendingUp,
  CalendarDays,
  BookOpen,
  Settings,
  MapPin,
  Search,
  Sun,
  Moon,
  RefreshCw,
  Menu,
  X,
  Contrast,
} from 'lucide-react';
import {
  AirQualityPayload,
  AppRoute,
  DataProvider,
  GeoSearchResult,
  HealthCapabilities,
  LocationRef,
} from '../types/airpulse';
import { formatLocationLabel } from '../data/quickLocations';
import { formatTimestamp } from '../lib/aqi';
import { geocodeSearch } from '../lib/apiClient';
import { AirPulseLogo } from './AirPulseLogo';

interface AppShellProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  activeLocation: LocationRef;
  airQuality: AirQualityPayload | null;
  provider: DataProvider;
  capabilities: HealthCapabilities;
  isDark: boolean;
  onToggleTheme: () => void;
  onSelectLocation: (loc: LocationRef) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ route: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { route: 'overview', label: 'Overview', icon: LayoutDashboard },
  { route: 'explore', label: 'Explore Locations', icon: Compass },
  { route: 'aqi-calculator', label: 'AQI Calculator', icon: Calculator },
  { route: 'cigarette-calculator', label: 'Cigarette Calculator', icon: FlaskConical },
  { route: 'compare', label: 'Compare Locations', icon: ArrowLeftRight },
  { route: 'trends', label: 'Air Quality Trends', icon: TrendingUp },
  { route: 'forecast', label: 'Forecast', icon: CalendarDays },
  { route: 'methodology', label: 'Methodology', icon: BookOpen },
  { route: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_BOTTOM_ITEMS: Array<{ route: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { route: 'overview', label: 'Overview', icon: LayoutDashboard },
  { route: 'explore', label: 'Explore', icon: Compass },
  { route: 'cigarette-calculator', label: 'Cigarette', icon: FlaskConical },
  { route: 'compare', label: 'Compare', icon: ArrowLeftRight },
];

export function AppShell({
  route,
  onNavigate,
  activeLocation,
  airQuality,
  provider,
  capabilities,
  isDark,
  onToggleTheme,
  onSelectLocation,
  onRefresh,
  isRefreshing,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [geoResults, setGeoResults] = useState<GeoSearchResult[]>([]);
  const [searchingGeo, setSearchingGeo] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setGeoResults([]);
      setSearchingGeo(false);
      setSearchError(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearchingGeo(true);
      setSearchError(null);
      try {
        const res = await geocodeSearch(trimmed);
        if (!cancelled) setGeoResults(res);
      } catch (err) {
        if (!cancelled) {
          setGeoResults([]);
          setSearchError(err instanceof Error ? err.message : 'Search failed.');
        }
      } finally {
        if (!cancelled) setSearchingGeo(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const handleNavClick = (target: AppRoute) => {
    onNavigate(target);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col gap-6">
        <button
          type="button"
          onClick={() => handleNavClick('landing')}
          className="flex items-center gap-3 px-2 py-1 rounded-md text-left hover:bg-surface-elevated/60 transition-colors cursor-pointer"
        >
          <AirPulseLogo size={34} />
          <div>
            <span className="font-headline text-lg font-semibold text-text-primary block leading-none">
              AirPulse
            </span>
            <span className="text-xs text-text-muted mt-0.5 block">Breathe Smarter</span>
          </div>
        </button>

        <nav aria-label="Main navigation" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNavClick(item.route)}
                className={`flex items-center gap-3 px-3 py-3 lg:py-2.5 min-h-[44px] lg:min-h-0 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-primary/15 text-primary border border-primary/30'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-elevated border border-transparent'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-border-subtle pt-4 flex flex-col gap-3 mt-6">
        <div className="bg-surface-card border border-border-subtle rounded-lg p-3">
          <span className="text-xs font-semibold text-primary block">
            {provider === 'waqi' && capabilities.waqi ? 'WAQI Station + CAMS' : 'Open-Meteo CAMS'}
          </span>
          <span className="text-xs text-text-secondary block mt-0.5">
            {provider === 'waqi' && capabilities.waqi
              ? 'Ground-station AQI feed enabled'
              : 'Model-based estimates (no key needed)'}
          </span>
        </div>
        <div className="flex items-center justify-between px-1">
          <span className="text-xs text-text-muted">AirPulse Suite</span>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-primary transition-colors cursor-pointer"
          >
            <Contrast className="w-3.5 h-3.5" />
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative z-10 min-h-screen flex text-text-primary">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 sticky top-0 h-screen bg-surface-secondary/72 dark:bg-surface-secondary/85 backdrop-blur-md border-r border-border-subtle flex-col p-4 overflow-y-auto">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-surface-secondary border-r border-border-subtle p-4 pt-safe pb-safe flex flex-col overflow-y-auto">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="w-11 h-11 inline-flex items-center justify-center rounded-md bg-surface-card border border-border-subtle text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1">{renderSidebarContent()}</div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 lg:pb-0">
        {/* Sticky Header */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 lg:h-20 bg-surface-secondary/75 dark:bg-surface-secondary/80 backdrop-blur-md border-b border-border-subtle px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 pt-safe">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-border-subtle text-text-primary shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <MapPin className="w-4 h-4 text-primary shrink-0" />
              <span className="font-headline text-sm sm:text-base lg:text-lg font-semibold text-text-primary truncate">
                {formatLocationLabel(activeLocation)}
              </span>
            </div>
          </div>

          {/* Global Location Search (Desktop) */}
          <div ref={searchRef} className="hidden md:flex flex-1 max-w-md relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
            <input
              type="search"
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder="Search city, town, state or country..."
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-surface-card text-text-primary placeholder:text-text-muted border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none text-sm"
            />
            {dropdownOpen && query.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-12 bg-surface-elevated border border-border-subtle rounded-lg p-1.5 z-50 shadow-xl max-h-80 overflow-y-auto">
                <div className="px-2.5 py-1 text-[11px] font-medium text-text-muted">
                  {searchingGeo ? 'Searching Open-Meteo Geocoding...' : 'Search Results'}
                </div>
                {searchError && (
                  <div className="px-3 py-2 text-xs text-danger">{searchError}</div>
                )}
                {!searchingGeo && !searchError && geoResults.length === 0 && (
                  <div className="px-3 py-2 text-xs text-text-muted">
                    No matching locations found.
                  </div>
                )}
                {geoResults.map((geo) => (
                  <button
                    key={geo.id}
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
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
                    }}
                    className="w-full text-left px-3 py-2 rounded-md hover:bg-surface-card text-sm text-text-primary flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="truncate">
                      {geo.name}
                      {geo.admin1 && geo.admin1 !== geo.name ? `, ${geo.admin1}` : ''}, {geo.country}
                    </span>
                    <span className="text-[11px] text-text-muted tabular-nums shrink-0">
                      {geo.latitude.toFixed(2)}, {geo.longitude.toFixed(2)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="hidden xl:inline text-xs text-text-muted tabular-nums whitespace-nowrap mr-1">
              {airQuality?.updated_at ? `Updated ${formatTimestamp(airQuality.updated_at)}` : 'Live sync'}
            </span>
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label={mobileSearchOpen ? 'Close location search' : 'Search location'}
              className={`md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors cursor-pointer ${
                mobileSearchOpen
                  ? 'bg-primary/15 text-primary border-primary/50'
                  : 'bg-surface-card text-text-secondary border-border-subtle hover:text-primary'
              }`}
            >
              {mobileSearchOpen ? <X className="w-[18px] h-[18px]" /> : <Search className="w-[18px] h-[18px]" />}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-surface-card text-text-secondary border border-border-subtle hover:text-primary hover:border-primary transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh air quality data"
              className="inline-flex items-center justify-center gap-2 w-10 sm:w-auto h-10 sm:px-3.5 rounded-lg bg-surface-elevated text-text-primary border border-border-subtle hover:border-primary text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 text-primary ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isRefreshing ? 'Syncing' : 'Refresh'}</span>
            </button>
          </div>
        </header>

        {/* Expandable Mobile Location Search Bar */}
        {mobileSearchOpen && (
          <div className="md:hidden sticky top-14 sm:top-16 z-20 bg-surface-secondary/95 backdrop-blur-md border-b border-border-subtle px-3 py-2.5">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search city, town, state or country..."
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface-card text-text-primary placeholder:text-text-muted border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none text-base"
              />
            </div>
            {query.trim().length >= 2 && (
              <div className="mt-2 bg-surface-elevated border border-border-subtle rounded-lg p-1.5 max-h-60 overflow-y-auto">
                <div className="px-2.5 py-1 text-[11px] font-medium text-text-muted">
                  {searchingGeo ? 'Searching Open-Meteo Geocoding...' : 'Search Results'}
                </div>
                {searchError && (
                  <div className="px-3 py-2 text-xs text-danger">{searchError}</div>
                )}
                {!searchingGeo && !searchError && geoResults.length === 0 && (
                  <div className="px-3 py-2 text-xs text-text-muted">
                    No matching locations found.
                  </div>
                )}
                {geoResults.map((geo) => (
                  <button
                    key={geo.id}
                    type="button"
                    onClick={() => {
                      setMobileSearchOpen(false);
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
                    }}
                    className="w-full text-left px-3 py-2.5 min-h-[44px] rounded-md hover:bg-surface-card text-sm text-text-primary flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="truncate">
                      {geo.name}
                      {geo.admin1 && geo.admin1 !== geo.name ? `, ${geo.admin1}` : ''}, {geo.country}
                    </span>
                    <span className="text-[11px] text-text-muted tabular-nums shrink-0">
                      {geo.latitude.toFixed(2)}, {geo.longitude.toFixed(2)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 p-3.5 sm:p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-5 sm:gap-6">
          {children}
        </main>

        {/* Required Open-Meteo & Copernicus CAMS Attribution Footer */}
        <footer className="mt-auto border-t border-border-subtle bg-surface-secondary/75 backdrop-blur-sm px-4 lg:px-6 py-4">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-text-muted">
            <p>
              Air quality data provided by{' '}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                Open-Meteo
              </a>
              , using{' '}
              <a
                href="https://atmosphere.copernicus.eu/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                Copernicus Atmosphere Monitoring Service (CAMS)
              </a>{' '}
              data.
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <p className="text-text-tertiary">
                Model estimates — not official CPCB or EPA station readings.
              </p>
              <button
                type="button"
                onClick={() => handleNavClick('license')}
                className="text-primary hover:underline font-medium cursor-pointer shrink-0"
              >
                MIT License
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-surface-secondary/92 backdrop-blur-md border-t border-border-subtle grid grid-cols-4 pb-safe lg:hidden"
      >
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNavClick(item.route)}
              className={`relative flex flex-col items-center justify-center gap-1 h-16 min-h-[44px] text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary"
                />
              )}
              <Icon className="w-5 h-5" />
              <span className="leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
