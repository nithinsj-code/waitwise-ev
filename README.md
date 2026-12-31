# WaitWise EV

A lightweight, client-side web app for electric scooter riders in Tamil Nadu that estimates the **expected wait at a charging station before you reach it**.

> **Disclaimer:** Every wait time shown in this app is a **simulated estimate, not live** data. Station details are made-up sample data around Coimbatore stored in JSON, and all edits and logs stay in your browser's `localStorage`.

---

## Features

### Rider View
- **Inputs (Left):** Enter current battery %, target %, and starting location (city/area preset or click/drag directly on the map). Adjust riding speed, unplug delay, battery kWh, and 100% range under *Scooter & trip assumptions*.
- **Interactive Map (Centre):** Leaflet + OpenStreetMap map showing:
  - Safe reach circle (`radius = reach / 1.3`, straight-line equivalent)
  - Approximate dashed route line to the selected station
  - Color-coded markers: **Green** (low wait, ≤10 min), **Orange** (longer wait, >10 min), **Grey** (out of reach)
- **Ranked List (Right):** Stations sorted by lowest total time (`travel + arrival wait + charging`), with a clear empty state if nothing is reachable and a separate section for out-of-reach stations.
- **Station Details:** Step-by-step explanation of road distance, travel time, port-by-port and queue timeline simulation, and linear charging calculation.
- **Start Charging Countdown:** Built-in session timer with start, pause, reset, and an in-app completion alert (plus a quick *Test completion alert* button).

### Simulation Panel
- Edit global **riding speed**, **unplug delay**, **default battery kWh**, and **100% range**.
- Add or delete stations, edit charger **kW**, toggle ports **Free / Occupied** with each scooter's battery % and target %, and add/edit/remove scooters in the waiting **queue**.
- **Estimated Wait by Time of Day** bar chart driven by editable sample hourly arrival rates (6 AM–10 PM).
- Reset back to default sample data anytime.

### Phase 2: Wait Logs & CSV Export
- Log your **actual wait** against the station's simulated wait on arrival (from either the *Wait Logs* tab or directly inside a station's detail modal).
- View summary averages (estimated wait, actual wait, and difference).
- Export all logged entries as a properly escaped CSV file (`waitwise-ev-logs-YYYY-MM-DD.csv`).

---

## Calculations & Defaults

All core calculations live in [src/lib/calculations.ts](src/lib/calculations.ts) as pure functions with unit tests.

| Setting | Default |
| --- | --- |
| Battery capacity | `3 kWh` |
| Charger power | `1.8 kW` |
| Range at 100% | `100 km` |
| Riding speed | `25 km/h` (editable) |
| Unplug delay | `0 min` (editable) |
| Reach safety factor | `0.8` |
| Road distance factor | `1.3` (approximate) |

Formulas:
- **Reach (km):** `range at 100% × (battery % / 100) × 0.8`
- **Reach circle radius (km):** `reach / 1.3`
- **Road distance (km):** `straight-line distance × 1.3` *(approximate)*
- **Travel minutes:** `(road distance / speed) × 60`
- **Charging minutes (linear assumption):** `kWh × (target % − current %) / 100 / kW × 60`
- **Wait simulation:** Simulates every port and FIFO queue. Each queued scooter takes the first port to free, adding the editable unplug delay after each session.
- **Wait on arrival:** `max(0, wait now − travel minutes)` *(never negative)*

### Reference Test Case (Coimbatore Centre, Defaults)

| Station | Road Distance | Ports | Plugged-in Scooter | Wait Now | Travel Time | Wait on Arrival |
| --- | --- | --- | --- | --- | --- | --- |
| **A** (Gandhipuram) | `3 km` (direct) | 1 | `30% → 70%` | **40 min** | `7.2 min` | **32.8 min** |
| **B** (RS Puram) | `5 km` (direct) | 1 | `70% → 80%` | **10 min** | `12 min` | **0 min** |

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS
- **Maps:** Leaflet + OpenStreetMap tiles (no API key required)
- **Icons:** Lucide React
- **Storage:** JSON sample data + browser `localStorage` (no backend, database, or login)
- **Tests:** Node.js built-in test runner (`node:test`)

---

## Project Structure

```text
src/
├── app/
│   ├── globals.css          # Tailwind + Leaflet styles
│   ├── layout.tsx           # Root layout and metadata
│   └── page.tsx             # Entry page
├── components/
│   ├── RiderInputs.tsx      # Left panel: battery, target, location, assumptions
│   ├── StationMap.tsx       # Centre panel: Leaflet map, reach circle, markers
│   ├── StationList.tsx      # Right panel: ranked reachable & out-of-reach list
│   ├── StationDetail.tsx    # Modal: wait breakdown, timeline, countdown, quick log
│   ├── SimulationPanel.tsx  # Station/port/queue editor & hourly wait bar chart
│   ├── WaitLogPanel.tsx     # Actual vs. estimated wait logger & CSV export
│   └── WaitWiseApp.tsx      # Main client orchestrator & tab navigation
├── data/
│   ├── stations.json        # 8 sample stations around Coimbatore
│   └── hourlyArrivals.json  # Default hourly arrival rates (6 AM–10 PM)
└── lib/
    ├── calculations.ts      # Pure EV math, port/queue simulator, CSV formatter
    ├── storage.ts           # localStorage helpers & city presets
    ├── types.ts             # Shared TypeScript interfaces
    └── __tests__/
        └── calculations.test.ts
```

---

## Local Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts

```bash
# Run unit tests (formulas, Station A/B reference case, free port, queue, unreachable, CSV)
npm test

# Create a production build
npm run build

# Start production server
npm start
```

---

## Deploying to Vercel (Free Plan)

WaitWise EV is fully static and requires no environment variables or backend.

1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Keep the default Next.js build settings (`npm run build`) and click **Deploy**.

---

## Assumptions & Limitations

- Charging speed is modeled as **linear** (real scooters taper near 80–100%).
- Road distance is approximated as **1.3× straight-line distance** (except Stations A and B at the default Coimbatore origin, which use exact sample road distances of 3 km and 5 km).
- No live charger status or real-time telemetry is connected. All estimates are simulations meant for planning, comparison, and experimentation.
