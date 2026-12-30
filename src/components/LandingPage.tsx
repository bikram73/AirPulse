import { useState } from 'react';
import {
  ArrowRight,
  Search,
  MapPin,
  CheckCircle2,
  Activity,
  LayoutDashboard,
  Globe,
  Calculator,
  FlaskConical,
  ArrowLeftRight,
  TrendingUp,
  CalendarDays,
  BookOpen,
  Sun,
  Moon,
  Database,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Scale,
  Radio,
  ExternalLink,
  ChevronDown,
} from 'lucide-react';
import { AirQualityPayload, AppRoute, AqiStandard, LocationRef } from '../types/airpulse';
import { AIRPULSE_IMAGES } from '../lib/assets';
import {
  formatCigarettes,
  formatPollutantValue,
  getAqiCategory,
  getDisplayAqiFromPayload,
} from '../lib/aqi';
import { QUICK_LOCATIONS } from '../data/quickLocations';
import { AirPulseLogo } from './AirPulseLogo';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
  featuredLocation: LocationRef;
  airQuality: AirQualityPayload | null;
  isLoading: boolean;
  error: string | null;
  standard: AqiStandard;
  isDark: boolean;
  onToggleTheme: () => void;
  onQuickSearchCity: (query: string) => void;
  onSelectLocation: (loc: LocationRef) => void;
}

const MODULES: Array<{
  route: AppRoute;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: 'primary' | 'secondary';
}> = [
  {
    route: 'overview',
    title: 'Overview Dashboard',
    desc: 'Live US, European & calculated India CPCB AQI, 6 pollutants, trends, and guidance.',
    icon: LayoutDashboard,
    accent: 'primary',
  },
  {
    route: 'explore',
    title: 'Explore Locations',
    desc: 'Global Open-Meteo search and custom SVG world map with preset location pins.',
    icon: Globe,
    accent: 'secondary',
  },
  {
    route: 'aqi-calculator',
    title: 'AQI Calculator',
    desc: 'Deterministic India CPCB (8 pollutants) & US EPA (2024) calculator.',
    icon: Calculator,
    accent: 'primary',
  },
  {
    route: 'cigarette-calculator',
    title: 'Cigarette Calculator',
    desc: 'Duration, cumulative hourly, and two-way AQI ↔ Cigarette conversion.',
    icon: FlaskConical,
    accent: 'secondary',
  },
  {
    route: 'compare',
    title: 'Compare Locations',
    desc: 'Side-by-side live charts and tables for 2–5 cities.',
    icon: ArrowLeftRight,
    accent: 'primary',
  },
  {
    route: 'trends',
    title: 'Air Quality Trends',
    desc: 'Up to 30 days of historical CAMS model curves.',
    icon: TrendingUp,
    accent: 'secondary',
  },
  {
    route: 'forecast',
    title: 'Multi-Day Forecast',
    desc: '3, 5, or 7-day AQI outlook and projected exposure.',
    icon: CalendarDays,
    accent: 'primary',
  },
  {
    route: 'methodology',
    title: 'Methodology',
    desc: 'Official CPCB/EPA formulas, Open-Meteo CAMS docs, and disclaimers.',
    icon: BookOpen,
    accent: 'secondary',
  },
];

const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: 'Where does AirPulse get its air quality data?',
    a: 'AirPulse uses the free, keyless Open-Meteo Air Quality and Geocoding APIs powered by Copernicus CAMS atmospheric modeling (~40–45 km global grid; ~11 km regional European domain). When a server-side WAQI_API_TOKEN is configured, nearest ground-station IAQI observations from WAQI are shown separately with source attribution.',
  },
  {
    q: 'Do I need an API key, account, or database to use AirPulse?',
    a: 'No. Core features—live air quality, trends, forecasts, calculators, and city comparisons—work completely without an API key, login, or database. Your theme, default AQI standard, and saved locations stay only in your browser localStorage.',
  },
  {
    q: 'How is cigarette equivalence calculated?',
    a: 'AirPulse applies the Berkeley Earth educational rule of thumb (22 µg/m³ PM2.5 over 24 hours ≈ 1 cigarette/day). It supports constant-duration scaling, cumulative hourly PM2.5 exposure (excluding missing hours), and a manual two-way AQI ↔ Cigarettes estimator via single-pollutant PM2.5 breakpoint inversion.',
  },
  {
    q: 'Is breathing polluted air medically identical to smoking cigarettes?',
    a: 'No. The cigarette-equivalent figure is an approximate educational comparison based on PM2.5 exposure. Real-world health effects depend on particle composition, exposure duration, individual health, and other pollutants.',
  },
  {
    q: 'Why do US AQI, European AQI, and India CPCB show different numbers?',
    a: 'Each standard uses its own pollutant breakpoints, averaging assumptions, and category scales. AirPulse displays provider-reported US AQI, provider-reported European AQI, and its deterministic India CPCB NAQI calculation separately so they are never mixed together.',
  },
  {
    q: 'What happens when a pollutant reading is missing?',
    a: 'Missing upstream readings remain strictly null and render as "Unavailable"—never turned into 0. Trend charts keep visible gaps, and cumulative exposure calculations exclude missing hours while showing valid vs. excluded counts.',
  },
  {
    q: 'Does the Explore map show live ground-station pins?',
    a: 'No. Explore Locations uses a lightweight custom SVG world map with clickable preset location pins and a live marker for the active Open-Meteo (CAMS model) location. It is not a tiled pan/zoom map or a live monitoring-station network.',
  },
  {
    q: 'Does AirPulse require Gemini AI to work?',
    a: 'No. Optional AI summaries only create plain-language explanations of already-validated metrics when a server-side GEMINI_API_KEY is configured. Every dashboard, chart, and calculator works fully without it.',
  },
];

export function LandingPage({
  onNavigate,
  featuredLocation,
  airQuality,
  isLoading,
  error,
  standard,
  isDark,
  onToggleTheme,
  onQuickSearchCity,
  onSelectLocation,
}: LandingPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const featAqi = getDisplayAqiFromPayload(airQuality, standard);
  const featCat = getAqiCategory(featAqi, standard);
  const pm25 = airQuality?.current.pm25 ?? null;
  const featCigs = airQuality?.current.daily_cigarettes ?? null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      onQuickSearchCity(searchTerm.trim());
    } else {
      onNavigate('overview');
    }
  };

  return (
    <div className="relative z-10 min-h-screen flex flex-col text-text-primary">
      {/* Top Site Navigation */}
      <header className="sticky top-0 z-40 bg-surface-base/75 backdrop-blur-md border-b border-border-subtle pt-safe">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4 lg:gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="flex items-center gap-2 sm:gap-2.5 shrink-0 cursor-pointer"
          >
            <AirPulseLogo size={32} />
            <span className="font-headline text-lg font-bold text-text-primary tracking-tight whitespace-nowrap shrink-0">
              AirPulse
            </span>
          </button>

          <nav aria-label="Primary site navigation" className="hidden lg:flex items-center gap-6">
            <button type="button" onClick={() => onNavigate('overview')} className="text-sm font-medium text-text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              Overview
            </button>
            <button type="button" onClick={() => onNavigate('explore')} className="text-sm font-medium text-text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              Explore
            </button>
            <button type="button" onClick={() => onNavigate('cigarette-calculator')} className="text-sm font-medium text-text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              Cigarette Calculator
            </button>
            <button type="button" onClick={() => onNavigate('compare')} className="text-sm font-medium text-text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              Compare
            </button>
            <button type="button" onClick={() => onNavigate('methodology')} className="text-sm font-medium text-text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              Methodology
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-surface-card text-text-secondary border border-border-subtle hover:text-primary hover:border-primary transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 min-h-[40px] rounded-lg bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="sm:hidden">Dashboard</span>
              <span className="hidden sm:inline">Launch Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border-subtle">
          <div className="absolute inset-0 z-0">
            <img
              src={AIRPULSE_IMAGES.heroAtmosphere}
              alt="Earth atmospheric horizon with emerald and cyan air current ribbons"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-15 dark:opacity-35"
            />
            <div className="absolute inset-0 scrim-hero" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 flex flex-col gap-5 sm:gap-6">
              <p className="max-w-2xl text-left">
                <span className="block font-headline text-2xl sm:text-4xl lg:text-[42px] font-bold text-primary tracking-tight leading-none">
                  AirPulse
                </span>
                <span
                  className="block mt-2 font-headline text-sm sm:text-lg lg:text-xl font-bold text-primary tracking-normal leading-snug"
                  style={{ textWrap: 'balance' }}
                >
                  AI-Powered Air Quality Intelligence &amp; Cigarette Equivalence Calculator
                </span>
              </p>

              <h1
                className="font-headline text-3xl sm:text-5xl lg:text-[56px] font-bold text-text-primary leading-[1.1] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Breathe Smarter. Understand Your Air.
              </h1>

              <p className="text-sm sm:text-lg text-text-secondary max-w-xl leading-relaxed">
                Track live PM2.5, PM10, and trace gases across any city worldwide, compare
                US EPA, European, and India CPCB calculations, and translate particulate exposure
                into educational cigarette-equivalent metrics.
              </p>

              <form
                onSubmit={handleSubmit}
                className="max-w-xl bg-surface-card/90 backdrop-blur-md border border-border-subtle rounded-xl p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <div className="relative flex-1 flex items-center">
                  <Search className="absolute left-3 w-4 h-4 text-text-muted pointer-events-none" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search city, town, state or country..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-surface-secondary text-text-primary placeholder:text-text-muted border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none text-base sm:text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-primary text-on-primary hover:opacity-90 font-semibold text-sm whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Inspect Air</span>
                  <Activity className="w-4 h-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                <span className="text-text-muted mr-1">Quick load:</span>
                {QUICK_LOCATIONS.slice(0, 4).map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => onSelectLocation(loc)}
                    className="px-3 py-2 sm:px-2.5 sm:py-1 min-h-[38px] sm:min-h-0 rounded-md bg-surface-card/85 border border-border-subtle hover:border-primary hover:text-primary transition-colors cursor-pointer"
                  >
                    {loc.name}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1 text-sm text-text-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-primary" /> 6 Core Pollutants
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-secondary" /> No API Key Required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-primary" /> Berkeley Earth PM2.5 / 22
                </span>
              </div>
            </div>

            {/* Hero Right Preview Card (Strictly Live Data or Skeleton/Unavailable) */}
            <div className="lg:col-span-5">
              <article className="relative overflow-hidden rounded-2xl border border-border-subtle bg-surface-card p-6 flex flex-col gap-6 shadow-xl">
                <img
                  src={AIRPULSE_IMAGES.cigaretteBg}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-35"
                />
                <div className="absolute inset-0 scrim-card-t" />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-4 h-4 text-primary shrink-0" />
                    <span className="font-headline text-lg font-semibold text-text-primary truncate">
                      {featuredLocation.name}, {featuredLocation.country}
                    </span>
                  </div>
                  <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${featCat.textClass}`}>
                    {isLoading
                      ? 'Syncing...'
                      : featAqi !== null
                        ? `${featCat.label} · ${featAqi}`
                        : 'Live data unavailable'}
                  </span>
                </div>

                {isLoading ? (
                  <div className="relative z-10 grid grid-cols-2 gap-4 animate-pulse">
                    <div className="h-24 rounded-xl bg-surface-secondary/85 border border-border-subtle" />
                    <div className="h-24 rounded-xl bg-surface-secondary/85 border border-primary/20" />
                  </div>
                ) : error ? (
                  <div className="relative z-10 rounded-xl bg-surface-secondary/90 border border-border-subtle p-4 text-xs text-text-secondary">
                    {error} Open the dashboard to retry fetching live Open-Meteo data.
                  </div>
                ) : (
                  <div className="relative z-10 grid grid-cols-2 gap-4">
                    <div className="rounded-xl bg-surface-secondary/85 border border-border-subtle p-4">
                      <span className="text-xs font-medium text-text-secondary block mb-1">
                        PM2.5 Concentration
                      </span>
                      <p className="font-headline text-3xl sm:text-4xl font-bold text-text-primary tabular-nums">
                        {pm25 !== null ? formatPollutantValue(pm25, 1) : 'Unavailable'}
                        {pm25 !== null && (
                          <span className="text-xs text-text-secondary font-body font-normal ml-1">
                            µg/m³
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="rounded-xl bg-surface-secondary/85 border border-primary/40 p-4">
                      <span className="text-xs font-medium text-primary block mb-1">
                        Cigarette Equivalent
                      </span>
                      <p className="font-headline text-3xl sm:text-4xl font-bold text-primary tabular-nums">
                        {featCigs !== null ? formatCigarettes(featCigs, 2) : 'Unavailable'}
                        {featCigs !== null && (
                          <span className="text-xs text-text-secondary font-body font-normal ml-1">
                            / day
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                )}

                <div className="relative z-10 flex items-center justify-between gap-4 pt-4 border-t border-border-subtle text-sm text-text-secondary">
                  <span>
                    Formula: <code className="font-mono text-text-primary text-xs">PM2.5 / 22</code>
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('cigarette-calculator')}
                    className="inline-flex items-center gap-1 text-secondary hover:underline font-semibold text-xs cursor-pointer whitespace-nowrap"
                  >
                    <span>Open Calculator</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Signature Cigarette Equivalence Showcase */}
        <section className="border-b border-border-subtle bg-surface-secondary">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-border-subtle min-h-[300px]">
              <img
                src={AIRPULSE_IMAGES.citySkyline}
                alt="Metropolitan skyline at dusk with subtle twilight atmospheric haze"
                referrerPolicy="no-referrer"
                className="w-full h-80 object-cover"
              />
              <div className="absolute inset-0 scrim-bottom" />
              <div className="absolute bottom-0 left-0 right-0 p-6 flex items-end justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-primary block mb-1">
                    Multi-City Model Data
                  </span>
                  <h3 className="font-headline text-2xl font-semibold text-white">
                    Compare Urban Exposure
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="px-4 py-2 rounded-lg bg-[#1C293B]/90 text-white border border-[#29374A] hover:border-[#20D6A1] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  Explore Map
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-5">
              <span className="text-xs font-semibold text-secondary">Educational Reference</span>
              <h2
                className="font-headline text-3xl font-bold text-text-primary leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Translate Invisible Particulate Matter into Daily Context
              </h2>
              <p className="text-sm sm:text-base text-text-secondary leading-relaxed">
                AirPulse applies the Berkeley Earth approximation (
                <code className="font-mono text-text-primary text-xs">C = PM2.5 / 22</code>) across
                constant durations or cumulative hourly observations — direct calculations always use{' '}
                <code className="font-mono text-text-primary text-xs">PM2.5</code>, with an optional
                manual two-way <code className="font-mono text-text-primary text-xs">AQI ↔ Cigarettes</code>{' '}
                estimator via <code className="font-mono text-text-primary text-xs">PM2.5</code> breakpoint
                inversion.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="bg-surface-card border border-border-subtle rounded-xl p-4">
                  <span className="font-headline text-2xl font-bold text-primary tabular-nums block">
                    1.0
                  </span>
                  <span className="text-xs text-text-secondary mt-1 block">eq/day at 22 µg/m³</span>
                </div>
                <div className="bg-surface-card border border-border-subtle rounded-xl p-4">
                  <span className="font-headline text-2xl font-bold text-aqi-poor tabular-nums block">
                    1.33
                  </span>
                  <span className="text-xs text-text-secondary mt-1 block">eq for 8h at 88 µg/m³</span>
                </div>
                <div className="bg-surface-card border border-border-subtle rounded-xl p-4">
                  <span className="font-headline text-2xl font-bold text-aqi-severe tabular-nums block">
                    4.0
                  </span>
                  <span className="text-xs text-text-secondary mt-1 block">eq/day at 88 µg/m³</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8-Module Capability Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-semibold text-primary block mb-1">Complete Suite</span>
              <h2 className="font-headline text-3xl font-bold text-text-primary">
                Eight Purpose-Built Environmental Modules
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="inline-flex items-center gap-1.5 text-secondary hover:underline font-semibold text-sm cursor-pointer self-start md:self-auto"
            >
              <span>Enter Overview Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.route}
                  type="button"
                  onClick={() => onNavigate(mod.route)}
                  className="interactive-surface text-left bg-surface-card/75 dark:bg-surface-card/85 backdrop-blur-sm border border-border-subtle rounded-xl p-5 hover:border-primary flex flex-col gap-3 cursor-pointer"
                >
                  <Icon className={`w-6 h-6 ${mod.accent === 'primary' ? 'text-primary' : 'text-secondary'}`} />
                  <h3 className="font-headline text-base font-semibold text-text-primary">{mod.title}</h3>
                  <p className="text-xs text-text-secondary leading-relaxed">{mod.desc}</p>
                </button>
              );
            })}
          </div>
        </section>
        {/* About the Project */}
        <section className="border-t border-border-subtle bg-surface-secondary/45 dark:bg-surface-secondary/55 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 flex flex-col gap-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl flex flex-col gap-2">
                <span className="text-xs font-semibold text-secondary">About the Project</span>
                <h2 className="font-headline text-xl sm:text-2xl lg:text-3xl font-bold text-text-primary">
                  AirPulse – AI-Powered Air Quality Intelligence &amp; Cigarette Equivalence Calculator
                </h2>
                <p className="text-sm text-text-secondary leading-relaxed">
                  AirPulse combines live, keyless Open-Meteo (Copernicus CAMS) model-based air-quality
                  data with deterministic India CPCB and US EPA (2024) breakpoint calculations and the
                  Berkeley Earth PM2.5 cigarette-equivalent approximation—built to keep environmental
                  exposure transparent, verifiable, and easy to understand across any location worldwide.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start md:self-auto">
                <button
                  type="button"
                  onClick={() => onNavigate('methodology')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface-card border border-border-subtle hover:border-primary text-xs font-semibold text-text-primary whitespace-nowrap cursor-pointer transition-colors"
                >
                  <span>Read Methodology</span>
                  <ArrowRight className="w-3.5 h-3.5 text-primary" />
                </button>
                <a
                  href="https://github.com/bikram73/AirPulse"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-surface-card border border-border-subtle hover:border-secondary text-xs font-semibold text-text-primary whitespace-nowrap transition-colors"
                >
                  <span>GitHub</span>
                  <ExternalLink className="w-3.5 h-3.5 text-secondary" />
                </a>
              </div>
            </div>

            {/* Scientific Standards & Data Integrity */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-surface-card/80 dark:bg-surface-card/85 backdrop-blur-sm border border-border-subtle rounded-xl p-5 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 text-primary">
                  <Radio className="w-4 h-4 shrink-0" />
                  <h3 className="font-headline text-sm font-semibold text-text-primary">
                    Transparent Data Sources
                  </h3>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Powered by Open-Meteo (Copernicus CAMS: ~40–45 km global grid, ~11 km regional
                  European domain) with no API key required. Optional WAQI ground-station{' '}
                  <code className="font-mono text-text-primary">IAQI</code> readings are shown
                  separately with attribution and never fed into cigarette math.
                </p>
              </div>

              <div className="bg-surface-card/80 dark:bg-surface-card/85 backdrop-blur-sm border border-border-subtle rounded-xl p-5 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 text-secondary">
                  <Scale className="w-4 h-4 shrink-0" />
                  <h3 className="font-headline text-sm font-semibold text-text-primary">
                    Deterministic AQI Standards
                  </h3>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Computes India CPCB NAQI across 8 pollutants (with CO{' '}
                  <code className="font-mono text-text-primary">µg/m³ → mg/m³</code> conversion and
                  optional minimum-data check) and US EPA (2024) breakpoints with official truncation
                  rules and upper-range overflow flags.
                </p>
              </div>

              <div className="bg-surface-card/80 dark:bg-surface-card/85 backdrop-blur-sm border border-border-subtle rounded-xl p-5 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 text-primary">
                  <Database className="w-4 h-4 shrink-0" />
                  <h3 className="font-headline text-sm font-semibold text-text-primary">
                    Zero Fake Data Policy
                  </h3>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Missing upstream readings stay strictly <code className="font-mono text-text-primary">null</code>{' '}
                  and render as &ldquo;Unavailable&rdquo;—never turned into zero. Trend charts leave
                  visible gaps, and cumulative exposure excludes missing hours while reporting valid
                  vs. excluded counts.
                </p>
              </div>
            </div>

            {/* Technical, Privacy & Experience Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-surface-card/70 dark:bg-surface-card/75 border border-border-subtle rounded-xl p-4 flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <h4 className="font-headline text-xs font-semibold text-text-primary">
                    No Database or Login
                  </h4>
                  <p className="text-[11px] text-text-secondary leading-relaxed">
                    Stateless backend; theme, default standard, and saved coordinates stay in browser{' '}
                    <code className="font-mono text-text-primary">localStorage</code> only.
                  </p>
                </div>
              </div>

              <div className="bg-surface-card/70 dark:bg-surface-card/75 border border-border-subtle rounded-xl p-4 flex items-start gap-3">
                <Sparkles className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <h4 className="font-headline text-xs font-semibold text-text-primary">
                    Optional AI Summaries
                  </h4>
                  <p className="text-[11px] text-text-secondary leading-relaxed">
                    Plain-language explanations summarize validated metrics when a server-side Gemini
                    key is configured; core tools work fully without it.
                  </p>
                </div>
              </div>

              <div className="bg-surface-card/70 dark:bg-surface-card/75 border border-border-subtle rounded-xl p-4 flex items-start gap-3">
                <Smartphone className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <h4 className="font-headline text-xs font-semibold text-text-primary">
                    Responsive &amp; Theme-Aware
                  </h4>
                  <p className="text-[11px] text-text-secondary leading-relaxed">
                    Mobile, tablet, and desktop layouts with dark/light modes, adaptive favicons, and
                    an AQI-reactive background animation.
                  </p>
                </div>
              </div>

              <div className="bg-surface-card/70 dark:bg-surface-card/75 border border-border-subtle rounded-xl p-4 flex items-start gap-3">
                <BookOpen className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <h4 className="font-headline text-xs font-semibold text-text-primary">
                    Open Source · MIT License
                  </h4>
                  <p className="text-[11px] text-text-secondary leading-relaxed">
                    Built with React 19, TypeScript, Vite, Express, Recharts &amp; Tailwind CSS.{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('license')}
                      className="text-primary hover:underline font-medium cursor-pointer"
                    >
                      View license
                    </button>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Q&A Section */}
        <section
          aria-labelledby="faq-heading"
          className="border-t border-border-subtle"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-4 flex flex-col gap-3">
              <span className="text-xs font-semibold text-primary">Q&amp;A</span>
              <h2
                id="faq-heading"
                className="font-headline text-2xl sm:text-3xl font-bold text-text-primary leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Frequently Asked Questions
              </h2>
              <p className="text-sm text-text-secondary leading-relaxed">
                Quick answers about our data sources, AQI standards, cigarette-equivalence math, and privacy.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('methodology')}
                className="inline-flex items-center gap-1.5 text-secondary hover:underline font-semibold text-xs cursor-pointer self-start mt-1"
              >
                <span>Explore Full Methodology</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="lg:col-span-8 flex flex-col gap-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.q}
                    className={`rounded-xl border transition-colors backdrop-blur-sm ${
                      isOpen
                        ? 'bg-surface-card/90 border-primary/40'
                        : 'bg-surface-card/75 border-border-subtle hover:border-primary/30'
                    }`}
                  >
                    <button
                      type="button"
                      id={`faq-btn-${idx}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${idx}`}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="font-headline text-sm sm:text-[15px] font-semibold text-text-primary">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-text-secondary transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-primary' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div
                        id={`faq-panel-${idx}`}
                        role="region"
                        aria-labelledby={`faq-btn-${idx}`}
                        className="px-5 pb-4 pt-0 text-xs sm:text-sm text-text-secondary leading-relaxed border-t border-border-subtle/60"
                      >
                        <p className="pt-3">{item.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Attribution Footer */}
      <footer className="border-t border-border-subtle bg-surface-secondary/75 backdrop-blur-sm py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary">
          <p>
            Air quality data provided by{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
              Open-Meteo
            </a>
            , using{' '}
            <a href="https://atmosphere.copernicus.eu/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
              Copernicus Atmosphere Monitoring Service (CAMS)
            </a>{' '}
            data.
          </p>
          <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-end">
            <p className="text-text-muted">
              Educational particulate exposure comparison, not a medical equivalence to smoking.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('license')}
              className="text-primary hover:underline font-medium cursor-pointer shrink-0"
            >
              MIT License
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
