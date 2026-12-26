import { AqiCategoryMeta, AqiStandard } from '../types/airpulse';

interface AqiGaugeProps {
  value: number | null | undefined;
  category: AqiCategoryMeta;
  standard: AqiStandard;
  sublabel?: string;
}

export function AqiGauge({ value, category, standard, sublabel }: AqiGaugeProps) {
  const isAvailable = value !== null && value !== undefined && Number.isFinite(value);
  const max = standard === 'European AQI' ? 120 : 500;
  const clamped = isAvailable ? Math.min(max, Math.max(0, value)) : 0;
  const ratio = clamped / max;

  // Semicircle from left (20, 112) to right (200, 112), radius 90
  const r = 90;
  const arcLength = Math.PI * r;
  const dashOffset = arcLength * (1 - ratio);

  const labelText =
    sublabel ??
    (standard === 'European AQI'
      ? 'European AQI (0–120)'
      : standard === 'India CPCB'
        ? 'India CPCB (0–500)'
        : 'US AQI (0–500)');

  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        viewBox="0 0 220 132"
        className="w-60 h-36 select-none"
        role="img"
        aria-label={isAvailable ? `AQI Gauge showing ${Math.round(value)} ${category.label}` : 'AQI Gauge unavailable'}
      >
        <path
          d="M 20 112 A 90 90 0 0 1 200 112"
          fill="none"
          className="stroke-border-subtle"
          strokeWidth="16"
          strokeLinecap="round"
        />
        {isAvailable && (
          <path
            d="M 20 112 A 90 90 0 0 1 200 112"
            fill="none"
            stroke={category.colorHex}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 520ms cubic-bezier(0.16, 1, 0.3, 1), stroke 240ms ease' }}
          />
        )}
        <text
          x="110"
          y="96"
          textAnchor="middle"
          className="fill-text-primary font-headline tabular-nums"
          fontSize={isAvailable ? '44' : '24'}
          fontWeight="700"
        >
          {isAvailable ? Math.round(value) : '—'}
        </text>
        <text
          x="110"
          y="118"
          textAnchor="middle"
          className="fill-text-secondary font-body"
          fontSize="11"
        >
          {labelText}
        </text>
      </svg>
    </div>
  );
}
