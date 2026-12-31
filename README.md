# WaitWise EV

WaitWise EV helps electric scooter riders in Tamil Nadu estimate the **expected wait at a charging station before they arrive**. Instead of picking the closest charger and guessing how long the queue will be, riders compare stations by **total trip time**: travel time + arrival wait + charging time.

> **Important:** Station locations include **2,631 real Tamil Nadu stations** from the open [EV Charge India dataset](https://github.com/reclaimchennai/india-ev-charging-dataset) (ODbL v1.0) plus 2 reference test stations (**A** & **B**). However, **all wait times, occupancy, and queues are simulated estimates, not live** data. Edits and logs persist locally in the browser (`localStorage`).

---

## Core Workflow

1. **Enter ride details:** Current battery %, target %, and starting location (city/area preset, map click, or draggable pin).
2. **Filter reachable stations:** Stations outside the rider's safe reach are automatically separated and marked out of reach.
3. **Compare wait & charge times:** View each station's **wait now**, **wait on arrival**, and **charging time** side by side.
4. **Pick the lowest total:** Stations are ranked by `travel time + arrival wait + charging time`.
5. **Inspect & time the session:** Open a station's detail view to inspect the port-by-port queue simulation and run the **Start charging** countdown with an in-app completion alert.

---

## Features

- **Rider View**
  - Left panel for battery %, target %, location presets, safe reach readout, and editable assumptions (riding speed, unplug delay, battery kWh, 100% range).
  - Interactive Leaflet + OpenStreetMap map with a safe reach circle (`reach / 1.3`), dashed approximate route line to the selected station, and color-coded markers (**green** for low wait ≤ 10 min, **orange** for longer wait > 10 min, **grey** for out of reach).
  - Ranked station list highlighting the lowest total time, with an explicit empty state when nothing is reachable.
  - Station detail modal explaining every calculation step, full port and queue timeline, **Start charging** countdown timer, and quick wait logging.

- **Simulation Panel**
  - Edit global riding speed, unplug delay, default battery capacity (kWh), and 100% range.
  - Add or remove stations, adjust charger power (kW), switch ports between free and occupied, and configure each plugged-in or queued scooter's battery % and target %.
  - Interactive **Estimated Wait by Time of Day** bar chart driven by editable sample hourly arrival rates (6 AM–10 PM).
  - One-click reset to restore default sample data.

- **Wait Logs & CSV Export**
  - Record actual wait times against the simulated wait on arrival from either the **Wait Logs** tab or inside any station's detail modal.
  - View summary averages for estimated wait, actual wait, and variance (`actual − estimated`).
  - Export all recorded entries to CSV (`waitwise-ev-logs-YYYY-MM-DD.csv`).

---

## Calculation Model

All formulas and queue simulation logic are implemented as pure, testable functions in [src/lib/calculations.ts](src/lib/calculations.ts).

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
- **Queue simulation:** Simulates every port individually alongside a FIFO queue. Each queued scooter is assigned to the first port to become free, with the unplug delay added after each scooter completes charging.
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
src/
├── app/
│   ├── globals.css          # Tailwind and Leaflet base styles
│   ├── layout.tsx           # Root layout and page metadata
│   └── page.tsx             # Entry route
├── components/
│   ├── RiderInputs.tsx      # Battery, target, location, and assumption controls
│   ├── StationMap.tsx       # Leaflet + OpenStreetMap visualization
│   ├── StationList.tsx      # Reachable and out-of-reach station ranking
│   ├── StationDetail.tsx    # Calculation breakdown, timeline, countdown, quick log
│   ├── SimulationPanel.tsx  # Station/port/queue editor and time-of-day chart
│   ├── WaitLogPanel.tsx     # Actual vs. estimated wait logger and CSV export
│   └── WaitWiseApp.tsx      # Client state orchestration and localStorage sync
├── data/
│   ├── stations.json        # 2,631 Tamil Nadu EV stations + reference Stations A & B
│   └── hourlyArrivals.json  # Default hourly arrival rates (6 AM–10 PM)
└── lib/
    ├── calculations.ts      # Pure EV formulas, queue simulator, CSV formatter
    ├── storage.ts           # localStorage read/write helpers and city presets
    ├── types.ts             # TypeScript domain models
    └── __tests__/
        └── calculations.test.ts
```

### Tech Stack

- **Next.js 15** (App Router), **React 19**, **TypeScript**
- **Tailwind CSS**
- **Leaflet** with **OpenStreetMap** tiles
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
| `npm test` | Run unit tests for formulas, reference case, free port, queue, unreachable stations, and CSV export |
| `npm run build` | Build the production bundle and verify types |
| `npm start` | Serve the production build locally |

---

## Data Attribution

Station locations and operator metadata for Tamil Nadu are filtered from the **EV Charge India dataset** ([ev.reclaim.city](https://ev.reclaim.city) / [reclaimchennai/india-ev-charging-dataset](https://github.com/reclaimchennai/india-ev-charging-dataset)), made available under the **Open Database License (ODbL) v1.0**.

Incorporates data from MG eHUB, BESCOM EV Mithra, ChargeZone, Kia/Numocity, Ather Grid, chargeMOD, Electriva, Relux Electric, Bolt.Earth, OpenChargeMap, OpenStreetMap (`© OpenStreetMap contributors`, ODbL), and MeeTicket.

## Assumptions & Limitations

- Charging time assumes a **linear** charge curve and does not model battery tapering above 80%.
- Road distance is approximated as **1.3× straight-line distance** (except Stations A and B at the default Coimbatore origin, which use exact sample road distances of 3 km and 5 km).
- Sample station locations and occupancy states are illustrative and not connected to live charger networks.
- All edits and wait logs are stored locally in the browser via `localStorage`.
