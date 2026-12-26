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
} from 'lucide-react';
import { AppRoute, AqiStandard, CityAirData } from '../types/airpulse';
import { AIRPULSE_IMAGES } from '../lib/assets';
import { calculateCigarettes, getAqiCategory, getDisplayAqi } from '../lib/aqi';
import { AirPulseLogo } from './AirPulseLogo';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
  cities: CityAirData[];
  featuredCity: CityAirData;
  standard: AqiStandard;
  isDark: boolean;
  onToggleTheme: () => void;
  onQuickSearchCity: (query: string) => void;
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
    desc: 'Live AQI gauge, 6 pollutants, trend chart, and health guidance.',
    icon: LayoutDashboard,
    accent: 'primary',
  },
  {
    route: 'explore',
    title: 'Explore Locations',
    desc: 'Global city autocomplete and interactive dark AQI station map.',
    icon: Globe,
    accent: 'secondary',
  },
  {
    route: 'aqi-calculator',
    title: 'AQI Calculator',
    desc: 'Compute India CPCB or US EPA AQI with sub-index breakdowns.',
    icon: Calculator,
    accent: 'primary',
  },
  {
    route: 'cigarette-calculator',
    title: 'Cigarette Calculator',
    desc: 'PM2.5-to-cigarette equivalence by duration and city.',
    icon: FlaskConical,
    accent: 'secondary',
  },
  {
    route: 'compare',
    title: 'Compare Locations',
    desc: 'Side-by-side charts and high/low tables for 2–5 cities.',
    icon: ArrowLeftRight,
    accent: 'primary',
  },
  {
    route: 'trends',
    title: 'Air Quality Trends',
    desc: 'Hourly PM2.5, PM10, AQI, and exposure curves with tooltips.',
    icon: TrendingUp,
    accent: 'secondary',
  },
  {
    route: 'forecast',
    title: '6-Day Forecast',
    desc: 'Upcoming AQI outlook and projected 24-hour equivalence.',
    icon: CalendarDays,
    accent: 'primary',
  },
  {
    route: 'methodology',
    title: 'Methodology',
    desc: 'Open-Meteo CAMS docs, standards comparison, and disclaimers.',
    icon: BookOpen,
    accent: 'secondary',
  },
];

export function LandingPage({
  onNavigate,
  featuredCity,
  standard,
  isDark,
  onToggleTheme,
  onQuickSearchCity,
}: LandingPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const featAqi = getDisplayAqi(featuredCity, standard);
  const featCat = getAqiCategory(featAqi, standard);
  const featCigs = calculateCigarettes(featuredCity.pollutants.pm25, 24);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      onQuickSearchCity(searchTerm.trim());
    } else {
      onNavigate('overview');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-base text-text-primary">
      {/* Top Site Navigation — 3 clean zones */}
      <header className="sticky top-0 z-40 bg-surface-base/90 backdrop-blur-md border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-8">
          {/* Zone 1: Brand */}
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            <AirPulseLogo size={32} />
            <span className="font-headline text-lg font-bold text-text-primary tracking-tight whitespace-nowrap shrink-0">
              AirPulse
            </span>
          </button>

          {/* Zone 2: Nav Links */}
          <nav aria-label="Primary site navigation" className="hidden md:flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="text-sm font-medium text-text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="text-sm font-medium text-text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cigarette-calculator')}
              className="text-sm font-medium text-text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cigarette Calculator
            </button>
            <button
              type="button"
              onClick={() => onNavigate('compare')}
              className="text-sm font-medium text-text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Compare
            </button>
            <button
              type="button"
              onClick={() => onNavigate('methodology')}
              className="text-sm font-medium text-text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Methodology
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-card text-text-secondary border border-border-subtle hover:text-primary hover:border-primary transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Launch Dashboard</span>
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
              className="w-full h-full object-cover opacity-60 dark:opacity-55"
            />
            <div className="absolute inset-0 scrim-hero" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <p className="text-xs font-medium text-text-secondary tracking-wide">
                Open-Meteo CAMS Atmospheric Telemetry · US EPA & India CPCB Standards
              </p>

              <h1
                className="font-headline text-4xl sm:text-5xl lg:text-[56px] font-bold text-text-primary leading-[1.1] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Breathe Smarter. Understand Your Air.
              </h1>

              <p className="text-base sm:text-lg text-text-secondary max-w-xl leading-relaxed">
                Monitor real-time PM2.5, PM10, and trace gases across any city worldwide, compare
                US EPA and India CPCB standards, and translate particulate exposure into clear
                cigarette-equivalent metrics.
              </p>

              {/* Quick Search Bar */}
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
                    placeholder="Search city, area or country (e.g. Bengaluru)..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-surface-secondary text-text-primary placeholder:text-text-muted border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary hover:opacity-90 font-semibold text-sm whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Inspect Air</span>
                  <Activity className="w-4 h-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-6 pt-1 text-sm text-text-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-primary" /> 6 Core Pollutants
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-secondary" /> US & European AQI
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-primary" /> Berkeley Earth PM2.5 / 22
                </span>
              </div>
            </div>

            {/* Hero Right Preview Card */}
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
                      {featuredCity.name}, {featuredCity.country}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 ${featCat.textClass}`}
                  >
                    {featCat.label} · {standard === 'India CPCB' ? 'CPCB' : standard === 'European AQI' ? 'EAQI' : 'US AQI'} {featAqi}
                  </span>
                </div>

                <div className="relative z-10 grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-surface-secondary/85 border border-border-subtle p-4">
                    <span className="text-xs font-medium text-text-secondary block mb-1">
                      PM2.5 Concentration
                    </span>
                    <p className="font-headline text-3xl sm:text-4xl font-bold text-text-primary tabular-nums">
                      {featuredCity.pollutants.pm25.toFixed(0)}
                      <span className="text-xs text-text-secondary font-body font-normal ml-1">
                        µg/m³
                      </span>
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface-secondary/85 border border-primary/40 p-4">
                    <span className="text-xs font-medium text-primary block mb-1">
                      Cigarette Equivalent
                    </span>
                    <p className="font-headline text-3xl sm:text-4xl font-bold text-primary tabular-nums">
                      {featCigs.toFixed(1)}
                      <span className="text-xs text-text-secondary font-body font-normal ml-1">
                        / day
                      </span>
                    </p>
                  </div>
                </div>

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
                    Multi-City Telemetry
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
              <span className="text-xs font-semibold text-secondary">Signature Feature</span>
              <h2
                className="font-headline text-3xl font-bold text-text-primary leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Translate Invisible Particulate Matter into Intuitive Daily Context
              </h2>
              <p className="text-sm sm:text-base text-text-secondary leading-relaxed">
                Raw microgram-per-cubic-meter numbers can feel abstract. AirPulse applies the
                Berkeley Earth approximation (<code className="font-mono text-text-primary text-xs">PM2.5 / 22</code>)
                across custom exposure durations — 1 hour, 8-hour workday, or 24-hour ambient — to
                help you understand relative particulate burden.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="bg-surface-card border border-border-subtle rounded-xl p-4">
                  <span className="font-headline text-2xl font-bold text-aqi-good tabular-nums block">
                    0.5
                  </span>
                  <span className="text-xs text-text-secondary mt-1 block">cigs/day at 11 µg/m³</span>
                </div>
                <div className="bg-surface-card border border-border-subtle rounded-xl p-4">
                  <span className="font-headline text-2xl font-bold text-aqi-poor tabular-nums block">
                    4.0
                  </span>
                  <span className="text-xs text-text-secondary mt-1 block">cigs/day at 88 µg/m³</span>
                </div>
                <div className="bg-surface-card border border-border-subtle rounded-xl p-4">
                  <span className="font-headline text-2xl font-bold text-aqi-severe tabular-nums block">
                    9.1
                  </span>
                  <span className="text-xs text-text-secondary mt-1 block">cigs/day at 200 µg/m³</span>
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
                  className="text-left bg-surface-card border border-border-subtle rounded-xl p-5 hover:border-primary transition-colors flex flex-col gap-3 cursor-pointer"
                >
                  <Icon
                    className={`w-6 h-6 ${mod.accent === 'primary' ? 'text-primary' : 'text-secondary'}`}
                  />
                  <h3 className="font-headline text-base font-semibold text-text-primary">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-text-secondary leading-relaxed">{mod.desc}</p>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-subtle bg-surface-secondary py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary">
          <p>
            AirPulse · Powered by{' '}
            <a
              href="https://open-meteo.com/en/docs/air-quality-api"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline font-medium"
            >
              Open-Meteo Air Quality API
            </a>
          </p>
          <p className="text-text-muted">
            Educational particulate exposure comparison, not a medical equivalence to smoking.
          </p>
        </div>
      </footer>
    </div>
  );
}
