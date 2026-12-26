# 🏗️ AirPulse — Architecture Document

This document describes the end-to-end system architecture, data flow, calculation pipeline, and dual deployment topology (local Express + Vite server and Netlify serverless Functions) for **AirPulse**.

---

## 1. High-Level Architecture

```text
┌────────────────────────────────────────────────────────────────────┐
│                        Browser (React 19 SPA)                      │
│  Landing · Overview · Explore · AQI Calc · Cigarette Calc · Compare│
│  Trends · Forecast · Methodology/Settings · localStorage Prefs     │
└───────────────────────────────┬────────────────────────────────────┘
                                │ fetch("/api/*")
                                ▼
┌────────────────────────────────────────────────────────────────────┐
│           Shared Express API Router (server/app.ts)                │
│  • Local Dev/Prod: server.ts (Express + Vite middleware / dist/)   │
│  • Netlify Prod:   netlify/functions/api.ts (serverless-http)      │
│  Validation · Security Headers · 100kb JSON Limit · Error Guards   │
└───────┬───────────────────┬──────────────────┬─────────────────────┘
        │                   │                  │
        ▼                   ▼                  ▼
┌───────────────┐  ┌─────────────────┐  ┌──────────────────────────┐
│ openMeteo     │  │ Deterministic   │  │ Optional Integrations    │
│ Service.ts    │  │ Math Engines    │  │ • waqiService.ts         │
│ • 5m AQ cache │  │ • aqiService.ts │  │   (WAQI_API_TOKEN)       │
│ • 15m Geo     │  │   CPCB & EPA    │  │ • aiService.ts           │
│ • 10s timeout │  │   JSON tables   │  │   (GEMINI_API_KEY)       │
│ • Null-safe   │  │ • cigarette     │  │ Disabled cleanly (503)   │
└───────┬───────┘  │   Service.ts    │  │ when unconfigured        │
        │          └─────────────────┘  └──────────────────────────┘
        ▼
  Open-Meteo HTTPS APIs (no key required)
  • geocoding-api.open-meteo.com/v1/search
  • air-quality-api.open-meteo.com/v1/air-quality
```

---

## 2. Calculation & Data Pipeline

1. **Request Validation (`server/utils/validators.ts`)**
   - Rejects out-of-range coordinates (`lat ∉ [-90, 90]`, `lon ∉ [-180, 180]`), short/empty queries, invalid day bounds, negative concentrations, and zero/negative durations with HTTP `400`.
2. **Live Data Ingestion (`server/services/openMeteoService.ts`)**
   - Checks bounded in-memory TTL cache (max 120 entries; 5 min air quality, 15 min geocoding).
   - Queries Open-Meteo over HTTPS with `AbortSignal.timeout(10000)`.
   - Normalizes upstream values via `parseNullableNumber()` so missing entries stay strictly `null`.
3. **Deterministic Calculations**
   - **AQI (`server/services/aqiService.ts`):** Statically imports `cpcb_breakpoints.json` and `us_epa_breakpoints.json` (so `esbuild` bundles them directly with no runtime disk reads). Applies unit divisors, decimal truncation, linear interpolation, upper-bound overflow flagging, and optional CPCB completeness validation.
   - **Cigarette Equivalence (`server/services/cigaretteService.ts`):** Uses `PM2.5` exclusively (`C = PM2.5 / 22`, `C_T = (PM2.5 × T) / (22 × 24)`, and null-excluding hourly summation).
4. **Client Rendering (`src/components/*`)**
   - Displays provider-reported `US AQI`, `European AQI`, and calculated `India CPCB` separately.
   - Renders missing values as `"Unavailable"` and plots charts with `connectNulls={false}`.
   - Syncs dark/light theme class on `<html>` and switches browser tab icons between `/favicon-dark.svg` and `/favicon-light.svg`.

---

## 3. Dual Deployment Topology

| Environment | Entry Point | API Routing | Frontend Serving |
|:---|:---|:---|:---|
| **Local Dev** | `tsx server.ts` | `/api/*` → Express router | Vite dev middleware |
| **Node Production** | `NODE_ENV=production npm start` | `/api/*` → Express router | `express.static('dist')` + SPA fallback |
| **Netlify Serverless** | `netlify/functions/api.ts` | `netlify.toml` redirects `/api/*` → `/.netlify/functions/api/:splat` | Netlify CDN (`dist/`) + SPA fallback |

The Netlify handler mounts `createApiRouter()` under `/.netlify/functions/api`, `/api`, and `/` so path forwarding works consistently across both Netlify production and `netlify dev`.

---

## 4. Stateless Design & Privacy

AirPulse uses **no database** and **no user authentication**. Browser `localStorage` stores only UI preferences (`theme`, `standard`, `provider`) and user-selected coordinate lists (`activeLocation`, `recentLocations`, `compareLocations`).
