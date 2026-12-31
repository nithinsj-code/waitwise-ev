"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { ClipboardList, Map, SlidersHorizontal } from "lucide-react";
import type {
  HourlyArrivalSample,
  RiderInput,
  Station,
  WaitLogEntry,
} from "@/lib/types";
import {
  COIMBATORE_CENTER,
  calculateReachKm,
  evaluateAndRankStations,
  isAtOrigin,
} from "@/lib/calculations";
import {
  DEFAULT_RIDER_INPUT,
  getDefaultHourlyArrivals,
  getDefaultStations,
  loadHourlyArrivals,
  loadRiderInput,
  loadStations,
  loadWaitLogs,
  resetAllStoredData,
  saveHourlyArrivals,
  saveRiderInput,
  saveStations,
  saveWaitLogs,
} from "@/lib/storage";
import RiderInputs from "./RiderInputs";
import StationList from "./StationList";
import StationDetail from "./StationDetail";
import SimulationPanel from "./SimulationPanel";
import WaitLogPanel from "./WaitLogPanel";

const StationMap = dynamic(() => import("./StationMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[420px] items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 text-sm text-gray-500">
      Loading OpenStreetMap...
    </div>
  ),
});

type ActiveTab = "rider" | "simulation" | "logs";

export default function WaitWiseApp() {
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>("rider");
  const [stations, setStations] = useState<Station[]>(() => getDefaultStations());
  const [rider, setRider] = useState<RiderInput>(() => DEFAULT_RIDER_INPUT);
  const [hourlyArrivals, setHourlyArrivals] = useState<HourlyArrivalSample[]>(
    () => getDefaultHourlyArrivals()
  );
  const [waitLogs, setWaitLogs] = useState<WaitLogEntry[]>([]);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    "station-b"
  );
  const [detailStationId, setDetailStationId] = useState<string | null>(null);
  const [vehicleFilter, setVehicleFilter] = useState<"all" | "scooter" | "car">("all");
  const [brandFilter, setBrandFilter] = useState<string>("all");

  // Hydrate from localStorage on client mount.
  useEffect(() => {
    setStations(loadStations());
    setRider(loadRiderInput());
    setHourlyArrivals(loadHourlyArrivals());
    setWaitLogs(loadWaitLogs());
    setHydrated(true);
  }, []);

  // Persist rider, arrivals, and logs to localStorage.
  // Stations are persisted only when edited via Simulation Panel to avoid rewriting 2.6k entries unnecessarily.
  useEffect(() => {
    if (!hydrated) return;
    saveRiderInput(rider);
  }, [rider, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveHourlyArrivals(hourlyArrivals);
  }, [hourlyArrivals, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveWaitLogs(waitLogs);
  }, [waitLogs, hydrated]);

  const handleStationsChange = (next: Station[]) => {
    setStations(next);
    saveStations(next);
  };

  const brandOptions = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of stations) {
      if (
        vehicleFilter !== "all" &&
        s.vehicleType &&
        s.vehicleType !== "both" &&
        s.vehicleType !== vehicleFilter
      ) {
        continue;
      }
      const b = s.brand ?? "Other";
      counts[b] = (counts[b] ?? 0) + 1;
    }
    return Object.entries(counts)
      .map(([brand, count]) => ({ brand, count }))
      .sort((a, b) => b.count - a.count);
  }, [stations, vehicleFilter]);

  const filteredStations = useMemo(() => {
    return stations.filter((s) => {
      if (
        vehicleFilter !== "all" &&
        s.vehicleType &&
        s.vehicleType !== "both" &&
        s.vehicleType !== vehicleFilter
      ) {
        return false;
      }
      if (brandFilter !== "all" && (s.brand ?? "Other") !== brandFilter) {
        return false;
      }
      return true;
    });
  }, [stations, vehicleFilter, brandFilter]);

  const atDefaultOrigin = isAtOrigin(rider.location, COIMBATORE_CENTER);
  const reachKm = calculateReachKm(rider.rangeAt100Km, rider.currentPct);

  const ranking = useMemo(
    () =>
      evaluateAndRankStations(filteredStations, rider, {
        useSampleRoadDistance: atDefaultOrigin,
      }),
    [filteredStations, rider, atDefaultOrigin]
  );

  // Keep selectedStationId valid.
  useEffect(() => {
    if (
      selectedStationId &&
      ranking.ranked.some((e) => e.station.id === selectedStationId)
    ) {
      return;
    }
    setSelectedStationId(ranking.bestStationId ?? ranking.ranked[0]?.station.id ?? null);
  }, [ranking, selectedStationId]);

  const detailEvaluation = detailStationId
    ? ranking.ranked.find((e) => e.station.id === detailStationId) ?? null
    : null;

  const handleResetAll = () => {
    const defaults = resetAllStoredData();
    setStations(defaults.stations);
    setRider(defaults.rider);
    setHourlyArrivals(defaults.hourlyArrivals);
    setSelectedStationId("station-b");
    setDetailStationId(null);
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-50/60">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="WaitWise EV logo"
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl border border-green-100 bg-white object-contain p-0.5 shadow-sm"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-gray-900">
                  WaitWise EV
                </h1>
                <span className="hidden rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700 sm:inline-block">
                  Tamil Nadu · Sample Data
                </span>
              </div>
              <p className="text-[11px] text-gray-500">
                Every wait is a{" "}
                <strong className="font-medium text-gray-700">
                  simulated estimate, not live
                </strong>
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1 rounded-xl border border-gray-200 bg-gray-50 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("rider")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "rider"
                  ? "bg-white text-green-700 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <Map className="h-3.5 w-3.5" />
              Rider View
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("simulation")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "simulation"
                  ? "bg-white text-green-700 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Simulation Panel
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("logs")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "logs"
                  ? "bg-white text-green-700 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Wait Logs
              {waitLogs.length > 0 && (
                <span className="rounded-full bg-green-100 px-1.5 py-0.5 text-[10px] font-bold text-green-700">
                  {waitLogs.length}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1">
        {activeTab === "rider" ? (
          <div className="mx-auto grid max-w-[1600px] gap-4 p-4 lg:h-[calc(100vh-4.5rem)] lg:grid-cols-[290px_1fr_340px]">
            {/* Left: Rider inputs */}
            <div className="lg:overflow-y-auto">
              <RiderInputs
                rider={rider}
                onChange={setRider}
                isAtDefaultOrigin={atDefaultOrigin}
                onResetOrigin={() =>
                  setRider({ ...rider, location: { ...COIMBATORE_CENTER } })
                }
                vehicleFilter={vehicleFilter}
                onVehicleFilterChange={(next) => {
                  setVehicleFilter(next);
                  setBrandFilter("all");
                }}
                brandFilter={brandFilter}
                onBrandFilterChange={setBrandFilter}
                brandOptions={brandOptions}
                totalMatchingCount={filteredStations.length}
              />
            </div>

            {/* Centre: Large Leaflet Map */}
            <div className="min-h-[420px] lg:min-h-0">
              <StationMap
                riderLocation={rider.location}
                reachKm={reachKm}
                evaluations={ranking.ranked}
                selectedStationId={selectedStationId}
                onSelectStation={(id) => {
                  setSelectedStationId(id);
                }}
                onSelectLocation={(coords) =>
                  setRider({ ...rider, location: coords })
                }
              />
            </div>

            {/* Right: Ranked station list */}
            <div className="lg:min-h-0">
              <StationList
                reachable={ranking.reachable}
                unreachable={ranking.unreachable}
                bestStationId={ranking.bestStationId}
                selectedStationId={selectedStationId}
                onSelectStation={(id) => setSelectedStationId(id)}
                onOpenDetail={(id) => {
                  setSelectedStationId(id);
                  setDetailStationId(id);
                }}
              />
            </div>
          </div>
        ) : activeTab === "simulation" ? (
          <SimulationPanel
            stations={stations}
            rider={rider}
            hourlyArrivals={hourlyArrivals}
            onStationsChange={handleStationsChange}
            onRiderChange={setRider}
            onHourlyArrivalsChange={setHourlyArrivals}
            onResetAll={handleResetAll}
          />
        ) : (
          <WaitLogPanel
            evaluations={ranking.ranked}
            logs={waitLogs}
            onAddLog={(entry) => setWaitLogs((prev) => [entry, ...prev])}
            onDeleteLog={(id) =>
              setWaitLogs((prev) => prev.filter((item) => item.id !== id))
            }
            onClearLogs={() => setWaitLogs([])}
          />
        )}
      </main>

      {/* Station Detail Modal */}
      {detailEvaluation && (
        <StationDetail
          evaluation={detailEvaluation}
          rider={rider}
          onClose={() => setDetailStationId(null)}
          onLogWait={(entry) => setWaitLogs((prev) => [entry, ...prev])}
        />
      )}
    </div>
  );
}
