import { useState } from 'react';
import { Clock } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AqiStandard, CityAirData } from '../types/airpulse';
import { getAqiCategory } from '../lib/aqi';

interface ForecastViewProps {
  city: CityAirData;
  standard: AqiStandard;
}

export function ForecastView({ city, standard }: ForecastViewProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const useCpcb = standard === 'India CPCB';

  const chartData = city.forecast.map((d) => ({
    name: d.shortDate,
    aqi: useCpcb ? d.aqiCpcb : d.aqiUs,
    pm25: d.pm25,
    pm10: d.pm10,
    cigarettes: d.cigarettes,
  }));

  const selectedDay = city.forecast[selectedIdx] ?? city.forecast[0];
  const selectedAqi = selectedDay ? (useCpcb ? selectedDay.aqiCpcb : selectedDay.aqiUs) : 0;
  const selectedCat = getAqiCategory(selectedAqi, standard === 'European AQI' ? 'US EPA' : standard);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-3xl font-bold text-text-primary">
            Air Quality Forecast
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Explore upcoming air-quality conditions for {city.fullName}.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning self-start">
          <Clock className="w-4 h-4" />
          Forecast – Not a confirmed measurement.
        </span>
      </div>

      {/* 6-Day Forecast Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {city.forecast.map((day, idx) => {
          const val = useCpcb ? day.aqiCpcb : day.aqiUs;
          const cat = getAqiCategory(val, standard === 'European AQI' ? 'US EPA' : standard);
          const isSelected = idx === selectedIdx;
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`text-left bg-surface-card border rounded-xl p-4 flex flex-col gap-2.5 transition-colors cursor-pointer ${
                isSelected ? 'border-primary ring-1 ring-primary/40' : `${cat.borderClass} hover:border-primary`
              }`}
            >
              <span className="text-xs font-semibold text-text-secondary">{day.dayLabel}</span>
              <p className={`font-headline text-3xl font-bold tabular-nums leading-none ${cat.textClass}`}>
                {val}
              </p>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold self-start ${cat.badgeClass}`}
              >
                {cat.label}
              </span>
              <div className="text-[11px] text-text-secondary tabular-nums">
                PM2.5: {day.pm25} µg/m³ · PM10: {day.pm10}
              </div>
              <div className="pt-2 border-t border-border-subtle text-xs text-primary font-headline font-semibold tabular-nums">
                {day.cigarettes.toFixed(1)} cigs/day (24h)
              </div>
            </button>
          );
        })}
      </section>

      {/* Forecast Chart */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-xl font-semibold text-text-primary">
              6-Day AQI & PM2.5 Outlook
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Cigarette estimates assume a constant 24-hour ambient concentration per day.
            </p>
          </div>
          <span className="text-xs font-medium text-text-muted">Open-Meteo CAMS Forecast</span>
        </div>

        <div className="w-full h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 20, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="var(--ap-border-subtle)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: 'var(--ap-text-muted)', fontSize: 12 }}
                axisLine={{ stroke: 'var(--ap-border-subtle)' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--ap-text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--ap-surface-elevated)',
                  border: '1px solid var(--ap-border-subtle)',
                  borderRadius: '10px',
                  color: 'var(--ap-text-primary)',
                  fontSize: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey="aqi"
                name={useCpcb ? 'India CPCB AQI' : 'US AQI'}
                stroke="#20D6A1"
                strokeWidth={3}
                dot={(props: { cx?: number; cy?: number; payload?: { aqi: number }; index?: number }) => {
                  if (props.cx === undefined || props.cy === undefined || !props.payload) return <g key={props.index} />;
                  const dotCat = getAqiCategory(
                    props.payload.aqi,
                    standard === 'European AQI' ? 'US EPA' : standard,
                  );
                  return (
                    <circle
                      key={props.index}
                      cx={props.cx}
                      cy={props.cy}
                      r={6}
                      fill={dotCat.colorHex}
                      stroke="var(--ap-surface-card)"
                      strokeWidth={2}
                    />
                  );
                }}
                activeDot={{ r: 8 }}
              />
              <Line
                type="monotone"
                dataKey="pm25"
                name="PM2.5 (µg/m³)"
                stroke="#42B8FF"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Selected Day Detail */}
      {selectedDay && (
        <section className={`bg-surface-card border ${selectedCat.borderClass} rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4`}>
          <div>
            <span className="text-xs font-medium text-text-muted block">
              Selected Forecast Day
            </span>
            <h3 className="font-headline text-xl font-semibold text-text-primary mt-0.5">
              {selectedDay.dayLabel} — {selectedCat.label} ({selectedAqi})
            </h3>
            <p className="text-xs text-text-secondary mt-1 max-w-2xl">
              {selectedCat.generalAdvice}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 shrink-0 text-xs tabular-nums">
            <div>
              <span className="text-text-muted block">O3</span>
              <strong className="font-headline text-base text-text-primary">
                {selectedDay.o3} µg/m³
              </strong>
            </div>
            <div>
              <span className="text-text-muted block">NO2</span>
              <strong className="font-headline text-base text-text-primary">
                {selectedDay.no2} µg/m³
              </strong>
            </div>
            <div>
              <span className="text-text-muted block">Est. Cigs</span>
              <strong className="font-headline text-base text-primary">
                {selectedDay.cigarettes.toFixed(1)}/d
              </strong>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
