import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  AirQualityPayload,
  AppRoute,
  AqiStandard,
  DataProvider,
  HealthCapabilities,
  LocationRef,
  WaqiStationData,
} from './types/airpulse';
import {
  DEFAULT_COMPARE_LOCATIONS,
  DEFAULT_LOCATION,
} from './data/quickLocations';
import {
  fetchAirQuality,
  fetchHealth,
  fetchWaqiStation,
  geocodeSearch,
} from './lib/apiClient';
import { getAqiCategory, getDisplayAqiFromPayload } from './lib/aqi';
import { LandingPage } from './components/LandingPage';
import { InteractiveAtmosphere } from './components/InteractiveAtmosphere';
import { AppShell } from './components/AppShell';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ExploreLocations } from './components/ExploreLocations';
import { AqiCalculator } from './components/AqiCalculator';
import { CigaretteCalculator } from './components/CigaretteCalculator';
import { CompareLocations } from './components/CompareLocations';
import { AirQualityTrends } from './components/AirQualityTrends';
import { ForecastView } from './components/ForecastView';
import { MethodologySettings } from './components/MethodologySettings';
import { LicensePage } from './components/LicensePage';

const STORAGE_KEYS = {
  theme: 'airpulse_theme',
  standard: 'airpulse_standard',
  provider: 'airpulse_provider',
  activeLocation: 'airpulse_active_location_v3',
  recentLocations: 'airpulse_recent_locations_v3',
  compareLocations: 'airpulse_compare_locations_v3',
  ambientBg: 'airpulse_ambient_bg',
} as const;

const VALID_ROUTES: AppRoute[] = [
  'landing',
  'overview',
  'explore',
  'aqi-calculator',
  'cigarette-calculator',
  'compare',
  'trends',
  'forecast',
  'methodology',
  'settings',
  'license',
];

function getInitialRoute(): AppRoute {
  const hash = window.location.hash.replace('#', '') as AppRoute;
  return VALID_ROUTES.includes(hash) ? hash : 'landing';
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.theme);
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });
  const [ambientBg, setAmbientBg] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.ambientBg);
      return saved ? saved === 'on' : true;
    } catch {
      return true;
    }
  });
  const [standard, setStandard] = useState<AqiStandard>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.standard) as AqiStandard | null;
      if (saved === 'US EPA' || saved === 'India CPCB' || saved === 'European AQI') return saved;
    } catch {
      // ignore storage errors
    }
    return 'India CPCB';
  });
  const [provider, setProvider] = useState<DataProvider>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.provider);
      return saved === 'waqi' ? 'waqi' : 'open-meteo';
    } catch {
      return 'open-meteo';
    }
  });

  const [capabilities, setCapabilities] = useState<HealthCapabilities>({
    open_meteo: true,
    waqi: false,
    gemini: false,
  });

  const [activeLocation, setActiveLocation] = useState<LocationRef>(() =>
    readJson<LocationRef>(STORAGE_KEYS.activeLocation, DEFAULT_LOCATION),
  );
  const [recentLocations, setRecentLocations] = useState<LocationRef[]>(() =>
    readJson<LocationRef[]>(STORAGE_KEYS.recentLocations, [DEFAULT_LOCATION]),
  );
  const [compareLocations, setCompareLocations] = useState<LocationRef[]>(() =>
    readJson<LocationRef[]>(STORAGE_KEYS.compareLocations, DEFAULT_COMPARE_LOCATIONS),
  );

  // Live API state (null whenever unavailable or not yet fetched — never faked!)
  const [airQuality, setAirQuality] = useState<AirQualityPayload | null>(null);
  const [isLoadingAq, setIsLoadingAq] = useState<boolean>(true);
  const [aqError, setAqError] = useState<string | null>(null);

  const [waqiData, setWaqiData] = useState<WaqiStationData | null>(null);
  const [waqiError, setWaqiError] = useState<string | null>(null);
  const [isLoadingWaqi, setIsLoadingWaqi] = useState<boolean>(false);

  const [toast, setToast] = useState<{ message: string; tone: 'ok' | 'warn' } | null>(null);

  const showToast = useCallback((message: string, tone: 'ok' | 'warn' = 'ok') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  // Load server capabilities once
  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((res) => {
        if (!active) return;
        setCapabilities(res.capabilities);
        if (!res.capabilities.waqi && provider === 'waqi') {
          setProvider('open-meteo');
        }
      })
      .catch(() => {
        // Leave defaults gracefully
      });
    return () => {
      active = false;
    };
  }, [provider]);

  // Fetch live air quality whenever active location changes
  const loadActiveAirQuality = useCallback(
    async (loc: LocationRef, showSyncToast = false) => {
      setIsLoadingAq(true);
      setAqError(null);
      try {
        const data = await fetchAirQuality(loc.latitude, loc.longitude, {
          forecastDays: 5,
          pastDays: 2,
        });
        setAirQuality(data);
        if (showSyncToast) {
          showToast(`Live data refreshed for ${loc.name}.`);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to retrieve air-quality data.';
        setAirQuality(null);
        setAqError(message);
        if (showSyncToast) {
          showToast(message, 'warn');
        }
      } finally {
        setIsLoadingAq(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    loadActiveAirQuality(activeLocation, false);
  }, [activeLocation, loadActiveAirQuality]);

  // Optionally fetch WAQI station observations only when enabled & configured
  useEffect(() => {
    if (provider !== 'waqi' || !capabilities.waqi) {
      setWaqiData(null);
      setWaqiError(null);
      return;
    }
    let cancelled = false;
    setIsLoadingWaqi(true);
    setWaqiError(null);
    fetchWaqiStation(activeLocation.latitude, activeLocation.longitude)
      .then((data) => {
        if (!cancelled) setWaqiData(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setWaqiData(null);
          setWaqiError(err instanceof Error ? err.message : 'Station observation unavailable.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingWaqi(false);
      });
    return () => {
      cancelled = true;
    };
  }, [provider, capabilities.waqi, activeLocation]);

  // Sync theme class on <html> and tab favicon
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');

    const faviconHref = isDark ? '/favicon-dark.svg' : '/favicon-light.svg';
    const iconLinks = document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]');
    if (iconLinks.length > 0) {
      iconLinks.forEach((link) => {
        link.removeAttribute('media');
        link.href = faviconHref;
      });
    } else {
      const link = document.createElement('link');
      link.id = 'app-favicon';
      link.rel = 'icon';
      link.type = 'image/svg+xml';
      link.href = faviconHref;
      document.head.appendChild(link);
    }

    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Persist non-sensitive preferences & coordinate lists
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.standard, standard);
    } catch {
      // ignore
    }
  }, [standard]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.ambientBg, ambientBg ? 'on' : 'off');
    } catch {
      // ignore
    }
  }, [ambientBg]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.provider, provider);
    } catch {
      // ignore
    }
  }, [provider]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.activeLocation, JSON.stringify(activeLocation));
    } catch {
      // ignore
    }
  }, [activeLocation]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.recentLocations, JSON.stringify(recentLocations));
    } catch {
      // ignore
    }
  }, [recentLocations]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.compareLocations, JSON.stringify(compareLocations));
    } catch {
      // ignore
    }
  }, [compareLocations]);

  // Sync route with browser hash
  useEffect(() => {
    const onHash = () => setRoute(getInitialRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    window.location.hash = next === 'landing' ? '' : next;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectLocation = useCallback((loc: LocationRef) => {
    setActiveLocation(loc);
    setRecentLocations((prev) =>
      [loc, ...prev.filter((p) => p.id !== loc.id && `${p.latitude.toFixed(3)},${p.longitude.toFixed(3)}` !== `${loc.latitude.toFixed(3)},${loc.longitude.toFixed(3)}`)].slice(0, 8),
    );
  }, []);

  const handleRemoveRecentLocation = useCallback((id: string) => {
    setRecentLocations((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleQuickSearchFromLanding = useCallback(
    async (query: string) => {
      const trimmed = query.trim();
      if (trimmed.length < 2) {
        navigate('explore');
        return;
      }
      try {
        const results = await geocodeSearch(trimmed);
        if (results.length > 0) {
          const g = results[0];
          handleSelectLocation({
            id: g.id,
            name: g.name,
            admin1: g.admin1 ?? null,
            country: g.country,
            latitude: g.latitude,
            longitude: g.longitude,
            timezone: g.timezone ?? null,
          });
          navigate('overview');
          return;
        }
        showToast(`No locations found for "${trimmed}".`, 'warn');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to search locations.', 'warn');
      }
      navigate('explore');
    },
    [handleSelectLocation, navigate, showToast],
  );

  const handleAddCompare = useCallback(
    (loc: LocationRef) => {
      setCompareLocations((prev) => {
        if (prev.some((p) => p.id === loc.id)) return prev;
        if (prev.length >= 5) {
          showToast('Maximum of 5 locations can be compared.', 'warn');
          return prev;
        }
        showToast(`Added ${loc.name} to comparison.`);
        return [...prev, loc];
      });
    },
    [showToast],
  );

  const handleRemoveCompare = useCallback(
    (id: string) => {
      setCompareLocations((prev) => {
        if (prev.length <= 2) {
          showToast('Keep at least 2 locations in comparison.', 'warn');
          return prev;
        }
        return prev.filter((p) => p.id !== id);
      });
    },
    [showToast],
  );

  const handleToggleCompare = useCallback(
    (loc: LocationRef) => {
      setCompareLocations((prev) => {
        const exists = prev.some((p) => p.id === loc.id);
        if (exists) {
          if (prev.length <= 2) {
            showToast('Keep at least 2 locations in comparison.', 'warn');
            return prev;
          }
          showToast(`Removed ${loc.name} from comparison.`);
          return prev.filter((p) => p.id !== loc.id);
        }
        if (prev.length >= 5) {
          showToast('Maximum of 5 locations can be compared.', 'warn');
          return prev;
        }
        showToast(`Added ${loc.name} to comparison.`);
        return [...prev, loc];
      });
    },
    [showToast],
  );

  const handleResetDefaults = useCallback(() => {
    setIsDark(true);
    setAmbientBg(true);
    setStandard('India CPCB');
    setProvider('open-meteo');
    setActiveLocation(DEFAULT_LOCATION);
    setRecentLocations([DEFAULT_LOCATION]);
    setCompareLocations(DEFAULT_COMPARE_LOCATIONS);
    showToast('Preferences reset to defaults.');
  }, [showToast]);

  const activeDisplayAqi = getDisplayAqiFromPayload(airQuality, standard);
  const activeCategoryKey = getAqiCategory(activeDisplayAqi, standard)?.key ?? null;

  const toastNode = toast ? (
    <div
      role="status"
      className={`fixed bottom-24 lg:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 bg-surface-elevated border ${
        toast.tone === 'warn' ? 'border-warning/60' : 'border-primary/50'
      } text-text-primary px-4 py-3 rounded-xl flex items-center gap-2 text-xs font-medium shadow-xl`}
    >
      {toast.tone === 'warn' ? (
        <AlertCircle className="w-4 h-4 text-warning shrink-0" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
      )}
      <span>{toast.message}</span>
    </div>
  ) : null;

  if (route === 'landing') {
    return (
      <>
        <InteractiveAtmosphere
          enabled={ambientBg}
          isDark={isDark}
          categoryKey={activeCategoryKey}
        />
        <LandingPage
          onNavigate={navigate}
          featuredLocation={activeLocation}
          airQuality={airQuality}
          isLoading={isLoadingAq}
          error={aqError}
          standard={standard}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onQuickSearchCity={handleQuickSearchFromLanding}
          onSelectLocation={(loc) => {
            handleSelectLocation(loc);
            navigate('overview');
          }}
        />
        {toastNode}
      </>
    );
  }

  return (
    <>
      <InteractiveAtmosphere
        enabled={ambientBg}
        isDark={isDark}
        categoryKey={activeCategoryKey}
      />
      <AppShell
        route={route}
        onNavigate={navigate}
        activeLocation={activeLocation}
        airQuality={airQuality}
        provider={provider}
        capabilities={capabilities}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onSelectLocation={handleSelectLocation}
        onRefresh={() => loadActiveAirQuality(activeLocation, true)}
        isRefreshing={isLoadingAq}
      >
        {route === 'overview' && (
          <OverviewDashboard
            location={activeLocation}
            airQuality={airQuality}
            isLoading={isLoadingAq}
            error={aqError}
            onRetry={() => loadActiveAirQuality(activeLocation, true)}
            standard={standard}
            provider={provider}
            waqiData={waqiData}
            waqiError={waqiError}
            isLoadingWaqi={isLoadingWaqi}
            geminiAvailable={capabilities.gemini}
            onNavigate={navigate}
          />
        )}
        {route === 'explore' && (
          <ExploreLocations
            activeLocation={activeLocation}
            activeAirQuality={airQuality}
            recentLocations={recentLocations}
            compareLocations={compareLocations}
            standard={standard}
            onSelectLocation={handleSelectLocation}
            onRemoveRecent={handleRemoveRecentLocation}
            onToggleCompare={handleToggleCompare}
            onNavigate={navigate}
          />
        )}
        {route === 'aqi-calculator' && (
          <AqiCalculator
            activeLocation={activeLocation}
            airQuality={airQuality}
            defaultStandard={standard}
          />
        )}
        {route === 'cigarette-calculator' && (
          <CigaretteCalculator
            activeLocation={activeLocation}
            airQuality={airQuality}
            onSelectLocation={handleSelectLocation}
          />
        )}
        {route === 'compare' && (
          <CompareLocations
            compareLocations={compareLocations}
            standard={standard}
            geminiAvailable={capabilities.gemini}
            onAddLocation={handleAddCompare}
            onRemoveLocation={handleRemoveCompare}
          />
        )}
        {route === 'trends' && (
          <AirQualityTrends
            activeLocation={activeLocation}
            standard={standard}
            onSelectLocation={handleSelectLocation}
          />
        )}
        {route === 'forecast' && (
          <ForecastView
            location={activeLocation}
            standard={standard}
          />
        )}
        {(route === 'methodology' || route === 'settings') && (
          <MethodologySettings
            focusSettings={route === 'settings'}
            standard={standard}
            onChangeStandard={setStandard}
            provider={provider}
            onChangeProvider={setProvider}
            capabilities={capabilities}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            ambientBg={ambientBg}
            onToggleAmbientBg={() => setAmbientBg((v) => !v)}
            onResetDefaults={handleResetDefaults}
          />
        )}
        {route === 'license' && <LicensePage />}
      </AppShell>
      {toastNode}
    </>
  );
}
