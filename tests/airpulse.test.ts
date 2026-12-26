import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateCigaretteEquivalent,
  calculateCumulativeCigarettes,
} from '../server/services/cigaretteService';
import { calculateStandardAqi, invertPm25FromAqi } from '../server/services/aqiService';
import {
  getAirQuality,
  normalizeAirQualityResponse,
  searchLocation,
} from '../server/services/openMeteoService';
import {
  parseNullableNumber,
  validateCoordinates,
  validateDaysParam,
  validateSearchQuery,
} from '../server/utils/validators';

describe('Cigarette-Equivalent Calculator (Berkeley Earth)', () => {
  it('22 µg/m³ for 24h equals 1.00 daily and 1.00 exposure equivalent', () => {
    const res = calculateCigaretteEquivalent(22, 24);
    assert.equal(res.ok, true);
    if (!res.ok) return;
    assert.equal(res.data.daily_equivalent, 1);
    assert.equal(res.data.exposure_equivalent, 1);
  });

  it('44 µg/m³ for 24h equals 2.00 daily and 2.00 exposure equivalent', () => {
    const res = calculateCigaretteEquivalent(44, 24);
    assert.equal(res.ok, true);
    if (!res.ok) return;
    assert.equal(res.data.daily_equivalent, 2);
    assert.equal(res.data.exposure_equivalent, 2);
  });

  it('88 µg/m³ for 24h equals 4.00 daily and 4.00 exposure equivalent', () => {
    const res = calculateCigaretteEquivalent(88, 24);
    assert.equal(res.ok, true);
    if (!res.ok) return;
    assert.equal(res.data.daily_equivalent, 4);
    assert.equal(res.data.exposure_equivalent, 4);
  });

  it('88 µg/m³ for 8h equals 1.3333 exposure equivalent', () => {
    const res = calculateCigaretteEquivalent(88, 8);
    assert.equal(res.ok, true);
    if (!res.ok) return;
    assert.equal(res.data.daily_equivalent, 4);
    assert.equal(res.data.exposure_equivalent, 1.3333);
  });

  it('0 µg/m³ for 24h equals 0', () => {
    const res = calculateCigaretteEquivalent(0, 24);
    assert.equal(res.ok, true);
    if (!res.ok) return;
    assert.equal(res.data.daily_equivalent, 0);
    assert.equal(res.data.exposure_equivalent, 0);
  });

  it('rejects negative PM2.5 (-10)', () => {
    const res = calculateCigaretteEquivalent(-10, 24);
    assert.equal(res.ok, false);
  });

  it('rejects zero exposure duration (0h)', () => {
    const res = calculateCigaretteEquivalent(88, 0);
    assert.equal(res.ok, false);
  });

  it('cumulative calculation excludes null hours rather than treating them as zero', () => {
    const res = calculateCumulativeCigarettes([22, null, 22, undefined, 22], 1);
    assert.equal(res.valid_hours, 3);
    assert.equal(res.missing_hours, 2);
    assert.equal(res.average_pm25, 22);
    assert.equal(res.cumulative_equivalent, 0.125); // 66 / (22 * 24) = 3 / 24 = 0.125
    assert.ok(res.warning && res.warning.includes('excluded'));
  });

  it('cumulative calculation returns null when all readings are missing', () => {
    const res = calculateCumulativeCigarettes([null, undefined], 1);
    assert.equal(res.valid_hours, 0);
    assert.equal(res.cumulative_equivalent, null);
    assert.equal(res.average_pm25, null);
  });
});

describe('India CPCB NAQI Calculation Engine', () => {
  it('matches official PM2.5 breakpoints', () => {
    assert.equal(calculateStandardAqi({ pm25: 30 }, 'cpcb').aqi, 50);
    assert.equal(calculateStandardAqi({ pm25: 60 }, 'cpcb').aqi, 100);
    assert.equal(calculateStandardAqi({ pm25: 90 }, 'cpcb').aqi, 200);
    assert.equal(calculateStandardAqi({ pm25: 120 }, 'cpcb').aqi, 300);
    assert.equal(calculateStandardAqi({ pm25: 250 }, 'cpcb').aqi, 400);
    assert.equal(calculateStandardAqi({ pm25: 380 }, 'cpcb').aqi, 500);
  });

  it('interpolates PM2.5 = 88 µg/m³ accurately', () => {
    const res = calculateStandardAqi({ pm25: 88 }, 'cpcb');
    assert.equal(res.status, 'calculated');
    assert.equal(res.aqi, 193);
    assert.equal(res.dominant_pollutant, 'pm25');
  });

  it('selects maximum pollutant sub-index as dominant', () => {
    const res = calculateStandardAqi({ pm25: 30, pm10: 350, no2: 40 }, 'cpcb');
    assert.equal(res.status, 'calculated');
    assert.equal(res.aqi, 300);
    assert.equal(res.dominant_pollutant, 'pm10');
  });

  it('converts CO from µg/m³ to mg/m³ for CPCB', () => {
    const res = calculateStandardAqi({ co: 1000 }, 'cpcb');
    assert.equal(res.sub_indices.co, 50);
  });

  it('supports NH3 and Pb pollutants', () => {
    const res = calculateStandardAqi({ nh3: 400, pb: 1.0 }, 'cpcb');
    assert.equal(res.sub_indices.nh3, 100);
    assert.equal(res.sub_indices.pb, 100);
  });

  it('flags concentrations exceeding the upper breakpoint', () => {
    const res = calculateStandardAqi({ pm25: 500 }, 'cpcb');
    assert.equal(res.aqi, 500);
    assert.equal(res.exceeds_upper_breakpoint, true);
  });

  it('enforces official minimum data requirement (>=3 pollutants including PM2.5 or PM10)', () => {
    const tooFew = calculateStandardAqi({ pm25: 50, no2: 30 }, 'cpcb', { enforceCompleteness: true });
    assert.equal(tooFew.status, 'unavailable');
    assert.equal(tooFew.aqi, null);

    const noPm = calculateStandardAqi({ no2: 40, so2: 40, o3: 50 }, 'cpcb', { enforceCompleteness: true });
    assert.equal(noPm.status, 'unavailable');
    assert.equal(noPm.aqi, null);

    const valid = calculateStandardAqi({ pm25: 50, no2: 40, so2: 40 }, 'cpcb', { enforceCompleteness: true });
    assert.equal(valid.status, 'calculated');
    assert.ok(valid.aqi !== null);
  });

  it('returns unavailable when all pollutants are null', () => {
    const res = calculateStandardAqi({ pm25: null, pm10: null }, 'cpcb');
    assert.equal(res.status, 'unavailable');
    assert.equal(res.aqi, null);
  });
});

describe('US EPA AQI (2024) Calculation Engine', () => {
  it('uses updated 2024 PM2.5 Good threshold (0.0–9.0 -> 0–50)', () => {
    assert.equal(calculateStandardAqi({ pm25: 9.0 }, 'us_epa').aqi, 50);
    assert.equal(calculateStandardAqi({ pm25: 9.09 }, 'us_epa').aqi, 50); // truncated to 9.0
    assert.equal(calculateStandardAqi({ pm25: 9.1 }, 'us_epa').aqi, 51);
    assert.equal(calculateStandardAqi({ pm25: 35.4 }, 'us_epa').aqi, 100);
  });

  it('calculates US EPA and India CPCB independently for the same PM2.5', () => {
    const cpcb = calculateStandardAqi({ pm25: 35.4 }, 'cpcb');
    const epa = calculateStandardAqi({ pm25: 35.4 }, 'us_epa');
    assert.notEqual(cpcb.aqi, epa.aqi);
    assert.equal(epa.aqi, 100);
  });
});

describe('Input Validators & Null Preservation', () => {
  it('validates coordinates safely', () => {
    assert.equal(validateCoordinates('12.9716', '77.5946').valid, true);
    assert.equal(validateCoordinates('95', '77').valid, false);
    assert.equal(validateCoordinates('12', '200').valid, false);
    assert.equal(validateCoordinates('abc', '77').valid, false);
    assert.equal(validateCoordinates('', '77').valid, false);
  });

  it('validates search queries and days parameters', () => {
    assert.equal(validateSearchQuery('Bengaluru').valid, true);
    assert.equal(validateSearchQuery('a').valid, false);
    assert.equal(validateSearchQuery('').valid, false);
    assert.equal(validateDaysParam(undefined, 5, 1, 7).valid, true);
    assert.equal(validateDaysParam('8', 5, 1, 7).valid, false);
    assert.equal(validateDaysParam('0', 5, 1, 7).valid, false);
  });

  it('parseNullableNumber keeps missing values as null (never 0)', () => {
    assert.equal(parseNullableNumber(null), null);
    assert.equal(parseNullableNumber(undefined), null);
    assert.equal(parseNullableNumber(''), null);
    assert.equal(parseNullableNumber('0'), 0);
    assert.equal(parseNullableNumber('12.5'), 12.5);
  });

  it('normalizer keeps null Open-Meteo values as null and leaves cigarettes null if PM2.5 missing', () => {
    const normalized = normalizeAirQualityResponse({
      latitude: 12.97,
      longitude: 77.59,
      timezone: 'Asia/Kolkata',
      current: {
        time: '2026-12-26T10:00',
        pm2_5: null,
        pm10: 42.5,
        carbon_monoxide: null,
        nitrogen_dioxide: 18,
        sulphur_dioxide: null,
        ozone: 60,
        us_aqi: null,
        european_aqi: 34,
      },
      hourly: {
        time: ['2026-12-26T10:00'],
        pm2_5: [null],
        pm10: [42.5],
        carbon_monoxide: [null],
        nitrogen_dioxide: [18],
        sulphur_dioxide: [null],
        ozone: [60],
        us_aqi: [null],
        european_aqi: [34],
      },
    });
    assert.equal(normalized.current.pm25, null);
    assert.equal(normalized.current.daily_cigarettes, null);
    assert.equal(normalized.current.us_aqi, null);
    assert.equal(normalized.current.european_aqi, 34);
    assert.equal(normalized.current.pm10, 42.5);
    assert.equal(normalized.hourly[0].pm25, null);
    assert.equal(normalized.hourly[0].cigarettes_hourly, null);
  });
});

describe('Live Open-Meteo Integration', () => {
  it('geocodes Bengaluru and fetches live air-quality data', async () => {
    const geos = await searchLocation('Bengaluru', 3);
    assert.ok(geos.length > 0, 'Expected at least one geocoding result for Bengaluru');
    const first = geos[0];
    assert.ok(Number.isFinite(first.latitude) && Number.isFinite(first.longitude));

    const aq = await getAirQuality(first.latitude, first.longitude, 5, 1);
    assert.equal(aq.source_type, 'model_estimate');
    assert.ok(aq.hourly.length > 0, 'Expected live hourly data');
    assert.ok(aq.forecast.length >= 1, 'Expected forecast days');
  });
});

describe('Two-Way AQI <-> Cigarette Converter (PM2.5 inversion)', () => {
  it('inverts official India CPCB PM2.5 AQI boundaries accurately', () => {
    const r50 = invertPm25FromAqi(50, 'cpcb');
    const r100 = invertPm25FromAqi(100, 'cpcb');
    const r500 = invertPm25FromAqi(500, 'cpcb');
    assert.equal(r50.ok, true);
    assert.equal(r100.ok, true);
    assert.equal(r500.ok, true);
    if (!r50.ok || !r100.ok || !r500.ok) return;
    assert.equal(r50.pm25, 30);
    assert.equal(r100.pm25, 60);
    assert.equal(r500.pm25, 380);
  });

  it('round-trips CPCB AQI 193 <-> ~87.95 µg/m³ PM2.5', () => {
    const inv = invertPm25FromAqi(193, 'cpcb');
    assert.equal(inv.ok, true);
    if (!inv.ok) return;
    assert.ok(Math.abs(inv.pm25 - 87.95) < 0.1, `Expected ~87.95, got ${inv.pm25}`);
    assert.equal(calculateStandardAqi({ pm25: Math.round(inv.pm25) }, 'cpcb').aqi, 193);
  });

  it('inverts official US EPA (2024) PM2.5 AQI boundaries accurately', () => {
    const r50 = invertPm25FromAqi(50, 'us_epa');
    const r100 = invertPm25FromAqi(100, 'us_epa');
    const r500 = invertPm25FromAqi(500, 'us_epa');
    assert.equal(r50.ok, true);
    assert.equal(r100.ok, true);
    assert.equal(r500.ok, true);
    if (!r50.ok || !r100.ok || !r500.ok) return;
    assert.equal(r50.pm25, 9.0);
    assert.equal(r100.pm25, 35.4);
    assert.equal(r500.pm25, 500.4);
  });

  it('rejects out-of-range AQI values (-5 and 600)', () => {
    assert.equal(invertPm25FromAqi(-5, 'cpcb').ok, false);
    assert.equal(invertPm25FromAqi(600, 'us_epa').ok, false);
  });
});

