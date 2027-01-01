# 📊 AirPulse — Technical Report

This report summarizes the scientific methodologies, implementation specifications, input validation rules, API contract, verification results, and operational constraints of **AirPulse**.

---

## 1. Scientific Methodologies

### 1.1 Berkeley Earth Cigarette-Equivalent Approximation
- **Reference:** `1 cigarette/day ≈ 22 µg/m³ PM2.5` over 24 hours.
- **Daily Formula:** `C = PM2.5 / 22` (rounded to 2 decimals for display).
- **Duration-Scaled Formula:** `C_T = (PM2.5 × T) / (22 × 24)` (computed to 4 decimal places; `T > 0`, max `744h`).
- **Cumulative Hourly Formula:** `C_cum = SUM(valid PM2.5_hourly × hoursPerReading) / (22 × 24)`. Missing (`null`, `undefined`, non-finite, negative) hours are **excluded** and counted separately — never replaced with `0`.
- **Two-Way Manual Converter:** `POST /api/calculate/aqi-cigarette-converter` inverts `PM2.5` sub-index breakpoints (`invertPm25FromAqi`) for India CPCB and US EPA (2024) to convert between `PM2.5` AQI and estimated cigarette-equivalents.
- **Constraint:** Equivalence is **never** derived from AQI indices or WAQI `IAQI` sub-index values (reverse AQI → cigarette conversion explicitly inverts single-pollutant `PM2.5` breakpoints with clear educational disclaimers).

### 1.2 India CPCB National Air Quality Index (NAQI)
- Source table: `server/data/cpcb_breakpoints.json`.
- Supported pollutants (**8**): `PM2.5`, `PM10`, `NO2`, `SO2`, `CO`, `O3`, `NH3`, `Pb`.
- **Unit Normalization:** CPCB defines `CO` in `mg/m³`; backend converts `µg/m³` inputs via `divisor: 1000`.
- **Completeness Rule:** When `enforce_completeness: true`, official CPCB calculation requires `≥ 3` valid pollutant sub-indices including **`PM2.5` or `PM10`**. Unmet datasets return `status: "unavailable"`, `aqi: null`, and a clear explanation.

### 1.3 US EPA AQI (2024 Updated PM2.5)
- Source table: `server/data/us_epa_breakpoints.json`.
- Uses the **2024 revised PM2.5 breakpoints** (`0.0–9.0 µg/m³ → 0–50`, `9.1–35.4 → 51–100`, etc.) with `truncate_decimals` applied before breakpoint lookup (`PM2.5`: 1 decimal; `PM10`, `NO2`, `SO2`: 0; `CO`: 1; `O3`: 3).
- Gas conversions at 25°C, 1 atm: `O3` (`÷ 1963` → ppm), `NO2` (`÷ 1.88` → ppb), `SO2` (`÷ 2.62` → ppb), `CO` (`÷ 1145` → ppm).

### 1.4 Sub-Index Formula & Overflow Handling
$$I_p = \frac{I_{\text{HI}} - I_{\text{LO}}}{B_{\text{HI}} - B_{\text{LO}}}(C_p - B_{\text{LO}}) + I_{\text{LO}}$$
- Final AQI is `max(valid sub-indices)`, retaining the dominant pollutant key and label.
- Concentrations above the highest documented breakpoint cap at `500` and set `exceeds_upper_breakpoint: true`.

---

## 2. Upstream API Specifications

- **Open-Meteo Geocoding:** `GET https://geocoding-api.open-meteo.com/v1/search?name={q}&count={n}&language=en&format=json`
- **Open-Meteo Air Quality:** `GET https://air-quality-api.open-meteo.com/v1/air-quality` with `current` and `hourly` variables: `pm2_5, pm10, carbon_monoxide, nitrogen_dioxide, sulphur_dioxide, ozone, us_aqi, european_aqi`, `timezone=auto`, `forecast_days=1..7` (default `5`), `past_days=0..30` (default `2`).
- **Timeouts & Caching:** 10-second `AbortSignal` timeout; bounded in-memory TTL cache (120 keys, 5-min AQ TTL, 15-min geocoding TTL).
- **Error Classification:** Timeouts return `504`, upstream `429` returns `429`, upstream/network/JSON errors return `502`, invalid inputs return `400`, and unconfigured optional providers (`WAQI`, `Gemini`) return `503`.

---

## 3. Input Validation Matrix

| Validator | Rule | Failure Status |
|:---|:---|:---:|
| `validateCoordinates` | Finite numbers, `lat ∈ [-90, 90]`, `lon ∈ [-180, 180]` | `400` |
| `validateSearchQuery` | String, trimmed length `2–100` | `400` |
| `validateDaysParam` | Integer within `[minDays, maxDays]` (`1–7` forecast, `1–30` history) | `400` |
| `validateNonNegativeNumber` | Finite number `≥ 0` | `400` |
| `validatePositiveNumber` | Finite number `> 0` (and `≤ 744` hours) | `400` |
| `parsePollutantInputMap` | Blank → `null`; otherwise finite number in `[0, 100000]` | `400` |

---

## 4. Verification Summary

| Check | Command | Result |
|:---|:---|:---|
| Automated unit + live API tests | `npm test` (`tsx --test tests/airpulse.test.ts`) | **28 / 28 passed (6 suites)** |
| TypeScript static check | `npm run lint` (`tsc --noEmit`) | **Clean (0 errors)** |
| Vite production build | `npm run build` | **Succeeded (`dist/` + favicons + assets)** |
| Netlify function bundle test | `esbuild` bundle + invoked `handler` on `/health` | **200 OK** |

---

## 5. Known Operational Constraints

- Atmospheric model values (Copernicus CAMS: **~40–45 km / 0.4°** global domain; **~11 km / 0.1°** regional European domain) differ from ground-level regulatory station readings and should never be labeled as official CPCB/EPA station measurements.
- Explore Locations uses an interactive pan/zoom **Leaflet** tile map (Esri Satellite with labels, Esri Terrain, OpenStreetMap Street, and Esri Dark/Light Gray Canvas Minimal) showing preset pins and click-anywhere Open-Meteo coordinate lookups rather than a live ground-station heatmap layer.
- Optional WAQI feed returns `IAQI` sub-indices rather than guaranteed raw `µg/m³` concentrations; AirPulse displays them separately (with source notice and attributions) without feeding them into cigarette-equivalence calculations.
- Optional Gemini summaries (`POST /api/ai/explain`, `gemini-helium` Interactions API) require a configured `GEMINI_API_KEY` with live model access; they strictly summarize validated JSON payloads already computed by the app and do not calculate AQI, invent missing pollutants, or provide medical diagnoses. Core features work without Gemini.
