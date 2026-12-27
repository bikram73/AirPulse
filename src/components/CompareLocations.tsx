import { useEffect, useState } from 'react';
import { Plus, X, RefreshCw, Sparkles, AlertTriangle } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  AqiStandard,
  CompareResponse,
  GeoSearchResult,
  LocationRef,
} from '../types/airpulse';
import { QUICK_LOCATIONS } from '../data/quickLocations';
import { formatCigarettes, formatPollutantValue, formatTimestamp } from '../lib/aqi';
import { geocodeSearch, postAiExplain, postCompareLocations } from '../lib/apiClient';

interface CompareLocationsProps {
  compareLocations: LocationRef[];
  standard: AqiStandard;
  geminiAvailable: boolean;
  onAddLocation: (loc: LocationRef) => void;
  onRemoveLocation: (id: string) => void;
}

export function CompareLocations({
  compareLocations,
  standard,
  geminiAvailable,
  onAddLocation,
  onRemoveLocation,
}: CompareLocationsProps) {
  const [data, setData] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [geoResults, setGeoResults] = useState<GeoSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const loadComparison = async () => {
    if (compareLocations.length < 2) return;
    setLoading(true);
    setError(null);
    setAiSummary(null);
    try {
      const res = await postCompareLocations(compareLocations);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compare locations.');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComparison();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compareLocations]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setGeoResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    const t = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await geocodeSearch(trimmed);
        if (!cancelled) setGeoResults(res);
      } catch {
        if (!cancelled) setGeoResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [query]);

  const handleSummarize = async () => {
    if (!data) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const summary = await postAiExplain({
        mode: 'comparison',
        data: {
          standard,
          locations: data.locations.map((l) => ({
            name: l.name,
            country: l.country,
            status: l.status,
            us_aqi: l.current?.us_aqi ?? null,
            european_aqi: l.current?.european_aqi ?? null,
            pm25: l.current?.pm25 ?? null,
            pm10: l.current?.pm10 ?? null,
            daily_cigarettes: l.current?.daily_cigarettes ?? null,
          })),
        },
      });
      setAiSummary(summary.explanation);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate comparison summary.');
    } finally {
      setAiLoading(false);
    }
  };

  const okRows = (data?.locations ?? []).filter((l) => l.status === 'ok' && l.current);
  const chartData = okRows.map((l) => ({
    name: l.name,
    'US AQI': l.current?.us_aqi ?? null,
    'European AQI': l.current?.european_aqi ?? null,
    'PM2.5 (µg/m³)': l.current?.pm25 ?? null,
    'Cigarettes/day': l.current?.daily_cigarettes ?? null,
  }));

  const pm25Vals = okRows
    .map((l) => ({ name: l.name, val: l.current?.pm25 }))
    .filter((x): x is { name: string; val: number } => x.val !== null && x.val !== undefined);
  const lowestPm = pm25Vals.length ? pm25Vals.reduce((a, b) => (a.val < b.val ? a : b)) : null;
  const highestPm = pm25Vals.length ? pm25Vals.reduce((a, b) => (a.val > b.val ? a : b)) : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-text-primary">Compare Locations</h1>
          <p className="text-sm text-text-secondary mt-1">
            Side-by-side live Open-Meteo comparison (2–5 locations) on unified units and standards.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {geminiAvailable && okRows.length >= 2 && (
            <button
              type="button"
              onClick={handleSummarize}
              disabled={aiLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-secondary/15 text-secondary border border-secondary/30 hover:bg-secondary/25 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiLoading ? 'Summarizing...' : 'AI Summary'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadComparison}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-elevated border border-border-subtle hover:border-primary text-xs font-semibold text-text-primary cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-primary ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh All</span>
          </button>
        </div>
      </div>

      {/* Location Selector Bar */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {compareLocations.map((loc) => (
            <span
              key={loc.id}
              className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-lg bg-primary/15 border border-primary/40 text-xs font-semibold text-primary"
            >
              <span>{loc.name}, {loc.country}</span>
              <button
                type="button"
                aria-label={`Remove ${loc.name}`}
                onClick={() => onRemoveLocation(loc.id)}
                className="p-0.5 rounded hover:bg-surface-elevated cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>

        {compareLocations.length < 5 && (
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="relative flex-1">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Add another city to compare (e.g. Tokyo, Paris)..."
                className="w-full px-3.5 py-2.5 sm:py-2 rounded-lg bg-surface-secondary border border-border-subtle text-base sm:text-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none"
              />
              {query.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-11 bg-surface-elevated border border-border-subtle rounded-lg p-1.5 z-30 shadow-xl max-h-56 overflow-y-auto">
                  {searching && <div className="px-3 py-1.5 text-xs text-text-muted">Searching...</div>}
                  {!searching && geoResults.length === 0 && (
                    <div className="px-3 py-1.5 text-xs text-text-muted">No matching locations.</div>
                  )}
                  {geoResults.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setQuery('');
                        onAddLocation({
                          id: g.id,
                          name: g.name,
                          admin1: g.admin1 ?? null,
                          country: g.country,
                          latitude: g.latitude,
                          longitude: g.longitude,
                          timezone: g.timezone ?? null,
                        });
                      }}
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-surface-card text-xs text-text-primary flex items-center justify-between cursor-pointer"
                    >
                      <span>{g.name}{g.admin1 ? `, ${g.admin1}` : ''}, {g.country}</span>
                      <Plus className="w-3.5 h-3.5 text-primary" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_LOCATIONS.filter((q) => !compareLocations.some((c) => c.id === q.id))
                .slice(0, 3)
                .map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onAddLocation(q)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-secondary border border-border-subtle hover:border-primary text-xs text-text-secondary cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> {q.name}
                  </button>
                ))}
            </div>
          </div>
        )}
      </section>

      {(aiSummary || aiError) && (
        <article className="bg-surface-card border border-secondary/40 rounded-xl p-4 flex flex-col gap-1">
          <span className="text-xs font-semibold text-secondary">Plain-Language Comparison Summary</span>
          {aiError ? (
            <p className="text-xs text-warning">{aiError}</p>
          ) : (
            <p className="text-sm text-text-primary leading-relaxed">{aiSummary}</p>
          )}
        </article>
      )}

      {error && (
        <div className="bg-surface-card border border-warning/60 rounded-xl p-5 flex items-center gap-3 text-sm text-warning">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* High / Low Callouts */}
      {lowestPm && highestPm && okRows.length >= 2 && (
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-surface-card border border-aqi-good/40 rounded-xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-aqi-good font-semibold block">Lowest PM2.5</span>
              <span className="font-headline text-xl font-bold text-text-primary">{lowestPm.name}</span>
            </div>
            <span className="font-headline text-2xl font-bold text-aqi-good tabular-nums">
              {lowestPm.val.toFixed(1)} µg/m³
            </span>
          </div>
          <div className="bg-surface-card border border-aqi-poor/40 rounded-xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-aqi-poor font-semibold block">Highest PM2.5</span>
              <span className="font-headline text-xl font-bold text-text-primary">{highestPm.name}</span>
            </div>
            <span className="font-headline text-2xl font-bold text-aqi-poor tabular-nums">
              {highestPm.val.toFixed(1)} µg/m³
            </span>
          </div>
        </section>
      )}

      {/* Comparison Table */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl overflow-hidden">
        <div className="sm:hidden px-4 py-2 border-b border-border-subtle bg-surface-secondary/60 text-[11px] text-text-muted">
          Swipe horizontally to compare all metrics →
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm text-left">
            <thead className="bg-surface-secondary border-b border-border-subtle text-xs text-text-secondary">
              <tr>
                <th className="py-3.5 px-4 font-semibold sticky left-0 bg-surface-secondary z-10">Location</th>
                <th className="py-3.5 px-4 font-semibold">US AQI</th>
                <th className="py-3.5 px-4 font-semibold">European AQI</th>
                <th className="py-3.5 px-4 font-semibold">PM2.5 (µg/m³)</th>
                <th className="py-3.5 px-4 font-semibold">PM10 (µg/m³)</th>
                <th className="py-3.5 px-4 font-semibold">Est. Cigs/day</th>
                <th className="py-3.5 px-4 font-semibold">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {loading && !data ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-text-muted text-xs">
                    Fetching live comparison telemetry...
                  </td>
                </tr>
              ) : (
                (data?.locations ?? []).map((loc) => (
                  <tr key={loc.id} className="hover:bg-surface-secondary/50 transition-colors">
                    <td className="py-3.5 px-4 sticky left-0 bg-surface-card z-10">
                      <div className="font-semibold text-text-primary">{loc.name}</div>
                      <div className="text-[11px] text-text-muted">
                        {loc.country} · Open-Meteo CAMS
                      </div>
                    </td>
                    {loc.status === 'error' ? (
                      <td colSpan={6} className="py-3.5 px-4 text-xs text-warning">
                        {loc.error || 'Unavailable'}
                      </td>
                    ) : (
                      <>
                        <td className="py-3.5 px-4 font-headline font-semibold tabular-nums">
                          {loc.current?.us_aqi ?? 'Unavailable'}
                        </td>
                        <td className="py-3.5 px-4 font-headline font-semibold tabular-nums">
                          {loc.current?.european_aqi ?? 'Unavailable'}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          {formatPollutantValue(loc.current?.pm25, 1)}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          {formatPollutantValue(loc.current?.pm10, 1)}
                        </td>
                        <td className="py-3.5 px-4 font-headline font-bold text-primary tabular-nums">
                          {formatCigarettes(loc.current?.daily_cigarettes, 2)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-text-muted tabular-nums">
                          {formatTimestamp(loc.updated_at)}
                        </td>
                      </>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bar Chart */}
      {chartData.length > 0 && (
        <section className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
          <h2 className="font-headline text-lg font-semibold text-text-primary">
            Visual Comparison Chart
          </h2>
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="var(--ap-border-subtle)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--ap-text-muted)', fontSize: 12 }} axisLine={{ stroke: 'var(--ap-border-subtle)' }} tickLine={false} />
                <YAxis tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--ap-surface-elevated)',
                    border: '1px solid var(--ap-border-subtle)',
                    borderRadius: '10px',
                    color: 'var(--ap-text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="US AQI" fill="#FF944D" radius={[6, 6, 0, 0]} />
                <Bar dataKey="European AQI" fill="#A78BFA" radius={[6, 6, 0, 0]} />
                <Bar dataKey="PM2.5 (µg/m³)" fill="#20D6A1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
}
