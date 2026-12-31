import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  COIMBATORE_CENTER,
  DEFAULT_CONFIG,
  calculateChargingMinutes,
  calculateReachCircleRadiusKm,
  calculateReachKm,
  calculateRoadDistanceKm,
  calculateTravelMinutes,
  evaluateAndRankStations,
  evaluateStation,
  formatWaitLogsCsv,
  simulateStationWait,
} from "../calculations.ts";
import type { RiderInput, Station } from "../types.ts";

function createDefaultRider(overrides: Partial<RiderInput> = {}): RiderInput {
  return {
    currentPct: 50,
    targetPct: 80,
    location: { ...COIMBATORE_CENTER },
    batteryKwh: DEFAULT_CONFIG.defaultBatteryKwh,
    rangeAt100Km: DEFAULT_CONFIG.defaultRangeAt100Km,
    speedKmh: DEFAULT_CONFIG.defaultSpeedKmh,
    unplugDelayMin: DEFAULT_CONFIG.defaultUnplugDelayMin,
    ...overrides,
  };
}

describe("Core EV formulas", () => {
  it("calculates reach as range x battery% x 0.8", () => {
    assert.equal(calculateReachKm(100, 100), 80);
    assert.equal(calculateReachKm(100, 50), 40);
    assert.equal(calculateReachKm(100, 20), 16);
    assert.equal(calculateReachCircleRadiusKm(40), 40 / 1.3);
  });

  it("calculates road distance as straight-line x 1.3", () => {
    assert.equal(calculateRoadDistanceKm(10), 13);
    assert.equal(calculateRoadDistanceKm(0), 0);
  });

  it("calculates travel minutes as road distance / speed x 60", () => {
    assert.ok(Math.abs(calculateTravelMinutes(3, 25) - 7.2) < 1e-9);
    assert.equal(calculateTravelMinutes(5, 25), 12);
    assert.equal(calculateTravelMinutes(0, 25), 0);
  });

  it("calculates linear charging minutes as kWh x (target - current)/100 / kW x 60", () => {
    assert.equal(calculateChargingMinutes(30, 70, 3, 1.8), 40);
    assert.equal(calculateChargingMinutes(70, 80, 3, 1.8), 10);
    assert.equal(calculateChargingMinutes(80, 80, 3, 1.8), 0);
    assert.equal(calculateChargingMinutes(90, 50, 3, 1.8), 0);
  });
});

describe("Reference test case (Station A and Station B)", () => {
  const stationA: Station = {
    id: "station-a",
    name: "Station A (Sample)",
    area: "Gandhipuram",
    coordinates: { lat: 11.03755, lng: 76.9558 },
    chargerKw: 1.8,
    sampleRoadDistanceKm: 3,
    isSample: true,
    ports: [
      {
        id: "a-p1",
        label: "Port 1",
        occupant: { id: "a-s1", currentPct: 30, targetPct: 70 },
      },
    ],
    queue: [],
  };

  const stationB: Station = {
    id: "station-b",
    name: "Station B (Sample)",
    area: "RS Puram",
    coordinates: { lat: 11.0168, lng: 76.92056 },
    chargerKw: 1.8,
    sampleRoadDistanceKm: 5,
    isSample: true,
    ports: [
      {
        id: "b-p1",
        label: "Port 1",
        occupant: { id: "b-s1", currentPct: 70, targetPct: 80 },
      },
    ],
    queue: [],
  };

  it("matches Station A: wait now 40 min, arrival wait 32.8 min", () => {
    const rider = createDefaultRider({ currentPct: 50, targetPct: 80 });
    const evalA = evaluateStation(stationA, rider, { useSampleRoadDistance: true });

    assert.equal(evalA.roadDistanceKm, 3);
    assert.equal(evalA.isDirectRoadDistance, true);
    assert.equal(evalA.travelMin, 7.2);
    assert.equal(evalA.wait.waitNowMin, 40);
    assert.equal(evalA.wait.waitOnArrivalMin, 32.8);
    assert.equal(evalA.myChargingMin, 30);
    assert.equal(evalA.totalMin, 70);
    assert.equal(evalA.reachable, true);
  });

  it("matches Station B: wait now 10 min, arrival wait 0 min (never negative)", () => {
    const rider = createDefaultRider({ currentPct: 50, targetPct: 80 });
    const evalB = evaluateStation(stationB, rider, { useSampleRoadDistance: true });

    assert.equal(evalB.roadDistanceKm, 5);
    assert.equal(evalB.isDirectRoadDistance, true);
    assert.equal(evalB.travelMin, 12);
    assert.equal(evalB.wait.waitNowMin, 10);
    assert.equal(evalB.wait.waitOnArrivalMin, 0);
    assert.equal(evalB.myChargingMin, 30);
    assert.equal(evalB.totalMin, 42);
    assert.equal(evalB.reachable, true);
  });

  it("ranks Station B ahead of Station A by lowest total time", () => {
    const rider = createDefaultRider({ currentPct: 50, targetPct: 80 });
    const result = evaluateAndRankStations([stationA, stationB], rider, {
      useSampleRoadDistance: true,
    });

    assert.equal(result.hasReachable, true);
    assert.equal(result.bestStationId, "station-b");
    assert.equal(result.ranked[0].station.id, "station-b");
    assert.equal(result.ranked[1].station.id, "station-a");
  });
});

describe("Free port simulation", () => {
  it("returns 0 wait now and 0 arrival wait when at least one port is free", () => {
    const station: Station = {
      id: "free-station",
      name: "Free Port Station",
      area: "Race Course",
      coordinates: { lat: 11.01, lng: 76.96 },
      chargerKw: 1.8,
      isSample: true,
      ports: [
        {
          id: "p1",
          label: "Port 1",
          occupant: { id: "s1", currentPct: 20, targetPct: 80 }, // 60 min
        },
        {
          id: "p2",
          label: "Port 2",
          occupant: null, // free
        },
      ],
      queue: [],
    };

    const sim = simulateStationWait(station, 5, {
      defaultBatteryKwh: 3,
      unplugDelayMin: 5,
    });

    assert.equal(sim.waitNowMin, 0);
    assert.equal(sim.waitOnArrivalMin, 0);
    assert.equal(sim.assignedPortId, "p2");
  });
});

describe("Queue simulation (first port to free + unplug delay)", () => {
  it("assigns queued scooters sequentially to whichever port frees first", () => {
    // 2 ports:
    //   p1: 30% -> 70% = 40 min
    //   p2: 70% -> 80% = 10 min
    // Queue:
    //   q1: 50% -> 70% = 20 min -> takes p2 (free at 10), finishes at 30
    //   q2: 60% -> 75% = 15 min -> takes p2 (free at 30 < 40), finishes at 45
    // Rider arriving at t = 0: takes p1 (free at 40 < 45) -> waitNow = 40 min
    // Rider arriving at t = 12: arrivalWait = 40 - 12 = 28 min
    const station: Station = {
      id: "queued-station",
      name: "Queued Station",
      area: "Peelamedu",
      coordinates: { lat: 11.02, lng: 77.0 },
      chargerKw: 1.8,
      isSample: true,
      ports: [
        {
          id: "p1",
          label: "Port 1",
          occupant: { id: "s1", currentPct: 30, targetPct: 70 },
        },
        {
          id: "p2",
          label: "Port 2",
          occupant: { id: "s2", currentPct: 70, targetPct: 80 },
        },
      ],
      queue: [
        { id: "q1", currentPct: 50, targetPct: 70 },
        { id: "q2", currentPct: 60, targetPct: 75 },
      ],
    };

    const sim = simulateStationWait(station, 12, {
      defaultBatteryKwh: 3,
      unplugDelayMin: 0,
    });

    assert.equal(sim.waitNowMin, 40);
    assert.equal(sim.waitOnArrivalMin, 28);
    assert.equal(sim.assignedPortId, "p1");
    assert.equal(sim.timeline.length, 4);
    assert.equal(sim.timeline[2].portId, "p2"); // q1
    assert.equal(sim.timeline[2].freeAtMin, 30);
    assert.equal(sim.timeline[3].portId, "p2"); // q2
    assert.equal(sim.timeline[3].freeAtMin, 45);
  });

  it("adds unplug delay after every occupied and queued scooter", () => {
    const station: Station = {
      id: "delay-station",
      name: "Delay Station",
      area: "Gandhipuram",
      coordinates: { lat: 11.02, lng: 76.96 },
      chargerKw: 1.8,
      isSample: true,
      ports: [
        {
          id: "p1",
          label: "Port 1",
          occupant: { id: "s1", currentPct: 70, targetPct: 80 }, // 10 + 5 = 15
        },
      ],
      queue: [
        { id: "q1", currentPct: 70, targetPct: 80 }, // starts 15, +10 +5 = 30
      ],
    };

    const sim = simulateStationWait(station, 6, {
      defaultBatteryKwh: 3,
      unplugDelayMin: 5,
    });

    assert.equal(sim.waitNowMin, 30);
    assert.equal(sim.waitOnArrivalMin, 24);
  });
});

describe("Unreachable station", () => {
  it("marks a station unreachable when road distance exceeds reach", () => {
    const farStation: Station = {
      id: "far-station",
      name: "Far Outskirts",
      area: "Outskirts",
      coordinates: { lat: 10.905, lng: 76.976 },
      chargerKw: 1.8,
      sampleRoadDistanceKm: 18,
      isSample: true,
      ports: [{ id: "f1", label: "Port 1", occupant: null }],
      queue: [],
    };

    // At 10% battery and 100 km range: reach = 100 * 0.1 * 0.8 = 8 km < 18 km
    const rider = createDefaultRider({ currentPct: 10, targetPct: 80 });
    const evalFar = evaluateStation(farStation, rider, {
      useSampleRoadDistance: true,
    });

    assert.equal(evalFar.reachKm, 8);
    assert.equal(evalFar.roadDistanceKm, 18);
    assert.equal(evalFar.reachable, false);
    assert.equal(evalFar.waitCategory, "unreachable");

    const ranking = evaluateAndRankStations([farStation], rider, {
      useSampleRoadDistance: true,
    });
    assert.equal(ranking.hasReachable, false);
    assert.equal(ranking.bestStationId, null);
    assert.equal(ranking.reachable.length, 0);
    assert.equal(ranking.unreachable.length, 1);
  });
});

describe("Wait log CSV export", () => {
  it("formats wait log entries with proper CSV header and escaping", () => {
    const csv = formatWaitLogsCsv([
      {
        id: "log-1",
        timestampIso: "2026-12-31T06:00:00.000Z",
        stationId: "station-a",
        stationName: 'Station A, "Gandhipuram"',
        estimatedWaitOnArrivalMin: 32.8,
        actualWaitMin: 35,
        deltaMin: 2.2,
        notes: "Slight delay",
      },
    ]);

    const lines = csv.split("\n");
    assert.equal(lines.length, 2);
    assert.ok(lines[0].includes("estimated_wait_on_arrival_min"));
    assert.ok(lines[1].includes('"Station A, ""Gandhipuram"""'));
    assert.ok(lines[1].includes("32.8,35,2.2,Slight delay"));
  });
});
