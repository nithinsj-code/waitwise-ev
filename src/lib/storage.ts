import type {
  HourlyArrivalSample,
  RiderInput,
  Station,
  WaitLogEntry,
} from "./types";
import defaultStations from "@/data/stations.json";
import defaultHourlyArrivals from "@/data/hourlyArrivals.json";
import { COIMBATORE_CENTER, DEFAULT_CONFIG } from "./calculations";

const STORAGE_KEYS = {
  stations: "waitwise_ev_stations_v3",
  rider: "waitwise_ev_rider_v1",
  hourlyArrivals: "waitwise_ev_hourly_arrivals_v1",
  waitLogs: "waitwise_ev_wait_logs_v1",
} as const;

export const DEFAULT_RIDER_INPUT: RiderInput = {
  currentPct: 50,
  targetPct: 80,
  location: { ...COIMBATORE_CENTER },
  batteryKwh: DEFAULT_CONFIG.defaultBatteryKwh,
  rangeAt100Km: DEFAULT_CONFIG.defaultRangeAt100Km,
  speedKmh: DEFAULT_CONFIG.defaultSpeedKmh,
  unplugDelayMin: DEFAULT_CONFIG.defaultUnplugDelayMin,
};

export interface LocationPreset {
  id: string;
  name: string;
  region: string;
  lat: number;
  lng: number;
}

export const LOCATION_PRESETS: LocationPreset[] = [
  {
    id: "coimbatore-centre",
    name: "Coimbatore (Gandhipuram Centre)",
    region: "Coimbatore",
    lat: COIMBATORE_CENTER.lat,
    lng: COIMBATORE_CENTER.lng,
  },
  {
    id: "rs-puram",
    name: "RS Puram",
    region: "Coimbatore",
    lat: 11.0085,
    lng: 76.9475,
  },
  {
    id: "peelamedu",
    name: "Peelamedu",
    region: "Coimbatore",
    lat: 11.0285,
    lng: 77.0025,
  },
  {
    id: "singanallur",
    name: "Singanallur",
    region: "Coimbatore",
    lat: 10.9965,
    lng: 77.026,
  },
  {
    id: "saravanampatti",
    name: "Saravanampatti",
    region: "Coimbatore",
    lat: 11.0798,
    lng: 76.999,
  },
  {
    id: "tiruppur",
    name: "Tiruppur (Kumaran Road)",
    region: "Tamil Nadu",
    lat: 11.1085,
    lng: 77.3411,
  },
  {
    id: "erode",
    name: "Erode (Perundurai Road)",
    region: "Tamil Nadu",
    lat: 11.341,
    lng: 77.7172,
  },
  {
    id: "salem",
    name: "Salem (Five Roads)",
    region: "Tamil Nadu",
    lat: 11.6745,
    lng: 78.1338,
  },
  {
    id: "chennai",
    name: "Chennai (T. Nagar)",
    region: "Tamil Nadu",
    lat: 13.0418,
    lng: 80.2341,
  },
  {
    id: "madurai",
    name: "Madurai (Simmakkal)",
    region: "Tamil Nadu",
    lat: 9.9252,
    lng: 78.1198,
  },
  {
    id: "trichy",
    name: "Tiruchirappalli (Thillai Nagar)",
    region: "Tamil Nadu",
    lat: 10.8231,
    lng: 78.6852,
  },
];

export function getDefaultStations(): Station[] {
  return structuredClone(defaultStations as Station[]);
}

export function getDefaultHourlyArrivals(): HourlyArrivalSample[] {
  return structuredClone(defaultHourlyArrivals as HourlyArrivalSample[]);
}

export function loadStations(): Station[] {
  if (typeof window === "undefined") return getDefaultStations();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.stations);
    if (!raw) return getDefaultStations();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as Station[];
    }
  } catch {
    // Fall back to sample JSON if localStorage is unavailable or malformed.
  }
  return getDefaultStations();
}

export function saveStations(stations: Station[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.stations, JSON.stringify(stations));
  } catch {
    // Ignore quota errors cleanly.
  }
}

export function loadRiderInput(): RiderInput {
  if (typeof window === "undefined") return { ...DEFAULT_RIDER_INPUT };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.rider);
    if (!raw) return { ...DEFAULT_RIDER_INPUT };
    const parsed = JSON.parse(raw) as Partial<RiderInput>;
    return {
      ...DEFAULT_RIDER_INPUT,
      ...parsed,
      location:
        parsed.location &&
        typeof parsed.location.lat === "number" &&
        typeof parsed.location.lng === "number"
          ? parsed.location
          : { ...COIMBATORE_CENTER },
    };
  } catch {
    return { ...DEFAULT_RIDER_INPUT };
  }
}

export function saveRiderInput(rider: RiderInput): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.rider, JSON.stringify(rider));
  } catch {
    // Ignore quota errors cleanly.
  }
}

export function loadHourlyArrivals(): HourlyArrivalSample[] {
  if (typeof window === "undefined") return getDefaultHourlyArrivals();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.hourlyArrivals);
    if (!raw) return getDefaultHourlyArrivals();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as HourlyArrivalSample[];
    }
  } catch {
    // Fall back cleanly.
  }
  return getDefaultHourlyArrivals();
}

export function saveHourlyArrivals(samples: HourlyArrivalSample[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.hourlyArrivals,
      JSON.stringify(samples)
    );
  } catch {
    // Ignore quota errors cleanly.
  }
}

export function loadWaitLogs(): WaitLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.waitLogs);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as WaitLogEntry[];
  } catch {
    // Ignore malformed localStorage.
  }
  return [];
}

export function saveWaitLogs(logs: WaitLogEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.waitLogs, JSON.stringify(logs));
  } catch {
    // Ignore quota errors cleanly.
  }
}

export function resetAllStoredData(): {
  stations: Station[];
  rider: RiderInput;
  hourlyArrivals: HourlyArrivalSample[];
} {
  const stations = getDefaultStations();
  const rider = { ...DEFAULT_RIDER_INPUT, location: { ...COIMBATORE_CENTER } };
  const hourlyArrivals = getDefaultHourlyArrivals();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.stations);
      window.localStorage.removeItem(STORAGE_KEYS.rider);
      window.localStorage.removeItem(STORAGE_KEYS.hourlyArrivals);
    } catch {
      // Ignore errors.
    }
  }
  return { stations, rider, hourlyArrivals };
}
