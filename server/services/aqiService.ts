import cpcbTableRaw from '../data/cpcb_breakpoints.json' with { type: 'json' };
import usEpaTableRaw from '../data/us_epa_breakpoints.json' with { type: 'json' };

type BreakpointRow = [cLo: number, cHi: number, iLo: number, iHi: number];

interface PollutantTableConfig {
  label: string;
  unit: string;
  averaging_period: string;
  divisor?: number;
  truncate_decimals?: number;
  breakpoints: BreakpointRow[];
}

interface BreakpointFile {
  standard: string;
  scale: { min: number; max: number };
  categories: Array<{ key: string; label: string; min: number; max: number }>;
  pollutants: Record<string, PollutantTableConfig>;
}

const cpcbTable = cpcbTableRaw as unknown as BreakpointFile;
const usEpaTable = usEpaTableRaw as unknown as BreakpointFile;

export type SupportedStandard = 'cpcb' | 'us_epa';

export interface PollutantInputMap {
  pm25?: number | null;
  pm10?: number | null;
  no2?: number | null;
  so2?: number | null;
  co?: number | null;
  o3?: number | null;
  nh3?: number | null;
  pb?: number | null;
}

export interface AqiAdvisory {
  general: string;
  sensitive: string;
  disclaimer: string;
}

export interface SubIndexDetail {
  key: string;
  label: string;
  concentration: number;
  unit: string;
  sub_index: number;
  exceeds_upper_breakpoint: boolean;
  averaging_period: string;
}

export interface StandardAqiOutput {
  standard: SupportedStandard;
  standard_label: string;
  status: 'calculated' | 'unavailable';
  aqi: number | null;
  category: string | null;
  category_key: string | null;
  dominant_pollutant: string | null;
  dominant_label: string | null;
  exceeds_upper_breakpoint: boolean;
  sub_indices: Record<string, number | null>;
  details: SubIndexDetail[];
  reason?: string;
  advisory: AqiAdvisory | null;
}

function truncateValue(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.trunc(val * factor) / factor;
}

export function getHealthAdvisory(
  categoryKey: string | null,
  standard: SupportedStandard | 'eaqi',
): AqiAdvisory | null {
  if (!categoryKey) return null;
  const disclaimer =
    'Educational environmental guidance only — not individualized medical advice.';

  if (standard === 'cpcb' || standard === 'eaqi') {
    switch (categoryKey) {
      case 'good':
        return {
          general: 'Air quality is considered good. Normal outdoor activities are generally appropriate.',
          sensitive: 'No special precautions are generally needed.',
          disclaimer,
        };
      case 'satisfactory':
        return {
          general: 'Generally acceptable, but unusually sensitive individuals may experience minor discomfort.',
          sensitive: 'Monitor for mild irritation during extended strenuous outdoor activity.',
          disclaimer,
        };
      case 'moderate':
        return {
          general: 'People with asthma, lung disease, children, and older adults should consider reducing prolonged outdoor exertion.',
          sensitive: 'Limit heavy outdoor exertion and keep necessary medication accessible.',
          disclaimer,
        };
      case 'poor':
        return {
          general: 'Prolonged outdoor exposure may cause discomfort. Consider limiting strenuous outdoor activities.',
          sensitive: 'Avoid prolonged outdoor exertion and consider wearing an N95/FFP2 mask near heavy traffic.',
          disclaimer,
        };
      case 'very-poor':
        return {
          general: 'Reduce prolonged outdoor exposure, especially for sensitive groups.',
          sensitive: 'Stay indoors in clean filtered air and avoid strenuous outdoor activity.',
          disclaimer,
        };
      case 'severe':
        return {
          general: 'Recommend avoiding strenuous outdoor activity and following local public-health guidance.',
          sensitive: 'Remain indoors with closed windows/air filtration and consult health authorities if symptoms occur.',
          disclaimer,
        };
      default:
        return null;
    }
  }

  // US EPA advisories
  switch (categoryKey) {
    case 'good':
      return {
        general: 'Air quality is satisfactory, and air pollution poses little or no risk.',
        sensitive: 'Ideal conditions for outdoor activities.',
        disclaimer,
      };
    case 'satisfactory':
      return {
        general: 'Air quality is acceptable. There may be a risk for people unusually sensitive to air pollution.',
        sensitive: 'Unusually sensitive people should consider reducing prolonged or heavy outdoor exertion.',
        disclaimer,
      };
    case 'moderate':
      return {
        general: 'Members of sensitive groups may experience health effects. The general public is less likely to be affected.',
        sensitive: 'People with heart or lung disease, older adults, and children should reduce prolonged outdoor exertion.',
        disclaimer,
      };
    case 'poor':
      return {
        general: 'Some members of the general public may experience health effects; sensitive groups may experience more serious effects.',
        sensitive: 'Avoid prolonged or heavy outdoor exertion. Everyone else should reduce it.',
        disclaimer,
      };
    case 'very-poor':
      return {
        general: 'Health alert: The risk of health effects is increased for everyone.',
        sensitive: 'Avoid all outdoor physical activity. Everyone else should avoid prolonged outdoor exertion.',
        disclaimer,
      };
    case 'severe':
      return {
        general: 'Health warning of emergency conditions: everyone is more likely to be affected.',
        sensitive: 'Remain indoors and follow local public-health advisories.',
        disclaimer,
      };
    default:
      return null;
  }
}

export function classifyAqiCategory(
  aqi: number | null,
  standard: SupportedStandard | 'eaqi',
): { key: string; label: string } | null {
  if (aqi === null || !Number.isFinite(aqi)) return null;
  if (standard === 'eaqi') {
    if (aqi <= 20) return { key: 'good', label: 'Good' };
    if (aqi <= 40) return { key: 'satisfactory', label: 'Fair' };
    if (aqi <= 60) return { key: 'moderate', label: 'Moderate' };
    if (aqi <= 80) return { key: 'poor', label: 'Poor' };
    if (aqi <= 100) return { key: 'very-poor', label: 'Very Poor' };
    return { key: 'severe', label: 'Extremely Poor' };
  }

  const table = standard === 'cpcb' ? cpcbTable : usEpaTable;
  for (const cat of table.categories) {
    if (aqi >= cat.min && aqi <= cat.max) {
      return { key: cat.key, label: cat.label };
    }
  }
  return aqi > 500 ? { key: 'severe', label: table.categories[table.categories.length - 1].label } : null;
}

/**
 * Computes a single pollutant sub-index via piecewise linear interpolation:
 * Ip = ((I_HI - I_LO) / (B_HI - B_LO)) * (Cp - B_LO) + I_LO
 */
export function computeSubIndex(
  rawConcentration: number,
  config: PollutantTableConfig,
): { subIndex: number; exceedsUpper: boolean } {
  let cp = config.divisor ? rawConcentration / config.divisor : rawConcentration;
  if (config.truncate_decimals !== undefined) {
    cp = truncateValue(cp, config.truncate_decimals);
  }

  const bps = config.breakpoints;
  for (let i = 0; i < bps.length; i++) {
    const [bLo, bHi, iLo, iHi] = bps[i];
    // Handle tiny gap between integer/decimal breakpoints by matching upper bound or next tier
    if (cp <= bHi) {
      const clampedC = Math.max(bLo, cp);
      const rawIp = ((iHi - iLo) / (bHi - bLo)) * (clampedC - bLo) + iLo;
      return { subIndex: Math.round(rawIp), exceedsUpper: false };
    }
  }

  // Above highest documented breakpoint: cap at upper AQI bound (500) and flag exceedsUpper
  const last = bps[bps.length - 1];
  return { subIndex: last[3], exceedsUpper: true };
}

/**
 * Calculates India CPCB or US EPA AQI using official pollutant-specific breakpoint tables.
 * When enforceCompleteness is true for CPCB, requires ≥3 valid pollutants including PM2.5 or PM10.
 * Never fabricates missing values or substitutes one standard for another.
 */
export function calculateStandardAqi(
  inputs: PollutantInputMap,
  standard: SupportedStandard,
  options?: { enforceCompleteness?: boolean },
): StandardAqiOutput {
  const table = standard === 'cpcb' ? cpcbTable : usEpaTable;
  const subIndices: Record<string, number | null> = {};
  const details: SubIndexDetail[] = [];

  for (const key of Object.keys(table.pollutants)) {
    const rawVal = inputs[key as keyof PollutantInputMap];
    if (rawVal === null || rawVal === undefined || !Number.isFinite(rawVal) || rawVal < 0) {
      subIndices[key] = null;
      continue;
    }
    const cfg = table.pollutants[key];
    const { subIndex, exceedsUpper } = computeSubIndex(rawVal, cfg);
    subIndices[key] = subIndex;
    details.push({
      key,
      label: cfg.label,
      concentration: rawVal,
      unit: cfg.unit,
      sub_index: subIndex,
      exceeds_upper_breakpoint: exceedsUpper,
      averaging_period: cfg.averaging_period,
    });
  }

  if (details.length === 0) {
    return {
      standard,
      standard_label: table.standard,
      status: 'unavailable',
      aqi: null,
      category: null,
      category_key: null,
      dominant_pollutant: null,
      dominant_label: null,
      exceeds_upper_breakpoint: false,
      sub_indices: subIndices,
      details: [],
      reason: 'Standard AQI calculation unavailable for this dataset (no valid pollutant measurements provided).',
      advisory: null,
    };
  }

  if (standard === 'cpcb' && options?.enforceCompleteness) {
    const hasParticulate = subIndices.pm25 !== null || subIndices.pm10 !== null;
    if (details.length < 3 || !hasParticulate) {
      return {
        standard,
        standard_label: table.standard,
        status: 'unavailable',
        aqi: null,
        category: null,
        category_key: null,
        dominant_pollutant: null,
        dominant_label: null,
        exceeds_upper_breakpoint: false,
        sub_indices: subIndices,
        details,
        reason:
          'Standard AQI calculation unavailable for this dataset. India CPCB requires at least 3 pollutants including PM2.5 or PM10.',
        advisory: null,
      };
    }
  }

  // Final AQI = max(all valid pollutant sub-indices)
  let dominant = details[0];
  for (const d of details) {
    if (d.sub_index > dominant.sub_index) {
      dominant = d;
    }
  }

  const cat = classifyAqiCategory(dominant.sub_index, standard);
  return {
    standard,
    standard_label: table.standard,
    status: 'calculated',
    aqi: dominant.sub_index,
    category: cat?.label ?? null,
    category_key: cat?.key ?? null,
    dominant_pollutant: dominant.key,
    dominant_label: dominant.label,
    exceeds_upper_breakpoint: dominant.exceeds_upper_breakpoint,
    sub_indices: subIndices,
    details,
    advisory: getHealthAdvisory(cat?.key ?? null, standard),
  };
}

export function getStandardLabel(standard: SupportedStandard): string {
  return standard === 'cpcb' ? cpcbTable.standard : usEpaTable.standard;
}

/**
 * Inverse piecewise linear interpolation on the official PM2.5 breakpoint table.
 * Estimates the equivalent PM2.5 concentration (µg/m³) assuming PM2.5 is the dominant pollutant.
 */
export function invertPm25FromAqi(
  rawAqi: number,
  standard: SupportedStandard,
):
  | {
      ok: true;
      pm25: number;
      breakpoint_used: BreakpointRow;
      category: string | null;
      category_key: string | null;
      standard_label: string;
    }
  | { ok: false; error: string } {
  if (!Number.isFinite(rawAqi)) {
    return { ok: false, error: 'AQI must be a valid number.' };
  }
  if (rawAqi < 0 || rawAqi > 500) {
    return { ok: false, error: 'AQI must be between 0 and 500.' };
  }

  const table = standard === 'cpcb' ? cpcbTable : usEpaTable;
  const bps = table.pollutants.pm25.breakpoints;

  let chosen = bps[bps.length - 1];
  for (const row of bps) {
    if (rawAqi <= row[3]) {
      chosen = row;
      break;
    }
  }

  const [bLo, bHi, iLo, iHi] = chosen;
  const clampedI = Math.max(iLo, Math.min(iHi, rawAqi));
  const rawPm = ((bHi - bLo) / (iHi - iLo)) * (clampedI - iLo) + bLo;
  const pm25 = Math.round(rawPm * 100) / 100;
  const cat = classifyAqiCategory(rawAqi, standard);

  return {
    ok: true,
    pm25,
    breakpoint_used: chosen,
    category: cat?.label ?? null,
    category_key: cat?.key ?? null,
    standard_label: table.standard,
  };
}

