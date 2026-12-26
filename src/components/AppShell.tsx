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
import { AppRoute, AqiStandard, CityAirData, GeoSearchResult } from '../types/airpulse';
import { getAqiCategory, getDisplayAqi } from '../lib/aqi';
import { searchLocations } from '../lib/openMeteo';
import { AirPulseLogo } from './AirPulseLogo';

interface AppShellProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  activeCity: CityAirData;
  cities: CityAirData[];
  standard: AqiStandard;
  isDark: boolean;
  onToggleTheme: () => void;
  onSelectCity: (city: CityAirData) => void;
  onSelectGeoLocation: (geo: GeoSearchResult) => Promise<void>;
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
  activeCity,
  cities,
  standard,
  isDark,
  onToggleTheme,
  onSelectCity,
  onSelectGeoLocation,
  onRefresh,
  isRefreshing,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [geoResults, setGeoResults] = useState<GeoSearchResult[]>([]);
  const [searchingGeo, setSearchingGeo] = useState(false);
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
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearchingGeo(true);
      try {
        const res = await searchLocations(trimmed);
        setGeoResults(res);
      } catch {
        setGeoResults([]);
      } finally {
        setSearchingGeo(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const filteredPresetCities = query.trim()
    ? cities.filter(
        (c) =>
          c.name.toLowerCase().includes(query.toLowerCase()) ||
          c.country.toLowerCase().includes(query.toLowerCase()) ||
          c.region.toLowerCase().includes(query.toLowerCase()),
      )
    : cities.slice(0, 5);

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
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer whitespace-nowrap ${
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
          <span className="text-xs font-semibold text-primary block">Open-Meteo CAMS</span>
          <span className="text-xs text-text-secondary block mt-0.5">
            Global 11km Atmospheric Model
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
    <div className="min-h-screen flex bg-surface-base text-text-primary">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 sticky top-0 h-screen bg-surface-secondary border-r border-border-subtle flex-col p-4 overflow-y-auto">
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
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-surface-secondary border-r border-border-subtle p-4 flex flex-col overflow-y-auto">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md bg-surface-card border border-border-subtle text-text-secondary hover:text-text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1">{renderSidebarContent()}</div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Sticky Header */}
        <header className="sticky top-0 z-30 h-16 lg:h-20 bg-surface-secondary/95 backdrop-blur-md border-b border-border-subtle px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-border-subtle text-text-primary shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="w-4 h-4 text-primary shrink-0" />
              <span className="font-headline text-base lg:text-lg font-semibold text-text-primary truncate">
                {activeCity.fullName}
              </span>
            </div>
          </div>

          {/* Global City Search (Desktop) */}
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
              placeholder="Search city, area or country..."
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-surface-card text-text-primary placeholder:text-text-muted border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none text-sm"
            />
            {dropdownOpen && (
              <div className="absolute left-0 right-0 top-12 bg-surface-elevated border border-border-subtle rounded-lg p-1.5 z-50 shadow-xl max-h-80 overflow-y-auto">
                {filteredPresetCities.length > 0 && (
                  <div className="mb-1">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-text-muted">
                      Saved Stations
                    </div>
                    {filteredPresetCities.map((c) => {
                      const val = getDisplayAqi(c, standard);
                      const cat = getAqiCategory(val, standard);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            onSelectCity(c);
                            setQuery('');
                            setDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 rounded-md hover:bg-surface-card text-sm text-text-primary flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="truncate">{c.fullName}</span>
                          <span className={`text-xs font-semibold tabular-nums shrink-0 ${cat.textClass}`}>
                            AQI {val}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {query.trim().length >= 2 && (
                  <div className="border-t border-border-subtle pt-1">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-text-muted">
                      {searchingGeo ? 'Searching global cities...' : 'Global Locations (Open-Meteo)'}
                    </div>
                    {!searchingGeo && geoResults.length === 0 && (
                      <div className="px-3 py-2 text-xs text-text-muted">
                        No matching locations found.
                      </div>
                    )}
                    {geoResults.map((geo) => (
                      <button
                        key={geo.id}
                        type="button"
                        onClick={async () => {
                          setDropdownOpen(false);
                          setQuery('');
                          await onSelectGeoLocation(geo);
                        }}
                        className="w-full text-left px-3 py-2 rounded-md hover:bg-surface-card text-sm text-text-primary flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="truncate">
                          {geo.name}
                          {geo.admin1 ? `, ${geo.admin1}` : ''}, {geo.country}
                        </span>
                        <span className="text-xs text-secondary shrink-0">Load live</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xl:inline text-xs text-text-muted tabular-nums whitespace-nowrap mr-1">
              {activeCity.updatedAt}
            </span>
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
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface-elevated text-text-primary border border-border-subtle hover:border-primary text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 text-primary ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isRefreshing ? 'Syncing' : 'Refresh'}</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (matches Stitch Mobile Dashboard) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 h-16 bg-surface-secondary/95 backdrop-blur-md border-t border-border-subtle grid grid-cols-4 lg:hidden"
      >
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNavClick(item.route)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                active ? 'text-primary' : 'text-text-secondary'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
