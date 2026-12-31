export interface Coordinates {
  lat: number;
  lng: number;
}

export interface ScooterChargeState {
  id: string;
  label?: string;
  currentPct: number;
  targetPct: number;
  batteryKwh?: number;
}

export interface ChargingPort {
  id: string;
  label: string;
  chargerKw?: number;
  occupant: ScooterChargeState | null;
}

export interface Station {
  id: string;
  name: string;
  area: string;
  coordinates: Coordinates;
  chargerKw: number;
  ports: ChargingPort[];
  queue: ScooterChargeState[];
  /**
   * Optional direct road distance override in km, used for the reference test
   * case when evaluated from the default Coimbatore rider origin.
   */
  sampleRoadDistanceKm?: number;
  isSample: boolean;
  brand?: string;
  vehicleType?: "scooter" | "car" | "both";
  address?: string;
  notes?: string;
  sources?: string[];
}

export interface RiderInput {
  currentPct: number;
  targetPct: number;
  location: Coordinates;
  /** Scooter battery capacity in kWh. Default: 3 */
  batteryKwh: number;
  /** Scooter range at 100% charge in km. Default: 100 */
  rangeAt100Km: number;
  /** Average riding speed in km/h. Default: 25 */
  speedKmh: number;
  /** Unplug delay added after each scooter finishes charging, in minutes. Default: 0 */
  unplugDelayMin: number;
}

export interface PortTimelineStep {
  portId: string;
  portLabel: string;
  scooterId: string;
  scooterLabel: string;
  source: "plugged_in" | "queue";
  startMin: number;
  chargingMin: number;
  unplugDelayMin: number;
  freeAtMin: number;
  currentPct: number;
  targetPct: number;
  chargerKw: number;
}

export interface PortSummary {
  portId: string;
  portLabel: string;
  chargerKw: number;
  initiallyOccupied: boolean;
  initialRemainingMin: number;
  freeAtMin: number;
}

export interface WaitSimulationResult {
  waitNowMin: number;
  waitOnArrivalMin: number;
  assignedPortId: string;
  assignedPortLabel: string;
  portSummaries: PortSummary[];
  timeline: PortTimelineStep[];
  unplugDelayMin: number;
}

export interface StationEvaluation {
  station: Station;
  straightLineKm: number;
  roadDistanceKm: number;
  isDirectRoadDistance: boolean;
  reachKm: number;
  reachable: boolean;
  travelMin: number;
  myChargingMin: number;
  wait: WaitSimulationResult;
  totalMin: number;
  waitCategory: "low" | "moderate" | "long" | "unreachable";
}

export interface HourlyArrivalSample {
  hour: number;
  label: string;
  arrivalsPerHour: number;
}

export interface HourlyWaitEstimate {
  hour: number;
  label: string;
  arrivalsPerHour: number;
  estimatedWaitMin: number;
  utilization: number;
}

export interface WaitLogEntry {
  id: string;
  timestampIso: string;
  stationId: string;
  stationName: string;
  estimatedWaitOnArrivalMin: number;
  actualWaitMin: number;
  deltaMin: number;
  notes?: string;
}

export interface SimulationConfig {
  defaultBatteryKwh: number;
  defaultChargerKw: number;
  defaultRangeAt100Km: number;
  defaultSpeedKmh: number;
  defaultUnplugDelayMin: number;
  reachSafetyFactor: number;
  roadDistanceFactor: number;
}
