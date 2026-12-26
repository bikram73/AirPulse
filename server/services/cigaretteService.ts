import { validateNonNegativeNumber, validatePositiveNumber } from '../utils/validators';

export const BERKELEY_EARTH_REFERENCE_PM25 = 22;

export const CIGARETTE_DISCLAIMER =
  'This cigarette-equivalent figure is an approximate educational comparison based on PM2.5 exposure. It does not mean that air pollution and tobacco smoking are medically identical. Actual health effects depend on exposure duration, particle composition, individual susceptibility, and other environmental factors.';

export interface CigaretteCalculationResult {
  pm25: number;
  exposure_hours: number;
  daily_equivalent: number;
  exposure_equivalent: number;
  unit: string;
  reference_pm25: number;
  scientific_basis: string;
  formula_daily: string;
  formula_exposure: string;
  disclaimer: string;
}

export interface CumulativeCigaretteResult {
  total_hours_input: number;
  valid_hours: number;
  missing_hours: number;
  average_pm25: number | null;
  cumulative_equivalent: number | null;
  unit: string;
  reference_pm25: number;
  scientific_basis: string;
  disclaimer: string;
  warning?: string;
}

export function roundTo(value: number, decimals = 4): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Deterministic Berkeley Earth daily cigarette equivalence:
 * C = Average PM2.5 / 22
 */
export function calculateDailyCigarettes(pm25: number | null | undefined): number | null {
  if (pm25 === null || pm25 === undefined || !Number.isFinite(pm25) || pm25 < 0) {
    return null;
  }
  return roundTo(pm25 / BERKELEY_EARTH_REFERENCE_PM25, 2);
}

/**
 * Deterministic Berkeley Earth duration-scaled cigarette equivalence:
 * C_T = (PM2.5 * exposureHours) / (22 * 24)
 */
export function calculateCigaretteEquivalent(
  rawPm25: unknown,
  rawExposureHours: unknown,
): { ok: true; data: CigaretteCalculationResult } | { ok: false; error: string } {
  const pmCheck = validateNonNegativeNumber(rawPm25, 'PM2.5 concentration');
  if (!pmCheck.valid) return { ok: false, error: pmCheck.error };

  const hrCheck = validatePositiveNumber(rawExposureHours, 'Exposure duration (hours)', 744);
  if (!hrCheck.valid) return { ok: false, error: hrCheck.error };

  const pm25 = pmCheck.value;
  const hours = hrCheck.value;

  const dailyEq = pm25 / BERKELEY_EARTH_REFERENCE_PM25;
  const exposureEq = (pm25 * hours) / (BERKELEY_EARTH_REFERENCE_PM25 * 24);

  return {
    ok: true,
    data: {
      pm25,
      exposure_hours: hours,
      daily_equivalent: roundTo(dailyEq, 2),
      exposure_equivalent: roundTo(exposureEq, 4),
      unit: 'estimated cigarette-equivalents',
      reference_pm25: BERKELEY_EARTH_REFERENCE_PM25,
      scientific_basis: 'Berkeley Earth approximation (~22 µg/m³ PM2.5 over 24h ≈ 1 cigarette/day)',
      formula_daily: 'C = PM2.5 / 22',
      formula_exposure: 'C_T = (PM2.5 × T) / (22 × 24)',
      disclaimer: CIGARETTE_DISCLAIMER,
    },
  };
}

/**
 * Cumulative exposure using only actual non-null hourly PM2.5 observations.
 * Never treats missing (null) readings as zero.
 */
export function calculateCumulativeCigarettes(
  hourlyPm25: Array<number | null | undefined>,
  hoursPerReading = 1,
): CumulativeCigaretteResult {
  const validValues: number[] = [];
  let missingCount = 0;

  for (const v of hourlyPm25) {
    if (v === null || v === undefined || !Number.isFinite(v) || v < 0) {
      missingCount += 1;
    } else {
      validValues.push(v);
    }
  }

  if (validValues.length === 0) {
    return {
      total_hours_input: hourlyPm25.length,
      valid_hours: 0,
      missing_hours: missingCount,
      average_pm25: null,
      cumulative_equivalent: null,
      unit: 'estimated cigarette-equivalents',
      reference_pm25: BERKELEY_EARTH_REFERENCE_PM25,
      scientific_basis: 'Berkeley Earth approximation (hourly summation)',
      disclaimer: CIGARETTE_DISCLAIMER,
      warning: 'No valid PM2.5 readings were available to compute cumulative exposure.',
    };
  }

  const sumPm = validValues.reduce((acc, v) => acc + v, 0);
  const cumulative = (sumPm * hoursPerReading) / (BERKELEY_EARTH_REFERENCE_PM25 * 24);
  const avgPm = sumPm / validValues.length;

  return {
    total_hours_input: hourlyPm25.length,
    valid_hours: validValues.length,
    missing_hours: missingCount,
    average_pm25: roundTo(avgPm, 2),
    cumulative_equivalent: roundTo(cumulative, 4),
    unit: 'estimated cigarette-equivalents',
    reference_pm25: BERKELEY_EARTH_REFERENCE_PM25,
    scientific_basis: 'Berkeley Earth approximation: SUM(PM2.5_hourly × hours) / (22 × 24)',
    disclaimer: CIGARETTE_DISCLAIMER,
    warning:
      missingCount > 0
        ? `${missingCount} missing hour(s) were excluded rather than treated as zero.`
        : undefined,
  };
}
