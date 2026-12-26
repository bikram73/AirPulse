import { AqiCategoryMeta, AqiStandard } from '../types/airpulse';

interface AqiGaugeProps {
  value: number;
  category: AqiCategoryMeta;
  standard: AqiStandard;
}

export function AqiGauge({ value, category, standard }: AqiGaugeProps) {
  const max = standard === 'European AQI' ? 120 : 500;
  const clamped = Math.min(max, Math.max(0, value));
  const ratio = clamped / max;

  // Semicircle from left (20, 112) to right (200, 112), radius 90
  const r = 90;
  const arcLength = Math.PI * r;
  const dashOffset = arcLength * (1 - ratio);

  const labelText =
    standard === 'European AQI'
      ? 'European AQI (0–120)'
      : standard === 'India CPCB'
        ? 'India CPCB (0–500)'
        : 'US AQI (0–500)';

  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        viewBox="0 0 220 132"
        className="w-60 h-36 select-none"
        role="img"
        aria-label={`AQI Gauge showing ${value} ${category.label}`}
      >
        <path
          d="M 20 112 A 90 90 0 0 1 200 112"
          fill="none"
          className="stroke-border-subtle"
          strokeWidth="16"
          strokeLinecap="round"
        />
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
        <text
          x="110"
          y="96"
          textAnchor="middle"
          className="fill-text-primary font-headline tabular-nums"
          fontSize="44"
          fontWeight="700"
        >
          {value}
        </text>
        <text
          x="110"
          y="118"
          textAnchor="middle"
          className="fill-text-secondary font-body"
          fontSize="11.5"
        >
          {labelText}
        </text>
      </svg>
    </div>
  );
}
