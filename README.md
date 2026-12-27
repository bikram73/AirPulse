<div align="center">

# 🌍 AirPulse – AI-Powered Air Quality Intelligence & Cigarette Equivalence Calculator

**Breathe Smarter. Understand Your Air.**

Real-time global air-quality monitoring, deterministic **India CPCB NAQI** & **US EPA (2024)** calculations, interactive **PM2.5 cigarette-equivalence** modeling, historical trends, multi-day forecasts, and side-by-side city comparisons — powered by **Open-Meteo (Copernicus CAMS)** with **no API key required**.

<br />

[![Live Demo](https://img.shields.io/badge/Live_Demo-airpluse.netlify.app-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://airpluse.netlify.app/)
[![GitHub](https://img.shields.io/badge/GitHub-AirPulse-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/bikram73/AirPulse)
[![MIT License](https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge&logo=opensourceinitiative&logoColor=white)](./LICENSE)

<br /><br />

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Netlify Ready](https://img.shields.io/badge/Netlify-Ready-00C7B7?style=flat-square&logo=netlify&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-28_of_28_Passing-20D6A1?style=flat-square)
![Open-Meteo](https://img.shields.io/badge/Data-Open--Meteo%20CAMS-0EA5E9?style=flat-square)

</div>

---

# 📑 Table of Contents

<div align="center">

| **📖 Description** | **🚀 Section** |
|:---|:---:|
| <div align="center">**Explore the project overview, purpose, and core capabilities.** 👉</div> | <a href="#description"><img src="https://img.shields.io/badge/📖%20Description-4F46E5?style=for-the-badge" alt="Description" /></a> |
| <div align="center">**Explore all the features and functionalities of AirPulse.** 👉</div> | <a href="#features"><img src="https://img.shields.io/badge/✨%20Features-4F46E5?style=for-the-badge" alt="Features" /></a> |
| <div align="center">**Understand the technologies, frameworks, libraries, and programming languages used.** 👉</div> | <a href="#tech-stack"><img src="https://img.shields.io/badge/🛠️%20Tech%20Stack-0891B2?style=for-the-badge" alt="Tech Stack" /></a> |
| <div align="center">**Explore the project's folder and file organization.** 👉</div> | <a href="#file-structure"><img src="https://img.shields.io/badge/📂%20File%20Structure-10B981?style=for-the-badge" alt="File Structure" /></a> |
| <div align="center">**Follow the installation steps and local development setup.** 👉</div> | <a href="#installation"><img src="https://img.shields.io/badge/🚀%20Installation-F97316?style=for-the-badge" alt="Installation" /></a> |
| <div align="center">**Learn how to configure and integrate the Open-Meteo Air Quality and Geocoding APIs.** 👉</div> | <a href="#api-integration"><img src="https://img.shields.io/badge/🌐%20API%20Integration-0EA5E9?style=for-the-badge" alt="API Integration" /></a> |
| <div align="center">**Understand AQI calculation formulas, CPCB and US EPA standards, and pollutant sub-indices.** 👉</div> | <a href="#aqi-calculation"><img src="https://img.shields.io/badge/📊%20AQI%20Calculation-2563EB?style=for-the-badge" alt="AQI Calculation" /></a> |
| <div align="center">**Understand the PM2.5-based cigarette-equivalence formula and exposure calculations.** 👉</div> | <a href="#cigarette-equivalence"><img src="https://img.shields.io/badge/🚬%20Cigarette%20Equivalence-16A34A?style=for-the-badge" alt="Cigarette Equivalence" /></a> |
| <div align="center">**Explore global location search, city comparison, and geographical air-quality monitoring.** 👉</div> | <a href="#location-exploration"><img src="https://img.shields.io/badge/📍%20Location%20Exploration-0891B2?style=for-the-badge" alt="Location Exploration" /></a> |
| <div align="center">**Understand hourly pollution trends, historical data, and air-quality forecasts.** 👉</div> | <a href="#analytics-and-forecast"><img src="https://img.shields.io/badge/📈%20Analytics%20%26%20Forecast-F59E0B?style=for-the-badge" alt="Analytics and Forecast" /></a> |
| <div align="center">**Explore the available Express REST API endpoints and request/response examples.** 👉</div> | <a href="#api-documentation"><img src="https://img.shields.io/badge/🔗%20API%20Documentation-0EA5E9?style=for-the-badge" alt="API Documentation" /></a> |
| <div align="center">**Explore the complete system architecture, API workflow, calculation pipeline, and data flow.** 👉</div> | <a href="./ARCHITECTURE.md"><img src="https://img.shields.io/badge/🏗️%20Architecture%20Document-DC2626?style=for-the-badge" alt="Architecture Document" /></a> |
| <div align="center">**Review implementation details, scientific methodologies, API integration, validation, and technical specifications.** 👉</div> | <a href="./TECHNICAL_REPORT.md"><img src="https://img.shields.io/badge/📊%20Technical%20Report-2563EB?style=for-the-badge" alt="Technical Report" /></a> |
| <div align="center">**Understand automated testing, calculation validation, API testing, and quality assurance.** 👉</div> | <a href="#testing-and-quality-assurance"><img src="https://img.shields.io/badge/🧪%20Testing%20%26%20QA-9333EA?style=for-the-badge" alt="Testing and QA" /></a> |
| <div align="center">**Review application performance, API response handling, and optimization strategies.** 👉</div> | <a href="#performance"><img src="https://img.shields.io/badge/⚡%20Performance-F59E0B?style=for-the-badge" alt="Performance" /></a> |
| <div align="center">**Understand data privacy, security practices, and the database-free architecture.** 👉</div> | <a href="#security-and-privacy"><img src="https://img.shields.io/badge/🔒%20Security%20%26%20Privacy-0F766E?style=for-the-badge" alt="Security and Privacy" /></a> |
| <div align="center">**Explore scientific assumptions, API dependencies, data limitations, and known constraints.** 👉</div> | <a href="#limitations"><img src="https://img.shields.io/badge/⚠️%20Limitations-EF4444?style=for-the-badge" alt="Limitations" /></a> |
| <div align="center">**Review environmental data sources, scientific references, and API attribution.** 👉</div> | <a href="#references-and-data-sources"><img src="https://img.shields.io/badge/📚%20References%20%26%20Sources-7C3AED?style=for-the-badge" alt="References and Sources" /></a> |
| <div align="center">**Understand the educational purpose and scientific limitations of cigarette-equivalence calculations.** 👉</div> | <a href="#disclaimer"><img src="https://img.shields.io/badge/⚕️%20Disclaimer-EF4444?style=for-the-badge" alt="Disclaimer" /></a> |
| <div align="center">**Explore future improvements and planned project enhancements.** 👉</div> | <a href="#future-enhancements"><img src="https://img.shields.io/badge/🔮%20Future%20Enhancements-6366F1?style=for-the-badge" alt="Future Enhancements" /></a> |
| <div align="center">**View licensing information and project acknowledgements.** 👉</div> | <a href="#license-and-acknowledgements"><img src="https://img.shields.io/badge/📜%20License%20%26%20Acknowledgements-64748B?style=for-the-badge" alt="License and Acknowledgements" /></a> |
| <div align="center">**Read the full MIT License terms for this project.** 👉</div> | <a href="./LICENSE"><img src="https://img.shields.io/badge/⚖️%20MIT%20License-16A34A?style=for-the-badge" alt="MIT License" /></a> |

</div>

---

<a id="description"></a>
## 📖 Description

**AirPulse** is a full-stack environmental intelligence web application designed to make real-time air-quality metrics clear, scientifically transparent, and immediately actionable. Raw pollutant numbers like `88 µg/m³ PM2.5` can feel abstract — AirPulse pairs live atmospheric model data with **deterministic AQI calculation engines** and the **Berkeley Earth cigarette-equivalence rule of thumb** so anyone can understand relative particulate exposure at a glance.

### 🎯 Core Principles
- **Zero Fake Data:** Missing upstream values stay strictly `null` and render as `"Unavailable"` — never converted to `0`, and never fabricated on API errors.
- **Deterministic Calculations:** Both India CPCB NAQI and US EPA (2024) AQI sub-indices, as well as cigarette-equivalent figures, are computed deterministically on the backend using official breakpoint tables.
- **Clear Source Distinction:** Provider-reported **US AQI**, provider-reported **European AQI**, **calculated standard AQI**, **forecast predictions**, and optional **WAQI ground-station observations** are always displayed separately and clearly labeled.
- **No Database or Login Required:** Runs completely stateless on the server with browser `localStorage` used strictly for non-sensitive UI preferences (theme, default standard, recent coordinates, and comparison list).
- **Deploy Anywhere:** Works identically as a local Express + Vite app or on **Netlify** via an `esbuild`-bundled serverless Express function (`netlify/functions/api.ts`).

---

<a id="features"></a>
## ✨ Features

| Module | Emoji | Capabilities |
|:---|:---:|:---|
| **Landing Page** | 🏠 | Atmospheric hero, live location preview card, quick city search, preset jump buttons, signature equivalence showcase, 8-module overview, and **About the Project** band. |
| **Overview Dashboard** | 📊 | Separate **US AQI**, **European AQI**, and **Calculated India CPCB** displays, interactive AQI gauge, 6 core pollutant cards (`PM2.5`, `PM10`, `CO`, `NO2`, `SO2`, `O3`) with 24h percentage deltas, cigarette-equivalence card, recent 24H/48H trend chart, health guidance, optional WAQI station banner, and optional AI plain-language summary. |
| **Explore Locations** | 🧭 | Live Open-Meteo geocoding search across cities, towns, areas, states, and countries; custom equirectangular SVG world map (preset pins + active live AQI marker); quick-jump coordinates; **removable recent search chips**; one-click add/remove to comparison. |
| **AQI Calculator** | 🧮 | Supports all **8 India CPCB pollutants** (`PM2.5`, `PM10`, `NO2`, `SO2`, `CO`, `O3`, `NH3`, `Pb`) and **US EPA (2024)** standards; optional **Official Minimum Data Check** (`≥3` pollutants including `PM2.5` or `PM10`); automatic CO `µg/m³ → mg/m³` conversion; upper-breakpoint overflow flag; sub-index breakdown; Load Active City & Reset actions. |
| **Cigarette Calculator** | 🚬 | Four modes: **Constant Exposure** (`1h`, `4h`, `8h`, `12h`, `24h`, or custom duration), **Cumulative Hourly Exposure** (uses actual fetched hourly `PM2.5`, excludes missing hours rather than treating them as `0`), **AQI → Cigarettes**, and **Cigarettes → AQI** (two-way `PM2.5` breakpoint inversion for India CPCB & US EPA 2024). |
| **Compare Locations** | ⚖️ | Parallel live comparison of **2–5 locations** on unified units with side-by-side table, lowest/highest `PM2.5` callouts, grouped bar chart, per-city error isolation, and optional AI comparison summary. |
| **Air Quality Trends** | 📈 | Historical CAMS archive windows (**24H / 48H / 7D / 30D**), mean & peak `PM2.5`, valid vs. missing hour counts, multi-line pollutant/AQI progression chart, and hourly cigarette-equivalent area chart with `connectNulls={false}` so gaps remain visible. |
| **Multi-Day Forecast** | 🌤️ | Selectable **3 / 5 / 7-day** forecast outlook showing peak & average **US AQI**, **European AQI**, `PM2.5`, `PM10`, and 24-hour assumed-constant cigarette equivalence, clearly labeled as model predictions. |
| **Methodology & Settings** | ⚙️ | Complete scientific formula breakdown, default AQI standard switcher, **Dark / Light theme toggle** with dynamic **dark & light SVG tab favicons**, optional **WAQI provider toggle** (disabled gracefully if no server token is set), and Reset Defaults. |
| **Responsive Mobile UI** | 📱 | Slide-over mobile navigation drawer and fixed 4-tab bottom navigation bar (`Overview`, `Explore`, `Cigarette`, `Compare`). |

---

<a id="tech-stack"></a>
## 🛠️ Tech Stack

### 💻 Programming Languages
- **TypeScript** (`^7.0.2`) — End-to-end type safety across frontend, backend, serverless handler, and automated tests
- **HTML5 & CSS3** — Semantic markup and CSS custom properties for dual dark/light themes
- **JSON** — Official static breakpoint datasets (`cpcb_breakpoints.json`, `us_epa_breakpoints.json`)

### 🎨 Frontend
- **React 19** (`^19.0.1`) — Functional components & hooks
- **Vite 8** (`^8.3.0`) — Fast dev server & production bundler
- **Tailwind CSS 4** (`^4.3.3` via `@tailwindcss/vite`) — Utility-first styling with semantic dark/light theme tokens
- **Recharts 3** (`^3.11.3`) — Responsive line, area, and bar charts with `connectNulls={false}` missing-data integrity
- **Lucide React** (`^0.546.0`) — Consistent vector UI icons
- **Google Fonts** — `Space Grotesk` (headlines), `Inter` (body), `JetBrains Mono` (formulas & numeric readouts)

### ⚙️ Backend & Serverless
- **Node.js** (`>=20`, verified on `v22.24.0`)
- **Express 4** (`^4.21.2`) — REST API router, input validation, JSON body limits, and error guards
- **serverless-http** (`^4.0.0`) — Wraps the shared Express API router for **Netlify Functions**
- **tsx** (`^4.21.0`) — TypeScript execution for local server & `node:test` suite
- **esbuild** (`^0.25.0`) — Netlify function bundling
- **dotenv** (`^17.2.3`) — Local environment variable loading

### 🌐 External APIs & Optional Integrations
- **Open-Meteo Air Quality API** (Required, **no API key**) — Real-time, historical, and forecast CAMS atmospheric data
- **Open-Meteo Geocoding API** (Required, **no API key**) — Global city/town/state/country search
- **World Air Quality Index (WAQI) API** *(Optional, server-side `WAQI_API_TOKEN`)* — Nearest ground-station observations
- **Gemini API via `@google/genai`** *(Optional, server-side `GEMINI_API_KEY`)* — Plain-language summaries of validated metrics

---

<a id="file-structure"></a>
## 📂 File Structure

```text
AirPulse/
├── netlify/
│   └── functions/
│       └── api.ts                  # Netlify serverless handler wrapping shared Express router
├── public/
│   ├── favicon-dark.svg            # Dark-theme browser tab logo (#080D18)
│   └── favicon-light.svg           # Light-theme browser tab logo (#F4F7FB)
├── server/
│   ├── app.ts                      # Shared Express API router, middleware & error guards
│   ├── data/
│   │   ├── cpcb_breakpoints.json   # Official India CPCB NAQI tables (8 pollutants)
│   │   └── us_epa_breakpoints.json # Official US EPA AQI tables (2024 PM2.5 update)
│   ├── services/
│   │   ├── aiService.ts            # Optional server-side Gemini explanation service
│   │   ├── aqiService.ts           # Deterministic CPCB & US EPA sub-index engine
│   │   ├── cigaretteService.ts     # Berkeley Earth daily, duration & cumulative formulas
│   │   ├── openMeteoService.ts     # Open-Meteo API client, normalizer & 5-min TTL cache
│   │   └── waqiService.ts          # Optional WAQI ground-station feed service
│   └── utils/
│       └── validators.ts           # Coordinate, query, days & numeric input validators
├── src/
│   ├── assets/                     # Local generated atmospheric artwork (copied to dist/)
│   ├── components/
│   │   ├── AirPulseLogo.tsx        # Brand SVG mark (gradient ring + wave + pulse)
│   │   ├── AirQualityTrends.tsx    # 24H / 48H / 7D / 30D historical trends view
│   │   ├── AppShell.tsx            # Sidebar, sticky header, search, mobile nav & footer
│   │   ├── AqiCalculator.tsx       # 8-pollutant CPCB & US EPA manual calculator
│   │   ├── AqiGauge.tsx            # Null-safe semicircular SVG AQI gauge
│   │   ├── CigaretteCalculator.tsx # Constant-duration & cumulative hourly calculator
│   │   ├── CompareLocations.tsx    # 2–5 city live side-by-side comparison view
│   │   ├── ExploreLocations.tsx    # Geocoding search, SVG world map & recent chips
│   │   ├── ForecastView.tsx        # 3 / 5 / 7-day forecast cards & chart
│   │   ├── InteractiveAtmosphere.tsx # Theme-aware interactive canvas background
│   │   ├── LandingPage.tsx         # Marketing hero, live preview, modules & About band
│   │   ├── LicensePage.tsx         # In-app MIT License page (#license)
│   │   ├── MethodologySettings.tsx # Formulas, standards, theme & provider settings
│   │   └── OverviewDashboard.tsx   # Main AQI, pollutants, trend & guidance dashboard
│   ├── data/
│   │   └── quickLocations.ts       # Coordinate-only presets (zero hardcoded AQI values)
│   ├── lib/
│   │   ├── apiClient.ts            # Typed client wrapper for all /api/* endpoints
│   │   ├── aqi.ts                  # Frontend null-safe category, label & formatting helpers
│   │   └── assets.ts               # Asset URL mappings
│   ├── types/
│   │   └── airpulse.ts             # Shared TypeScript interfaces (null-safe metrics)
│   ├── App.tsx                     # Root state, live fetching, routing & favicon syncing
│   ├── index.css                   # Tailwind v4 imports & dark/light theme CSS variables
│   └── main.tsx                    # React entry point
├── tests/
│   └── airpulse.test.ts            # 28 automated unit & live Open-Meteo integration tests
├── .env.example                    # Optional server-side env var placeholders
├── ARCHITECTURE.md                 # System architecture & data-flow documentation
├── LICENSE                         # MIT License
├── TECHNICAL_REPORT.md             # Implementation & scientific methodology report
├── index.html                      # HTML shell with dual theme favicons & metadata
├── netlify.toml                    # Netlify build, esbuild bundler, redirects & headers
├── package.json                    # Scripts, dependencies & Node >=20 engine config
├── server.ts                       # Express entry point (Vite dev middleware / static prod)
├── tsconfig.json                   # TypeScript configuration
└── vite.config.ts                  # Vite plugins & asset copy config
```

---

<a id="installation"></a>
## 🚀 Installation

### ✅ Prerequisites
- **Node.js `>= 20`** (tested on `v22.24.0`)
- **npm** (or Bun)

### 1️⃣ Clone the Repository
```bash
git clone https://github.com/bikram73/AirPulse.git
cd AirPulse
```

### 2️⃣ Install Dependencies
```bash
npm install
```

### 3️⃣ Configure Environment Variables *(Optional)*
Copy `.env.example` to `.env` if you want to enable optional server-side features. **The app works completely without a `.env` file.**

```bash
cp .env.example .env
```

```env
# Optional: enables plain-language AI summaries on Overview & Compare views
GEMINI_API_KEY=""

# Optional: enables nearest ground-station AQI observations via WAQI
WAQI_API_TOKEN=""

# Optional: used for self-referential deployment URL
APP_URL=""
```

### 4️⃣ Run in Development Mode
Starts the Express server with Vite middleware on port **3000**:
```bash
npm run dev
```
Open **`http://localhost:3000`** in your browser.

### 5️⃣ Build & Run Production
```bash
npm run build
NODE_ENV=production npm start
```

### 6️⃣ Run Automated Tests & Type Check
```bash
npm test      # Runs 28 unit & live Open-Meteo tests (6 suites)
npm run lint  # Runs TypeScript type checking (tsc --noEmit)
```

### ☁️ Deploy to Netlify
**Live Deployment:** [https://airpluse.netlify.app/](https://airpluse.netlify.app/)

This repository includes `netlify.toml` and `netlify/functions/api.ts`:
1. Push the project to GitHub ([bikram73/AirPulse](https://github.com/bikram73/AirPulse)) and import it into **Netlify**.
2. Netlify automatically detects:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions`
   - **Node version:** `20`
3. No environment variables are required for Open-Meteo. Optionally add `GEMINI_API_KEY` or `WAQI_API_TOKEN` under **Site configuration → Environment variables** and redeploy.

---

<a id="api-integration"></a>
## 🌐 API Integration

AirPulse integrates two free, keyless **Open-Meteo** APIs through `/server/services/openMeteoService.ts`:

| Service | Endpoint | Purpose | Key Required? |
|:---|:---|:---|:---:|
| **Geocoding API** | `https://geocoding-api.open-meteo.com/v1/search` | Search cities, towns, areas, states & countries | **No** |
| **Air Quality API** | `https://air-quality-api.open-meteo.com/v1/air-quality` | Current, hourly historical (`past_days` 0–30) & forecast (`forecast_days` 1–7) | **No** |

### Variables Requested (`timezone=auto`)
- **Current & Hourly:** `pm2_5`, `pm10`, `carbon_monoxide`, `nitrogen_dioxide`, `sulphur_dioxide`, `ozone`, `us_aqi`, `european_aqi`
- **Units:** Preserved verbatim from upstream responses (`µg/m³` for pollutants)
- **Null Handling:** Any missing value is stored as `null` via `parseNullableNumber()` — never replaced with `0`

### 🛰️ Optional Ground-Station API (`WAQI_API_TOKEN`)
AirPulse uses two complementary data sources:
- **Open-Meteo (Primary):** Global model-based air quality, historical series, and forecasts *(no API key required)*.
- **WAQI (Secondary, Optional):** Nearest monitoring-station observations from the [World Air Quality Index API](https://aqicn.org/api/).

#### 1. Configure Your Token
Request a token from the [WAQI Data Platform](https://aqicn.org/data-platform/token/), then paste it into your local `.env` file (or under **Netlify → Site configuration → Environment variables**):

```env
WAQI_API_TOKEN=your_actual_token_here
```

> **Security Warning:** Do **not** share your token publicly or commit your `.env` file to GitHub. AirPulse reads `WAQI_API_TOKEN` strictly on the server side.

#### 2. Test Whether Your Token Works
Replace `YOUR_TOKEN` with your actual token and open or request:

```text
https://api.waqi.info/feed/bangalore/?token=YOUR_TOKEN
```

If successful, you will receive JSON containing the current **AQI**, **station information**, **timestamp**, and **available pollutant measurements**.

---

<a id="aqi-calculation"></a>
## 📊 AQI Calculation

Implemented deterministically in `/server/services/aqiService.ts` using static JSON breakpoint tables bundled directly into both Express and Netlify Functions.

### Piecewise Linear Interpolation Formula
$$I_p = \frac{I_{\text{HI}} - I_{\text{LO}}}{B_{\text{HI}} - B_{\text{LO}}}(C_p - B_{\text{LO}}) + I_{\text{LO}}$$

$$\text{AQI} = \max\left(I_{\text{PM2.5}},\, I_{\text{PM10}},\, I_{\text{NO2}},\, I_{\text{SO2}},\, I_{\text{CO}},\, I_{\text{O3}},\, I_{\text{NH3}},\, I_{\text{Pb}}\right)$$

### Supported Standards
- **India CPCB NAQI (`cpcb_breakpoints.json`)**
  - Covers **8 pollutants**: `PM2.5`, `PM10`, `NO2`, `SO2`, `CO` (auto-converted from `µg/m³` to `mg/m³` via divisor `1000`), `O3`, `NH3`, and `Pb`.
  - Categories: `Good (0–50)`, `Satisfactory (51–100)`, `Moderate (101–200)`, `Poor (201–300)`, `Very Poor (301–400)`, `Severe (401–500)`.
  - **Completeness check:** When enabled (`enforce_completeness: true`), requires **≥ 3 valid pollutants** including **`PM2.5` or `PM10`**; otherwise honestly returns `status: "unavailable"`.
- **US EPA AQI — 2024 Updated PM2.5 (`us_epa_breakpoints.json`)**
  - Reflects the **2024 PM2.5 Good threshold** (`0.0–9.0 µg/m³ → 0–50`) with official truncation rules (`truncate_decimals`) and gas unit conversions (`O3`, `NO2`, `SO2`, `CO`).
  - Categories: `Good (0–50)`, `Moderate (51–100)`, `Unhealthy for Sensitive Groups (101–150)`, `Unhealthy (151–200)`, `Very Unhealthy (201–300)`, `Hazardous (301–500)`.
- **Upper-Range Flag:** Concentrations exceeding the highest breakpoint cap at `500` and set `exceeds_upper_breakpoint: true`.

---

<a id="cigarette-equivalence"></a>
## 🚬 Cigarette Equivalence

Implemented in `/server/services/cigaretteService.ts` using the **Berkeley Earth** educational approximation (`22 µg/m³ PM2.5` over 24 hours ≈ `1 cigarette/day`). **Always derived from `PM2.5` — never from AQI.**

### Formulas
| Mode | Formula | Example |
|:---|:---|:---|
| **Daily (24h)** | $C = \dfrac{\text{PM2.5}}{22}$ | `88 / 22 = 4.00` eq/day |
| **Duration-Scaled** | $C_T = \dfrac{\text{PM2.5} \times T}{22 \times 24}$ | `(88 × 8) / (22 × 24) = 1.3333` eq |
| **Cumulative Hourly** | $C_{\text{cum}} = \dfrac{\sum \text{PM2.5}_{\text{valid}} \times \Delta t}{22 \times 24}$ | Missing `null` hours excluded (never treated as `0`) |

---

<a id="location-exploration"></a>
## 📍 Location Exploration

- **Global Autocomplete:** Debounced 300ms lookup hitting `GET /api/geocode?q=...` across cities, towns, areas, states, and countries.
- **Custom SVG World Map:** Crisp equirectangular SVG map marking preset coordinates without fabricating AQI badges; only the active fetched location displays live AQI. *(Not a tiled pan/zoom map — Leaflet/MapLibre tiles are planned under Future Enhancements.)*
- **Removable Recent Searches:** Saved strictly as coordinates in browser `localStorage` with one-click `×` removal.
- **Multi-City Comparison:** Compare **2–5 locations** in parallel (`POST /api/compare`) on normalized units (`US AQI`, `European AQI`, `PM2.5`, `PM10`, `Cigarettes/day`), with graceful per-location error isolation.

---

<a id="analytics-and-forecast"></a>
## 📈 Analytics and Forecast

- **Historical Trends (`/api/history`):** Selectable `24H` (`days=1`), `48H` (`days=2`), `7D` (`days=7`), and `30D` (`days=30`) windows from Open-Meteo's CAMS archive. Recharts plots use `connectNulls={false}` so missing hours remain visible gaps.
- **Forecast (`/api/forecast`):** Selectable `3`, `5` (default), or `7` days returning daily mean/max `PM2.5`, mean `PM10`, peak & average **US AQI** and **European AQI**, calculated CPCB snapshot estimate, and assumed-24h cigarette equivalence. Clearly labeled as model predictions.

---

<a id="api-documentation"></a>
## 🔗 API Documentation

All endpoints are served by the **Express** router (`server/app.ts`) under `/api/*` (proxied automatically to `/.netlify/functions/api/*` on Netlify).

| Method | Endpoint | Description |
|:---:|:---|:---|
| `GET` | `/api/health` | Service status & optional provider capabilities (`open_meteo`, `waqi`, `gemini`). |
| `GET` | `/api/geocode?q=Kolkata` | Geocoding autocomplete search (`count` 1–15). |
| `GET` | `/api/air-quality?latitude=12.97&longitude=77.59&forecast_days=5&past_days=2` | Normalized current, hourly, forecast, 24h deltas & calculated AQI snapshot. |
| `GET` | `/api/waqi?latitude=12.97&longitude=77.59` | Optional WAQI ground-station feed (`503` if `WAQI_API_TOKEN` not set). |
| `GET` | `/api/aqi?latitude=12.97&longitude=77.59&standard=cpcb` | Deterministic AQI from live coordinates (`cpcb` or `us_epa`). |
| `POST` | `/api/aqi` | Deterministic AQI from manual pollutant inputs with optional `enforce_completeness`. |
| `GET` | `/api/forecast?latitude=12.97&longitude=77.59&days=5` | Daily forecast summary (1–7 days). |
| `GET` | `/api/history?latitude=12.97&longitude=77.59&days=2` | Hourly historical archive series (1–30 days). |
| `POST` | `/api/calculate/cigarette-equivalent` | Constant-duration (`{ pm25, exposure_hours }`) or cumulative hourly (`{ hourly_pm25 }`) calculation. |
| `POST` | `/api/calculate/aqi-cigarette-converter` | Two-way manual converter between `PM2.5` AQI and estimated cigarette-equivalents (`aqi_to_cigarettes` / `cigarettes_to_aqi`). |
| `POST` | `/api/compare` | Parallel live comparison for 2–5 locations. |
| `POST` | `/api/ai/explain` | Optional plain-language summary of validated JSON data (`503` if `GEMINI_API_KEY` not set). |

### Example Requests & Responses

**Cigarette-Equivalent Calculation (`POST /api/calculate/cigarette-equivalent`)**
```bash
curl -X POST http://localhost:3000/api/calculate/cigarette-equivalent \
  -H "Content-Type: application/json" \
  -d '{"pm25": 88, "exposure_hours": 8}'
```
```json
{
  "mode": "duration",
  "pm25": 88,
  "exposure_hours": 8,
  "daily_equivalent": 4,
  "exposure_equivalent": 1.3333,
  "unit": "estimated cigarette-equivalents",
  "reference_pm25": 22,
  "formula_daily": "C = PM2.5 / 22",
  "formula_exposure": "C_T = (PM2.5 × T) / (22 × 24)"
}
```

**Manual CPCB AQI Completeness Check (`POST /api/aqi`)**
```json
{
  "standard": "cpcb",
  "status": "unavailable",
  "aqi": null,
  "sub_indices": { "pm25": 193, "pm10": null, "no2": null, "so2": null, "co": null, "o3": null, "nh3": null, "pb": null },
  "reason": "Standard AQI calculation unavailable for this dataset. India CPCB requires at least 3 pollutants including PM2.5 or PM10."
}
```

---

<a id="testing-and-quality-assurance"></a>
## 🧪 Testing and Quality Assurance

Run the automated suite using Node's built-in test runner via `tsx`:
```bash
npm test
```

Latest verified result: **28 / 28 passing (`6 suites`, `0 failed`)**:
- **Cigarette-Equivalent Suite (9 tests):** Exact validation of `22/24h = 1.00`, `44/24h = 2.00`, `88/24h = 4.00`, `88/8h = 1.3333`, `0/24h = 0`, rejection of negative `PM2.5` (`-10`), rejection of `0h` duration, cumulative exclusion of `null`/`undefined` hours, and all-missing input returning `null`.
- **India CPCB NAQI Suite (8 tests):** Boundary points (`30→50`, `60→100`, `90→200`, `120→300`, `250→400`, `380→500`), interpolation (`88→193`), dominant pollutant selection, CO `µg/m³ → mg/m³` conversion, `NH3` & `Pb` support, upper-range overflow flag, official `≥3` pollutant completeness enforcement, and all-null handling.
- **US EPA (2024) Suite (2 tests):** Updated `0.0–9.0 µg/m³` Good threshold, decimal truncation (`9.09→9.0→50`), and independent calculation vs. CPCB.
- **Validators & Null Preservation Suite (4 tests):** Coordinate bounds, query/days validation, `parseNullableNumber` keeping missing values `null`, and Open-Meteo normalizer preserving `null`s.
- **Live Open-Meteo Integration (1 test):** Real geocoding lookup for Bengaluru followed by live air-quality, hourly, and forecast payload checks.
- **Two-Way AQI ↔ Cigarette Converter Suite (4 tests):** Official India CPCB and US EPA (2024) `PM2.5` AQI boundary inversion, round-trip accuracy (`CPCB 193 ↔ ~87.95 µg/m³`), and rejection of out-of-range AQI values (`-5`, `600`).

Additional verification checks:
- `npm run lint` (`tsc --noEmit`) — Zero TypeScript errors
- `npm run build` (`vite build`) — Clean production bundle + assets & dual favicons copied to `dist/`
- Bundled Netlify function check (`esbuild` + simulated `GET /.netlify/functions/api/health`) — `200 OK`

---

<a id="performance"></a>
## ⚡ Performance

- **In-Memory TTL Cache:** `openMeteoService.ts` caches air-quality payloads for **5 minutes** and geocoding lookups for **15 minutes** (bounded at 120 entries) to reduce upstream calls and keep switching views snappy.
- **Parallel Comparison Requests:** `POST /api/compare` fetches 2–5 locations concurrently using `Promise.allSettled()`, isolating single-location errors without failing the entire matrix.
- **Debounced Geocoding:** Frontend search inputs debounce requests by **300ms** and require at least 2 characters.
- **Bundled Static Breakpoints:** JSON breakpoint tables are imported statically and bundled directly into serverless functions — zero disk I/O overhead per request.
- **Code Optimization:** Vite pre-bundles core React/icon dependencies and emits clean static assets for edge CDN delivery on Netlify.

---

<a id="security-and-privacy"></a>
## 🔒 Security and Privacy

- **Database-Free Architecture:** Zero user accounts, zero tracking cookies, zero backend database. Only non-sensitive preferences (`theme`, `standard`, `provider`, saved coordinate lists) live in browser `localStorage`.
- **Server-Side Secrets Only:** Optional `GEMINI_API_KEY` and `WAQI_API_TOKEN` are read strictly on the server/function — never exposed in client bundles and never prompted for in the UI.
- **Strict Input Validation:** All endpoints validate coordinate bounds (`lat ∈ [-90, 90]`, `lon ∈ [-180, 180]`), query lengths, integer day limits, numeric ranges, and JSON payload size (`100kb` cap).
- **Allowlisted Upstream Hosts & Timeouts:** Backend fetch calls target only hardcoded HTTPS API endpoints with **10-second `AbortSignal` timeouts** and safe user-facing errors (no stack traces or raw upstream details leaked).
- **Security Headers & Safe Rendering:** Express and Netlify serve `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: SAMEORIGIN`. React escapes all rendered text with zero `dangerouslySetInnerHTML`, `innerHTML`, or `eval`.

---

<a id="limitations"></a>
## ⚠️ Limitations

- **Model Estimates vs. Regulatory Stations:** Open-Meteo values derive from Copernicus CAMS atmospheric modeling — **~40–45 km (`0.4°`)** resolution for the **global** CAMS dataset, and **~11 km (`0.1°`)** for the **regional European** domain — **not** hyper-local official CPCB or EPA regulatory ground monitors.
- **Custom SVG Map:** Explore Locations renders a lightweight equirectangular SVG map with clickable presets and an active live-data pin rather than pan/zoom map tiles or pollution heatmaps.
- **Averaging Periods:** Snapshot calculations from hourly concentrations differ from official 24-hour / 8-hour rolling regulatory averages.
- **WAQI Unit Distinction:** Optional WAQI responses report sub-indices (`IAQI`) rather than guaranteed raw `µg/m³` concentrations, so WAQI sub-indices are shown separately in the UI and **not** fed into the cigarette-equivalence formula.
- **Optional Gemini AI Availability:** Plain-language explanations use the `gemini-helium` Interactions API and require a valid server-side `GEMINI_API_KEY` with model access. All core AirPulse features operate without it.
- **In-Memory Cache on Serverless:** Cold starts on serverless platforms (like Netlify Functions) reset the in-memory cache cleanly without affecting correctness.
- **Upstream Availability:** Live features depend on external Open-Meteo availability and rate limits; when unreachable, AirPulse shows retryable error states rather than fabricated readings.

---

<a id="references-and-data-sources"></a>
## 📚 References and Data Sources

- **Open-Meteo Air Quality API:** [https://open-meteo.com/en/docs/air-quality-api](https://open-meteo.com/en/docs/air-quality-api)
- **Open-Meteo Geocoding API:** [https://open-meteo.com/en/docs/geocoding-api](https://open-meteo.com/en/docs/geocoding-api)
- **Copernicus Atmosphere Monitoring Service (CAMS):** [https://atmosphere.copernicus.eu/](https://atmosphere.copernicus.eu/)
- **Berkeley Earth – Air Pollution and Cigarette Equivalence:** [https://berkeleyearth.org/air-pollution-and-cigarette-equivalence/](https://berkeleyearth.org/air-pollution-and-cigarette-equivalence/)
- **India CPCB – National Air Quality Index (NAQI):** [https://cpcb.nic.in/](https://cpcb.nic.in/)
- **US EPA – Air Quality Index (2024 Revised PM2.5 Standards):** [https://www.airnow.gov/aqi/](https://www.airnow.gov/aqi/)
- **World Air Quality Index (WAQI) *(optional)*:** [https://aqicn.org/api/](https://aqicn.org/api/)

> **Required Attribution:** Air quality data provided by **Open-Meteo**, using **Copernicus Atmosphere Monitoring Service (CAMS)** data.

---

<a id="disclaimer"></a>
## ⚕️ Disclaimer

> This cigarette-equivalent figure is an **approximate educational comparison** based on `PM2.5` exposure. It **does not mean** that air pollution and tobacco smoking are medically identical. Actual health effects depend on exposure duration, particle composition, individual susceptibility, and other environmental factors. All health advisories and optional AI plain-language summaries are for **educational environmental awareness only** and do **not** constitute medical diagnosis or individualized medical advice.

---

<a id="future-enhancements"></a>
## 🔮 Future Enhancements

- 🛰️ **Multi-Provider Station Blending:** Add optional OpenAQ and official CPCB station ingestion alongside CAMS model estimates.
- 🔔 **Exposure Threshold Alerts:** Browser notifications when `PM2.5` or AQI crosses user-selected thresholds.
- 📥 **CSV / JSON Export:** Download historical hourly series and multi-city comparison tables for offline analysis.
- 📱 **Installable PWA:** Offline shell caching and home-screen install support.
- 🌍 **Localization:** Multi-language UI and localized unit/region defaults.
- 🧭 **Interactive Tile Map:** Full pan/zoom vector map tiles (`Leaflet` / `MapLibre`) with live pollution heat-layer overlays.

---

<a id="license-and-acknowledgements"></a>
## 📜 License and Acknowledgements

- **GitHub Repository:** [https://github.com/bikram73/AirPulse](https://github.com/bikram73/AirPulse)
- **Live Deployment:** [https://airpluse.netlify.app/](https://airpluse.netlify.app/)
- **License:** Distributed under the **[MIT License](./LICENSE)** (also viewable in-app at [airpluse.netlify.app/#license](https://airpluse.netlify.app/#license)).
- **Acknowledgements:**
  - **Open-Meteo** & **ECMWF / Copernicus Atmosphere Monitoring Service (CAMS)** for open atmospheric data access.
  - **Berkeley Earth** for publishing the educational PM2.5-to-cigarette equivalence reference.
  - **Central Pollution Control Board (CPCB)** & **US Environmental Protection Agency (EPA)** for official AQI methodology and breakpoint standards.
  - **Recharts**, **Lucide**, **Tailwind CSS**, **React**, **Vite**, and **Express** open-source communities.

<div align="center">

Made with clarity, transparency, and real-time environmental data 🌍

</div>
