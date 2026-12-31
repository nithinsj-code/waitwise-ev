import type {
  Coordinates,
  HourlyArrivalSample,
  HourlyWaitEstimate,
  PortSummary,
  PortTimelineStep,
  RiderInput,
  SimulationConfig,
  Station,
  StationEvaluation,
  WaitSimulationResult,
} from "./types.ts";

export const DEFAULT_CONFIG: SimulationConfig = {
  defaultBatteryKwh: 3,
  defaultChargerKw: 1.8,
  defaultRangeAt100Km: 100,
  defaultSpeedKmh: 25,
  defaultUnplugDelayMin: 0,
  reachSafetyFactor: 0.8,
  roadDistanceFactor: 1.3,
};

export const COIMBATORE_CENTER: Coordinates = {
  lat: 11.0168,
  lng: 76.9558,
};

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes great-circle (straight-line) distance between two lat/lng points in km.
 */
export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Rounds to a fixed number of decimal places (default 2) to prevent float noise.
 */
export function roundTo(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Reach = range at 100% × (battery % / 100) × 0.8
 */
export function calculateReachKm(
  rangeAt100Km: number,
  batteryPct: number,
  safetyFactor = DEFAULT_CONFIG.reachSafetyFactor
): number {
  const clampedRange = Math.max(0, rangeAt100Km);
  const clampedPct = Math.max(0, Math.min(100, batteryPct));
  return clampedRange * (clampedPct / 100) * safetyFactor;
}

/**
 * Reach circle radius on the map in km: reach / 1.3 (straight-line equivalent).
 */
export function calculateReachCircleRadiusKm(
  reachKm: number,
  roadDistanceFactor = DEFAULT_CONFIG.roadDistanceFactor
): number {
  if (roadDistanceFactor <= 0) return 0;
  return Math.max(0, reachKm) / roadDistanceFactor;
}

/**
 * Road distance = straight-line × 1.3 (approximate).
 */
export function calculateRoadDistanceKm(
  straightLineKm: number,
  roadDistanceFactor = DEFAULT_CONFIG.roadDistanceFactor
): number {
  return Math.max(0, straightLineKm) * roadDistanceFactor;
}

/**
 * Travel minutes = (road distance / speed) × 60
 */
export function calculateTravelMinutes(
  roadDistanceKm: number,
  speedKmh: number
): number {
  if (roadDistanceKm <= 0) return 0;
  if (speedKmh <= 0) return Number.POSITIVE_INFINITY;
  return (roadDistanceKm / speedKmh) * 60;
}

/**
 * Charging minutes = kWh × (target % - current %) / 100 / kW × 60
 * Assumes linear charging.
 */
export function calculateChargingMinutes(
  currentPct: number,
  targetPct: number,
  batteryKwh = DEFAULT_CONFIG.defaultBatteryKwh,
  chargerKw = DEFAULT_CONFIG.defaultChargerKw
): number {
  const deltaPct = targetPct - currentPct;
  if (deltaPct <= 0) return 0;
  if (batteryKwh <= 0) return 0;
  if (chargerKw <= 0) return Number.POSITIVE_INFINITY;
  return ((batteryKwh * deltaPct) / 100 / chargerKw) * 60;
}

/**
 * Simulates every port at a station plus the FIFO queue.
 * Each queued scooter takes the first port to become free.
 * Unplug delay is added after each scooter completes charging.
 *
 * waitNowMin: time until the earliest port becomes free for a new rider arriving at t = 0.
 * waitOnArrivalMin: max(0, waitNowMin - travelMin).
 */
export function simulateStationWait(
  station: Station,
  travelMin: number,
  options?: {
    defaultBatteryKwh?: number;
    unplugDelayMin?: number;
  }
): WaitSimulationResult {
  const defaultBatteryKwh =
    options?.defaultBatteryKwh ?? DEFAULT_CONFIG.defaultBatteryKwh;
  const unplugDelayMin = Math.max(
    0,
    options?.unplugDelayMin ?? DEFAULT_CONFIG.defaultUnplugDelayMin
  );

  if (station.ports.length === 0) {
    return {
      waitNowMin: Number.POSITIVE_INFINITY,
      waitOnArrivalMin: Number.POSITIVE_INFINITY,
      assignedPortId: "",
      assignedPortLabel: "No ports",
      portSummaries: [],
      timeline: [],
      unplugDelayMin,
    };
  }

  const timeline: PortTimelineStep[] = [];
  const portFreeAt: number[] = [];
  const initialOccupied: boolean[] = [];
  const initialRemaining: number[] = [];

  for (const port of station.ports) {
    const portKw = port.chargerKw ?? station.chargerKw;
    if (port.occupant) {
      const scooterKwh = port.occupant.batteryKwh ?? defaultBatteryKwh;
      const chargeMin = calculateChargingMinutes(
        port.occupant.currentPct,
        port.occupant.targetPct,
        scooterKwh,
        portKw
      );
      const freeAt = chargeMin + unplugDelayMin;
      portFreeAt.push(freeAt);
      initialOccupied.push(true);
      initialRemaining.push(freeAt);

      timeline.push({
        portId: port.id,
        portLabel: port.label,
        scooterId: port.occupant.id,
        scooterLabel: port.occupant.label ?? port.occupant.id,
        source: "plugged_in",
        startMin: 0,
        chargingMin: roundTo(chargeMin, 2),
        unplugDelayMin: roundTo(unplugDelayMin, 2),
        freeAtMin: roundTo(freeAt, 2),
        currentPct: port.occupant.currentPct,
        targetPct: port.occupant.targetPct,
        chargerKw: portKw,
      });
    } else {
      portFreeAt.push(0);
      initialOccupied.push(false);
      initialRemaining.push(0);
    }
  }

  // Assign each queued scooter in FIFO order to the earliest-free port.
  for (const queued of station.queue) {
    let earliestIdx = 0;
    for (let i = 1; i < portFreeAt.length; i++) {
      if (portFreeAt[i] < portFreeAt[earliestIdx]) {
        earliestIdx = i;
      }
    }

    const port = station.ports[earliestIdx];
    const portKw = port.chargerKw ?? station.chargerKw;
    const scooterKwh = queued.batteryKwh ?? defaultBatteryKwh;
    const startMin = portFreeAt[earliestIdx];
    const chargeMin = calculateChargingMinutes(
      queued.currentPct,
      queued.targetPct,
      scooterKwh,
      portKw
    );
    const freeAt = startMin + chargeMin + unplugDelayMin;
    portFreeAt[earliestIdx] = freeAt;

    timeline.push({
      portId: port.id,
      portLabel: port.label,
      scooterId: queued.id,
      scooterLabel: queued.label ?? queued.id,
      source: "queue",
      startMin: roundTo(startMin, 2),
      chargingMin: roundTo(chargeMin, 2),
      unplugDelayMin: roundTo(unplugDelayMin, 2),
      freeAtMin: roundTo(freeAt, 2),
      currentPct: queued.currentPct,
      targetPct: queued.targetPct,
      chargerKw: portKw,
    });
  }

  // Find the earliest port for our rider.
  let riderPortIdx = 0;
  for (let i = 1; i < portFreeAt.length; i++) {
    if (portFreeAt[i] < portFreeAt[riderPortIdx]) {
      riderPortIdx = i;
    }
  }

  const waitNowMin = Math.max(0, portFreeAt[riderPortIdx]);
  const waitOnArrivalMin = Math.max(0, waitNowMin - Math.max(0, travelMin));
  const assignedPort = station.ports[riderPortIdx];

  const portSummaries: PortSummary[] = station.ports.map((port, idx) => ({
    portId: port.id,
    portLabel: port.label,
    chargerKw: port.chargerKw ?? station.chargerKw,
    initiallyOccupied: initialOccupied[idx],
    initialRemainingMin: roundTo(initialRemaining[idx], 2),
    freeAtMin: roundTo(portFreeAt[idx], 2),
  }));

  return {
    waitNowMin: roundTo(waitNowMin, 2),
    waitOnArrivalMin: roundTo(waitOnArrivalMin, 2),
    assignedPortId: assignedPort.id,
    assignedPortLabel: assignedPort.label,
    portSummaries,
    timeline,
    unplugDelayMin: roundTo(unplugDelayMin, 2),
  };
}

/**
 * Classifies wait time for map markers and badges.
 */
export function classifyWait(
  waitOnArrivalMin: number,
  reachable: boolean
): "low" | "moderate" | "long" | "unreachable" {
  if (!reachable) return "unreachable";
  if (waitOnArrivalMin <= 10) return "low";
  if (waitOnArrivalMin <= 25) return "moderate";
  return "long";
}

/**
 * Evaluates a single station for a rider, including reachability, travel time,
 * wait simulation, rider charging time, and total trip+charge time.
 */
export function evaluateStation(
  station: Station,
  rider: RiderInput,
  options?: {
    useSampleRoadDistance?: boolean;
    roadDistanceFactor?: number;
    reachSafetyFactor?: number;
  }
): StationEvaluation {
  const roadDistanceFactor =
    options?.roadDistanceFactor ?? DEFAULT_CONFIG.roadDistanceFactor;
  const reachSafetyFactor =
    options?.reachSafetyFactor ?? DEFAULT_CONFIG.reachSafetyFactor;

  const straightLineKm = haversineDistanceKm(rider.location, station.coordinates);
  const useDirectSample =
    Boolean(options?.useSampleRoadDistance) &&
    typeof station.sampleRoadDistanceKm === "number";

  const roadDistanceKm = useDirectSample
    ? station.sampleRoadDistanceKm!
    : calculateRoadDistanceKm(straightLineKm, roadDistanceFactor);

  const reachKm = calculateReachKm(
    rider.rangeAt100Km,
    rider.currentPct,
    reachSafetyFactor
  );
  const reachable = roadDistanceKm <= reachKm;

  const travelMin = calculateTravelMinutes(roadDistanceKm, rider.speedKmh);
  const wait = simulateStationWait(station, travelMin, {
    defaultBatteryKwh: rider.batteryKwh,
    unplugDelayMin: rider.unplugDelayMin,
  });

  const assignedPort = station.ports.find((p) => p.id === wait.assignedPortId);
  const effectiveKw = assignedPort?.chargerKw ?? station.chargerKw;
  const myChargingMin = calculateChargingMinutes(
    rider.currentPct,
    rider.targetPct,
    rider.batteryKwh,
    effectiveKw
  );

  const totalMin = travelMin + wait.waitOnArrivalMin + myChargingMin;

  return {
    station,
    straightLineKm: roundTo(straightLineKm, 2),
    roadDistanceKm: roundTo(roadDistanceKm, 2),
    isDirectRoadDistance: useDirectSample,
    reachKm: roundTo(reachKm, 2),
    reachable,
    travelMin: roundTo(travelMin, 2),
    myChargingMin: roundTo(myChargingMin, 2),
    wait,
    totalMin: roundTo(totalMin, 2),
    waitCategory: classifyWait(wait.waitOnArrivalMin, reachable),
  };
}

/**
 * Evaluates and ranks stations: reachable stations sorted by lowest total time
 * (travel + arrival wait + charging), followed by unreachable stations sorted by distance.
 */
export function evaluateAndRankStations(
  stations: Station[],
  rider: RiderInput,
  options?: {
    useSampleRoadDistance?: boolean;
    roadDistanceFactor?: number;
    reachSafetyFactor?: number;
  }
): {
  ranked: StationEvaluation[];
  reachable: StationEvaluation[];
  unreachable: StationEvaluation[];
  hasReachable: boolean;
  bestStationId: string | null;
} {
  const evaluated = stations.map((s) => evaluateStation(s, rider, options));
  const reachable = evaluated
    .filter((e) => e.reachable)
    .sort((a, b) => a.totalMin - b.totalMin);
  const unreachable = evaluated
    .filter((e) => !e.reachable)
    .sort((a, b) => a.roadDistanceKm - b.roadDistanceKm);

  return {
    ranked: [...reachable, ...unreachable],
    reachable,
    unreachable,
    hasReachable: reachable.length > 0,
    bestStationId: reachable.length > 0 ? reachable[0].station.id : null,
  };
}

/**
 * Checks whether coordinates are very close to the default Coimbatore origin
 * (so direct sample road distances can apply cleanly until the rider moves).
 */
export function isAtOrigin(
  location: Coordinates,
  origin: Coordinates = COIMBATORE_CENTER,
  toleranceKm = 0.05
): boolean {
  return haversineDistanceKm(location, origin) <= toleranceKm;
}

/**
 * Estimates average wait time by hour of day from editable sample arrivals.
 * Uses a simple bounded multi-server (M/D/c-inspired) estimate suitable for
 * visualizing simulated peak vs off-peak waits.
 */
export function estimateWaitByHour(
  station: Station,
  samples: HourlyArrivalSample[],
  options?: {
    avgSessionMin?: number;
    unplugDelayMin?: number;
  }
): HourlyWaitEstimate[] {
  const portCount = Math.max(1, station.ports.length);
  const avgSessionMin =
    (options?.avgSessionMin ??
      calculateChargingMinutes(
        30,
        75,
        DEFAULT_CONFIG.defaultBatteryKwh,
        station.chargerKw
      )) + Math.max(0, options?.unplugDelayMin ?? 0);

  return samples.map((sample) => {
    const arrivalRatePerMin = Math.max(0, sample.arrivalsPerHour) / 60;
    const serviceRatePerMin = portCount / Math.max(1, avgSessionMin);
    const utilization = arrivalRatePerMin / serviceRatePerMin;

    let estimatedWaitMin = 0;
    if (utilization <= 0) {
      estimatedWaitMin = 0;
    } else if (utilization < 0.95) {
      // M/D/c approximation: Wq ≈ (rho / (2 * c * mu * (1 - rho))) * rho^(sqrt(2*(c+1))-2)
      const rho = utilization;
      const erlangFactor = Math.pow(rho, Math.max(0, Math.sqrt(2 * (portCount + 1)) - 2));
      estimatedWaitMin =
        (erlangFactor * avgSessionMin * rho) / (2 * portCount * (1 - rho));
    } else {
      // Saturated peak hour: cap estimate cleanly to reflect backlog growth over 1 hour.
      const excessRate = Math.max(0, arrivalRatePerMin - serviceRatePerMin);
      estimatedWaitMin = avgSessionMin * 1.5 + excessRate * avgSessionMin * 30;
    }

    return {
      hour: sample.hour,
      label: sample.label,
      arrivalsPerHour: sample.arrivalsPerHour,
      estimatedWaitMin: roundTo(Math.min(180, estimatedWaitMin), 1),
      utilization: roundTo(utilization, 2),
    };
  });
}

/**
 * Formats a CSV string from actual-vs-estimated wait logs (Phase 2 helper).
 */
export function formatWaitLogsCsv(
  logs: Array<{
    id: string;
    timestampIso: string;
    stationId: string;
    stationName: string;
    estimatedWaitOnArrivalMin: number;
    actualWaitMin: number;
    deltaMin: number;
    notes?: string;
  }>
): string {
  const escapeCsv = (value: string | number): string => {
    const str = String(value);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = [
    "id",
    "timestamp_iso",
    "station_id",
    "station_name",
    "estimated_wait_on_arrival_min",
    "actual_wait_min",
    "delta_actual_minus_est_min",
    "notes",
  ].join(",");

  const rows = logs.map((l) =>
    [
      escapeCsv(l.id),
      escapeCsv(l.timestampIso),
      escapeCsv(l.stationId),
      escapeCsv(l.stationName),
      escapeCsv(l.estimatedWaitOnArrivalMin),
      escapeCsv(l.actualWaitMin),
      escapeCsv(l.deltaMin),
      escapeCsv(l.notes ?? ""),
    ].join(",")
  );

  return [header, ...rows].join("\n");
}
