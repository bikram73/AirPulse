import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { AppRoute, AqiStandard, CityAirData, GeoSearchResult } from './types/airpulse';
import { DEFAULT_CITIES } from './data/cities';
import { fetchOpenMeteoCityData, searchLocations } from './lib/openMeteo';
import { LandingPage } from './components/LandingPage';
import { AppShell } from './components/AppShell';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ExploreLocations } from './components/ExploreLocations';
import { AqiCalculator } from './components/AqiCalculator';
import { CigaretteCalculator } from './components/CigaretteCalculator';
import { CompareLocations } from './components/CompareLocations';
import { AirQualityTrends } from './components/AirQualityTrends';
import { ForecastView } from './components/ForecastView';
import { MethodologySettings } from './components/MethodologySettings';

const STORAGE_KEYS = {
  theme: 'airpulse_theme',
  standard: 'airpulse_standard',
  activeCityId: 'airpulse_active_city',
  compareIds: 'airpulse_compare_ids',
  recentIds: 'airpulse_recent_ids',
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
  const [standard, setStandard] = useState<AqiStandard>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.standard) as AqiStandard | null;
      if (saved === 'US EPA' || saved === 'India CPCB' || saved === 'European AQI') return saved;
    } catch {
      // ignore storage errors
    }
    return 'US EPA';
  });

  const [cities, setCities] = useState<CityAirData[]>(DEFAULT_CITIES);
  const [activeCityId, setActiveCityId] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.activeCityId) || 'bengaluru';
    } catch {
      return 'bengaluru';
    }
  });
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.compareIds, ['bengaluru', 'new-delhi', 'london', 'tokyo']),
  );
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.recentIds, ['bengaluru', 'new-delhi', 'london', 'tokyo']),
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'ok' | 'warn' } | null>(null);

  const showToast = useCallback((message: string, tone: 'ok' | 'warn' = 'ok') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3000);
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Persist user preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.standard, standard);
    } catch {
      // ignore
    }
  }, [standard]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.activeCityId, activeCityId);
    } catch {
      // ignore
    }
  }, [activeCityId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.compareIds, JSON.stringify(compareIds));
    } catch {
      // ignore
    }
  }, [compareIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.recentIds, JSON.stringify(recentIds));
    } catch {
      // ignore
    }
  }, [recentIds]);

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

  const activeCity = cities.find((c) => c.id === activeCityId) ?? cities[0];

  const handleSelectCity = useCallback((city: CityAirData) => {
    setActiveCityId(city.id);
    setRecentIds((prev) => [city.id, ...prev.filter((id) => id !== city.id)].slice(0, 6));
  }, []);

  const handleSelectGeoLocation = useCallback(
    async (geo: GeoSearchResult) => {
      const existing = cities.find((c) => c.id === geo.id);
      if (existing) {
        handleSelectCity(existing);
        showToast(`Loaded ${existing.name}, ${existing.country}`);
        return;
      }
      setIsRefreshing(true);
      try {
        const live = await fetchOpenMeteoCityData({
          id: geo.id,
          name: geo.name,
          region: geo.admin1 || '',
          country: geo.country,
          lat: geo.latitude,
          lon: geo.longitude,
          timezone: geo.timezone,
        });
        setCities((prev) => [live, ...prev.filter((c) => c.id !== live.id)]);
        handleSelectCity(live);
        showToast(`Live telemetry synced for ${live.name}, ${live.country}`);
      } catch {
        showToast('Unable to fetch live data for that location right now.', 'warn');
      } finally {
        setIsRefreshing(false);
      }
    },
    [cities, handleSelectCity, showToast],
  );

  const handleQuickSearchFromLanding = useCallback(
    async (query: string) => {
      const q = query.toLowerCase();
      const localMatch = cities.find(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.country.toLowerCase().includes(q) ||
          c.region.toLowerCase().includes(q),
      );
      if (localMatch) {
        handleSelectCity(localMatch);
        navigate('overview');
        return;
      }
      try {
        const results = await searchLocations(query);
        if (results.length > 0) {
          await handleSelectGeoLocation(results[0]);
          navigate('overview');
          return;
        }
      } catch {
        // fall through to explore view
      }
      navigate('explore');
    },
    [cities, handleSelectCity, handleSelectGeoLocation, navigate],
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const live = await fetchOpenMeteoCityData({
        id: activeCity.id,
        name: activeCity.name,
        region: activeCity.region,
        country: activeCity.country,
        lat: activeCity.lat,
        lon: activeCity.lon,
        timezone: activeCity.timezone,
      });
      setCities((prev) => prev.map((c) => (c.id === live.id ? live : c)));
      showToast(`Air quality telemetry refreshed for ${live.name}.`);
    } catch {
      showToast('Using cached station data — Open-Meteo is unreachable right now.', 'warn');
    } finally {
      setIsRefreshing(false);
    }
  }, [activeCity, showToast]);

  const handleAddCompare = useCallback(
    (cityId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(cityId) || prev.length >= 5) return prev;
        return [...prev, cityId];
      });
      showToast('Added city to comparison matrix.');
    },
    [showToast],
  );

  const handleRemoveCompare = useCallback((cityId: string) => {
    setCompareIds((prev) => (prev.length > 2 ? prev.filter((id) => id !== cityId) : prev));
  }, []);

  const handleToggleCompare = useCallback(
    (cityId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(cityId)) {
          if (prev.length <= 2) {
            showToast('Keep at least 2 cities in comparison.', 'warn');
            return prev;
          }
          showToast('Removed city from comparison.');
          return prev.filter((id) => id !== cityId);
        }
        if (prev.length >= 5) {
          showToast('Maximum of 5 cities can be compared.', 'warn');
          return prev;
        }
        showToast('Added city to comparison.');
        return [...prev, cityId];
      });
    },
    [showToast],
  );

  const handleResetDefaults = useCallback(() => {
    setIsDark(true);
    setStandard('US EPA');
    setActiveCityId('bengaluru');
    setCompareIds(['bengaluru', 'new-delhi', 'london', 'tokyo']);
    setRecentIds(['bengaluru', 'new-delhi', 'london', 'tokyo']);
    setCities(DEFAULT_CITIES);
    showToast('Preferences reset to defaults.');
  }, [showToast]);

  if (route === 'landing') {
    return (
      <>
        <LandingPage
          onNavigate={navigate}
          cities={cities}
          featuredCity={activeCity}
          standard={standard}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onQuickSearchCity={handleQuickSearchFromLanding}
        />
        {toast && (
          <div
            role="status"
            className={`fixed bottom-6 right-6 z-50 bg-surface-elevated border ${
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
        )}
      </>
    );
  }

  return (
    <>
      <AppShell
        route={route}
        onNavigate={navigate}
        activeCity={activeCity}
        cities={cities}
        standard={standard}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onSelectCity={handleSelectCity}
        onSelectGeoLocation={handleSelectGeoLocation}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
      >
        {route === 'overview' && (
          <OverviewDashboard city={activeCity} standard={standard} onNavigate={navigate} />
        )}
        {route === 'explore' && (
          <ExploreLocations
            cities={cities}
            activeCity={activeCity}
            compareIds={compareIds}
            recentCityIds={recentIds}
            standard={standard}
            onSelectCity={handleSelectCity}
            onSelectGeoLocation={handleSelectGeoLocation}
            onToggleCompare={handleToggleCompare}
            onNavigate={navigate}
          />
        )}
        {route === 'aqi-calculator' && (
          <AqiCalculator activeCity={activeCity} defaultStandard={standard} />
        )}
        {route === 'cigarette-calculator' && (
          <CigaretteCalculator cities={cities} activeCity={activeCity} />
        )}
        {route === 'compare' && (
          <CompareLocations
            cities={cities}
            compareIds={compareIds}
            standard={standard}
            onAddCity={handleAddCompare}
            onRemoveCity={handleRemoveCompare}
          />
        )}
        {route === 'trends' && (
          <AirQualityTrends
            cities={cities}
            activeCity={activeCity}
            standard={standard}
            onSelectCity={handleSelectCity}
          />
        )}
        {route === 'forecast' && <ForecastView city={activeCity} standard={standard} />}
        {(route === 'methodology' || route === 'settings') && (
          <MethodologySettings
            focusSettings={route === 'settings'}
            standard={standard}
            onChangeStandard={setStandard}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </AppShell>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 bg-surface-elevated border ${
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
      )}
    </>
  );
}
