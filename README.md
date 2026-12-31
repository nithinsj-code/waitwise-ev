<p align="center">
  <img src="public/logo.png" alt="WaitWise EV Logo" width="112" height="112" />
</p>

<h1 align="center">WaitWise EV</h1>

<p align="center">
  Estimate the <strong>expected wait at an EV charging station before you arrive</strong> — built for electric scooter and EV riders across Tamil Nadu.
</p>

> **Important:** Station locations include **2,631 real Tamil Nadu stations** from the open [EV Charge India dataset](https://github.com/reclaimchennai/india-ev-charging-dataset) (ODbL v1.0) plus 2 reference test stations (**A** & **B**). However, **all wait times, occupancy, and queues are simulated estimates, not live** data. Edits and logs persist locally in the browser (`localStorage`).

---

## Core Workflow

1. **Enter ride details:** Current battery %, target %, and starting location (city/area preset, map click, or draggable pin).
2. **Filter stations:** Narrow results by **Vehicle type** (`All`, `Scooter`, `Car`) and **Brand / operator** (with live counts).
3. **See reachable stations:** Stations outside the rider's safe reach are automatically separated and marked out of reach.
4. **Compare & choose the lowest total:** Stations are ranked by `travel time + arrival wait + charging time`.
5. **Inspect & time the session:** Open any station's detail view to inspect the port-by-port queue timeline, run the **Start charging** countdown with an in-app completion alert, and log your actual wait.

---

## Features

- **Rider View**
  - Left panel with battery %, target %, starting location presets (Coimbatore areas plus Tiruppur, Erode, Salem, Chennai, Madurai, and Tiruchirappalli), safe reach summary, **Vehicle type** & **Brand** filters, and editable scooter/trip assumptions.
  - Interactive **Leaflet + OpenStreetMap** map using canvas rendering (`preferCanvas: true`) for smooth display of 2,600+ stations, complete with a safe reach circle (`reach / 1.3`), dashed approximate route line to the selected station, and color-coded markers (**green** for low wait ≤ 10 min, **orange** for longer wait > 10 min, **grey** for out of reach).
  - Ranked station list displaying `2W` / `4W` / `2W & 4W` and brand tags, progressive loading (*Show more*), and an explicit empty state when nothing is reachable.
  - Station detail modal explaining every calculation step, full port and queue timeline, **Start charging** countdown timer with in-app completion alert, and quick actual-wait logging.

- **Simulation Panel**
  - Edit global riding speed, unplug delay, default battery capacity (kWh), and 100% range.
  - Searchable station editor (by city, brand, or name) to add/delete stations, adjust charger power (kW), switch ports between free and occupied, and manage each plugged-in or queued vehicle's battery % and target %.
  - Interactive **Estimated Wait by Time of Day** bar chart driven by editable sample hourly arrival rates (6 AM–10 PM).
  - One-click reset to restore default dataset and settings.

- **Wait Logs & CSV Export**
  - Record actual wait times against the simulated wait on arrival from either the **Wait Logs** tab or inside any station's detail modal.
  - View summary averages for estimated wait, actual wait, and variance (`actual − estimated`).
  - Export all recorded entries to CSV (`waitwise-ev-logs-YYYY-MM-DD.csv`).

---

## Station Dataset Breakdown

`src/data/stations.json` bundles **2,633 stations** total:

| Category | Count | Details |
| --- | --- | --- |
| **Scooter (`2W`)** | `715` | Ather, Bolt.Earth, Ola Electric, Vida, and low-kW AC points |
| **Car (`4W`)** | `1,537` | ChargeZone, Zeon Charging, Statiq, HPCL eCharge, eDrive BPCL, Tata Power, etc. |
| **Both (`2W & 4W`)** | `381` | Stations listing both AC and DC connectors |

Simulated occupancy is calibrated with realistic EV battery sizes (`3 kWh` for scooters, `12 kWh` for mid AC, `40 kWh` for fast DC car chargers) so wait times show a balanced mix of free ports, short waits, and busy queues across each city.

---

## Calculation Model

All formulas and queue simulation logic live in [src/lib/calculations.ts](src/lib/calculations.ts) as pure, testable functions.

### Default Parameters

| Parameter | Default | Editable |
| --- | --- | --- |
| Battery capacity | `3 kWh` | Yes |
| Charger power | `1.8 kW` | Yes (per station) |
| Range at 100% | `100 km` | Yes |
| Riding speed | `25 km/h` | Yes |
| Unplug delay | `0 min` | Yes |
| Reach safety factor | `0.8` | Constant |
| Road distance factor | `1.3` | Constant |

### Formulas

- **Safe reach (km):** `range at 100% × (battery % / 100) × 0.8`
- **Reach circle radius (km):** `safe reach / 1.3`
- **Road distance (km):** `straight-line distance × 1.3` *(approximate)*
- **Travel minutes:** `(road distance / speed) × 60`
- **Charging minutes:** `kWh × (target % − current %) / 100 / kW × 60` *(linear assumption)*
- **Queue simulation:** Simulates every port individually alongside a FIFO queue. Each queued vehicle takes the first port to become free, with the unplug delay added after each session finishes.
- **Wait on arrival:** `max(0, wait now − travel minutes)` *(clamped so it is never negative)*

### Reference Test Case (Defaults, Coimbatore Centre)

| Station | Road Distance | Ports | Plugged-in Scooter | Wait Now | Travel Time | Wait on Arrival |
| --- | --- | --- | --- | --- | --- | --- |
| **A** (Gandhipuram) | `3 km` (direct) | 1 | `30% → 70%` | **40 min** | `7.2 min` | **32.8 min** |
| **B** (RS Puram) | `5 km` (direct) | 1 | `70% → 80%` | **10 min** | `12 min` | **0 min** |

---

## Architecture & Project Structure

The app runs entirely in the browser with no backend, authentication, or paid APIs.

```text
public/
└── logo.png                 # Header & README logo (white & green theme)
src/
├── app/
│   ├── apple-icon.png       # Mobile/bookmark icon
│   ├── globals.css          # Tailwind and Leaflet base styles
│   ├── icon.png             # Browser favicon
│   ├── layout.tsx           # Root layout and page metadata
│   └── page.tsx             # Entry route
├── components/
│   ├── RiderInputs.tsx      # Battery, target, location, vehicle/brand filters, assumptions
│   ├── StationMap.tsx       # Leaflet canvas map, reach circle, dashed route, markers
│   ├── StationList.tsx      # Ranked reachable & out-of-reach list with Show more
│   ├── StationDetail.tsx    # Calculation breakdown, timeline, countdown, quick log
│   ├── SimulationPanel.tsx  # Searchable station/port/queue editor & time-of-day chart
│   ├── WaitLogPanel.tsx     # Actual vs. estimated wait logger and CSV export
│   └── WaitWiseApp.tsx      # Client state orchestration, filtering & localStorage sync
├── data/
│   ├── stations.json        # 2,631 Tamil Nadu EV stations + reference Stations A & B
│   └── hourlyArrivals.json  # Default hourly arrival rates (6 AM–10 PM)
└── lib/
    ├── calculations.ts      # Pure EV formulas, queue simulator, CSV formatter
    ├── storage.ts           # localStorage read/write helpers & city presets
    ├── types.ts             # TypeScript domain models
    └── __tests__/
        └── calculations.test.ts
```

### Tech Stack

- **Next.js 15** (App Router), **React 19**, **TypeScript**
- **Tailwind CSS**
- **Leaflet** (`preferCanvas: true`) with **OpenStreetMap** tiles
- **Lucide React** icons
- **Node.js test runner** (`node:test`) for unit tests

---

## Getting Started

```bash
# Install dependencies
npm install

# Start local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run the local development server |
| `npm test` | Run unit tests (12 tests covering formulas, Station A/B, free port, queue, unreachable, CSV) |
| `npm run build` | Build the production bundle and verify types |
| `npm start` | Serve the production build locally |

---

## Data Attribution

Station locations and operator metadata for Tamil Nadu are filtered from the **EV Charge India dataset** ([ev.reclaim.city](https://ev.reclaim.city) / [reclaimchennai/india-ev-charging-dataset](https://github.com/reclaimchennai/india-ev-charging-dataset)), made available under the **Open Database License (ODbL) v1.0**.

Incorporates data from MG eHUB, BESCOM EV Mithra, ChargeZone, Kia/Numocity, Ather Grid, chargeMOD, Electriva, Relux Electric, Bolt.Earth, OpenChargeMap, OpenStreetMap (`© OpenStreetMap contributors`, ODbL), and MeeTicket.

---

## Assumptions & Limitations

- Charging time assumes a **linear** charge curve and does not model battery tapering above 80%.
- Road distance is approximated as **1.3× straight-line distance** (except Stations A and B at the default Coimbatore origin, which use exact sample road distances of 3 km and 5 km).
- Live charger status and real-time telemetry are not connected. All waits, port occupancy, and queues are simulated estimates for planning, comparison, and experimentation.
- All edits and wait logs are stored locally in the browser via `localStorage`.
