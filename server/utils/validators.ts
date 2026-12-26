export interface ValidationError {
  valid: false;
  error: string;
}

export function validateCoordinates(
  rawLat: unknown,
  rawLon: unknown,
): { valid: true; latitude: number; longitude: number } | ValidationError {
  if (rawLat === undefined || rawLat === null || rawLat === '' || rawLon === undefined || rawLon === null || rawLon === '') {
    return { valid: false, error: 'Latitude and longitude are required.' };
  }
  const lat = Number(rawLat);
  const lon = Number(rawLon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { valid: false, error: 'Coordinates must be valid finite numbers.' };
  }
  if (lat < -90 || lat > 90) {
    return { valid: false, error: 'Latitude must be between -90 and 90.' };
  }
  if (lon < -180 || lon > 180) {
    return { valid: false, error: 'Longitude must be between -180 and 180.' };
  }
  return { valid: true, latitude: lat, longitude: lon };
}

export function validateSearchQuery(rawQuery: unknown): { valid: true; query: string } | ValidationError {
  if (typeof rawQuery !== 'string') {
    return { valid: false, error: 'Please enter a location name to search.' };
  }
  const q = rawQuery.trim();
  if (q.length === 0) {
    return { valid: false, error: 'Search query cannot be empty.' };
  }
  if (q.length < 2) {
    return { valid: false, error: 'Please enter at least 2 characters.' };
  }
  if (q.length > 100) {
    return { valid: false, error: 'Search query is too long.' };
  }
  return { valid: true, query: q };
}

export function validateDaysParam(
  rawDays: unknown,
  defaultDays: number,
  minDays: number,
  maxDays: number,
): { valid: true; days: number } | ValidationError {
  if (rawDays === undefined || rawDays === null || rawDays === '') {
    return { valid: true, days: defaultDays };
  }
  const n = Number(rawDays);
  if (!Number.isInteger(n) || n < minDays || n > maxDays) {
    return { valid: false, error: `Days must be an integer between ${minDays} and ${maxDays}.` };
  }
  return { valid: true, days: n };
}

export function parseNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export function validateNonNegativeNumber(
  raw: unknown,
  fieldLabel: string,
): { valid: true; value: number } | ValidationError {
  if (raw === null || raw === undefined || raw === '') {
    return { valid: false, error: `${fieldLabel} is required.` };
  }
  const n = Number(raw);
  if (!Number.isFinite(n)) {
    return { valid: false, error: `${fieldLabel} must be a valid number.` };
  }
  if (n < 0) {
    return { valid: false, error: `${fieldLabel} cannot be negative.` };
  }
  return { valid: true, value: n };
}

export function validatePositiveNumber(
  raw: unknown,
  fieldLabel: string,
  max?: number,
): { valid: true; value: number } | ValidationError {
  if (raw === null || raw === undefined || raw === '') {
    return { valid: false, error: `${fieldLabel} is required.` };
  }
  const n = Number(raw);
  if (!Number.isFinite(n)) {
    return { valid: false, error: `${fieldLabel} must be a valid number.` };
  }
  if (n <= 0) {
    return { valid: false, error: `${fieldLabel} must be greater than zero.` };
  }
  if (max !== undefined && n > max) {
    return { valid: false, error: `${fieldLabel} cannot exceed ${max}.` };
  }
  return { valid: true, value: n };
}
