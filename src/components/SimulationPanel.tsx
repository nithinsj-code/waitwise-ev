"use client";

import { useMemo, useState } from "react";
import { BarChart3, Plus, RotateCcw, SlidersHorizontal, Trash2 } from "lucide-react";
import type { HourlyArrivalSample, RiderInput, Station } from "@/lib/types";
import { estimateWaitByHour } from "@/lib/calculations";

interface SimulationPanelProps {
  stations: Station[];
  rider: RiderInput;
  hourlyArrivals: HourlyArrivalSample[];
  onStationsChange: (next: Station[]) => void;
  onRiderChange: (next: RiderInput) => void;
  onHourlyArrivalsChange: (next: HourlyArrivalSample[]) => void;
  onResetAll: () => void;
}

export default function SimulationPanel({
  stations,
  rider,
  hourlyArrivals,
  onStationsChange,
  onRiderChange,
  onHourlyArrivalsChange,
  onResetAll,
}: SimulationPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(stations[0]?.id ?? "");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredStations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return stations.slice(0, 60);
    return stations
      .filter((s) =>
        `${s.name} ${s.area} ${s.brand ?? ""} ${s.address ?? ""}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 60);
  }, [stations, searchQuery]);

  const station =
    stations.find((s) => s.id === selectedId) ?? stations[0] ?? null;

  const hourlyEstimates = useMemo(() => {
    if (!station) return [];
    return estimateWaitByHour(station, hourlyArrivals, {
      unplugDelayMin: rider.unplugDelayMin,
    });
  }, [station, hourlyArrivals, rider.unplugDelayMin]);

  const maxChartWait = Math.max(
    20,
    ...hourlyEstimates.map((h) => h.estimatedWaitMin)
  );

  const updateStation = (updated: Station) => {
    onStationsChange(
      stations.map((s) => (s.id === updated.id ? updated : s))
    );
  };

  const addStation = () => {
    const num = stations.length + 1;
    const newStation: Station = {
      id: `station-custom-${Date.now()}`,
      name: `Station ${num} — Custom (Sample)`,
      area: "Coimbatore",
      coordinates: {
        lat: Number((11.0168 + (Math.random() - 0.5) * 0.04).toFixed(5)),
        lng: Number((76.9558 + (Math.random() - 0.5) * 0.04).toFixed(5)),
      },
      chargerKw: 1.8,
      isSample: true,
      ports: [{ id: `p-${Date.now()}`, label: "Port 1", occupant: null }],
      queue: [],
    };
    onStationsChange([...stations, newStation]);
    setSelectedId(newStation.id);
  };

  const deleteStation = (id: string) => {
    if (stations.length <= 1) return;
    const next = stations.filter((s) => s.id !== id);
    onStationsChange(next);
    setSelectedId(next[0].id);
  };

  const addPort = () => {
    if (!station) return;
    const nextNum = station.ports.length + 1;
    updateStation({
      ...station,
      ports: [
        ...station.ports,
        {
          id: `${station.id}-p${Date.now()}`,
          label: `Port ${nextNum}`,
          occupant: null,
        },
      ],
    });
  };

  const addQueueScooter = () => {
    if (!station) return;
    const nextNum = station.queue.length + 1;
    updateStation({
      ...station,
      queue: [
        ...station.queue,
        {
          id: `${station.id}-q${Date.now()}`,
          label: `Queued Scooter #${nextNum}`,
          currentPct: 40,
          targetPct: 75,
        },
      ],
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-50 text-green-600">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-900">
              Simulation Panel
            </h1>
            <p className="text-xs text-gray-500">
              Edit stations, ports, queues, speed &amp; sample arrivals. Changes
              save automatically to localStorage.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset sample data
        </button>
      </div>

      {/* Global Speed & Unplug Delay */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-gray-600">
            Riding speed (km/h)
          </span>
          <input
            type="number"
            min={5}
            max={80}
            value={rider.speedKmh}
            onChange={(e) =>
              onRiderChange({
                ...rider,
                speedKmh: Math.max(5, Number(e.target.value) || 25),
              })
            }
            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
          />
        </label>

        <label className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-gray-600">
            Unplug delay (min)
          </span>
          <input
            type="number"
            min={0}
            max={30}
            value={rider.unplugDelayMin}
            onChange={(e) =>
              onRiderChange({
                ...rider,
                unplugDelayMin: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
          />
        </label>

        <label className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-gray-600">
            Default battery (kWh)
          </span>
          <input
            type="number"
            min={0.5}
            max={10}
            step={0.1}
            value={rider.batteryKwh}
            onChange={(e) =>
              onRiderChange({
                ...rider,
                batteryKwh: Math.max(0.5, Number(e.target.value) || 3),
              })
            }
            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
          />
        </label>

        <label className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-gray-600">
            Range at 100% (km)
          </span>
          <input
            type="number"
            min={20}
            max={300}
            value={rider.rangeAt100Km}
            onChange={(e) =>
              onRiderChange({
                ...rider,
                rangeAt100Km: Math.max(20, Number(e.target.value) || 100),
              })
            }
            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
          />
        </label>
      </div>

      {/* Main station editor */}
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Station list */}
        <div className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Stations ({stations.length})
            </h2>
            <button
              type="button"
              onClick={addStation}
              className="inline-flex items-center gap-1 rounded-md bg-green-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-green-700"
            >
              <Plus className="h-3 w-3" />
              Add
            </button>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search city, brand, name..."
            className="mb-2 w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
          />
          <div className="max-h-[420px] space-y-1 overflow-y-auto pr-1">
            {filteredStations.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`w-full rounded-xl px-3 py-2 text-left text-xs transition ${
                  station?.id === s.id
                    ? "bg-green-50 font-semibold text-green-800 ring-1 ring-green-200"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <div className="truncate">{s.name}</div>
                <div className="text-[11px] font-normal text-gray-500">
                  {s.ports.length} ports · {s.queue.length} queued · {s.chargerKw} kW
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Selected station fields */}
        {station && (
          <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div className="grid flex-1 gap-3 sm:grid-cols-3">
                <label className="sm:col-span-2">
                  <span className="text-xs font-medium text-gray-600">
                    Station name
                  </span>
                  <input
                    type="text"
                    value={station.name}
                    onChange={(e) =>
                      updateStation({ ...station, name: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                  />
                </label>

                <label>
                  <span className="text-xs font-medium text-gray-600">
                    Charger kW
                  </span>
                  <input
                    type="number"
                    min={0.5}
                    max={15}
                    step={0.1}
                    value={station.chargerKw}
                    onChange={(e) =>
                      updateStation({
                        ...station,
                        chargerKw: Math.max(0.5, Number(e.target.value) || 1.8),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                  />
                </label>
              </div>

              {stations.length > 1 && (
                <button
                  type="button"
                  onClick={() => deleteStation(station.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
            </div>

            {/* Ports editor */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">
                  Ports ({station.ports.length})
                </h3>
                <button
                  type="button"
                  onClick={addPort}
                  className="inline-flex items-center gap-1 rounded-lg border border-green-300 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add port
                </button>
              </div>

              <div className="space-y-2">
                {station.ports.map((port, idx) => (
                  <div
                    key={port.id}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs"
                  >
                    <span className="w-16 font-semibold text-gray-800">
                      {port.label}
                    </span>

                    <select
                      value={port.occupant ? "occupied" : "free"}
                      onChange={(e) => {
                        const occupied = e.target.value === "occupied";
                        updateStation({
                          ...station,
                          ports: station.ports.map((p) =>
                            p.id === port.id
                              ? {
                                  ...p,
                                  occupant: occupied
                                    ? {
                                        id: `${p.id}-s`,
                                        label: `Scooter #${idx + 1}`,
                                        currentPct: 30,
                                        targetPct: 70,
                                      }
                                    : null,
                                }
                              : p
                          ),
                        });
                      }}
                      className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium"
                    >
                      <option value="free">Free</option>
                      <option value="occupied">Occupied</option>
                    </select>

                    {port.occupant && (
                      <>
                        <label className="flex items-center gap-1.5 text-gray-600">
                          <span>Battery %</span>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={port.occupant.currentPct}
                            onChange={(e) => {
                              const currentPct = Math.max(
                                0,
                                Math.min(100, Number(e.target.value) || 0)
                              );
                              updateStation({
                                ...station,
                                ports: station.ports.map((p) =>
                                  p.id === port.id && p.occupant
                                    ? {
                                        ...p,
                                        occupant: {
                                          ...p.occupant,
                                          currentPct,
                                          targetPct: Math.max(
                                            currentPct,
                                            p.occupant.targetPct
                                          ),
                                        },
                                      }
                                    : p
                                ),
                              });
                            }}
                            className="w-16 rounded-lg border border-gray-300 bg-white px-2 py-1 text-right"
                          />
                        </label>

                        <label className="flex items-center gap-1.5 text-gray-600">
                          <span>Target %</span>
                          <input
                            type="number"
                            min={port.occupant.currentPct}
                            max={100}
                            value={port.occupant.targetPct}
                            onChange={(e) => {
                              const targetPct = Math.max(
                                port.occupant!.currentPct,
                                Math.min(100, Number(e.target.value) || 80)
                              );
                              updateStation({
                                ...station,
                                ports: station.ports.map((p) =>
                                  p.id === port.id && p.occupant
                                    ? {
                                        ...p,
                                        occupant: { ...p.occupant, targetPct },
                                      }
                                    : p
                                ),
                              });
                            }}
                            className="w-16 rounded-lg border border-gray-300 bg-white px-2 py-1 text-right"
                          />
                        </label>
                      </>
                    )}

                    {station.ports.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateStation({
                            ...station,
                            ports: station.ports.filter((p) => p.id !== port.id),
                          })
                        }
                        className="ml-auto rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-red-600"
                        aria-label={`Remove ${port.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Queue editor */}
            <div className="space-y-2.5 border-t border-gray-100 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">
                  Waiting queue ({station.queue.length})
                </h3>
                <button
                  type="button"
                  onClick={addQueueScooter}
                  className="inline-flex items-center gap-1 rounded-lg border border-green-300 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add queued scooter
                </button>
              </div>

              {station.queue.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 p-3 text-xs text-gray-500">
                  No scooters waiting in queue.
                </p>
              ) : (
                <div className="space-y-2">
                  {station.queue.map((q, idx) => (
                    <div
                      key={q.id}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs"
                    >
                      <span className="w-28 font-semibold text-gray-800">
                        Queue #{idx + 1}
                      </span>

                      <label className="flex items-center gap-1.5 text-gray-600">
                        <span>Battery %</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={q.currentPct}
                          onChange={(e) => {
                            const currentPct = Math.max(
                              0,
                              Math.min(100, Number(e.target.value) || 0)
                            );
                            updateStation({
                              ...station,
                              queue: station.queue.map((item) =>
                                item.id === q.id
                                  ? {
                                      ...item,
                                      currentPct,
                                      targetPct: Math.max(
                                        currentPct,
                                        item.targetPct
                                      ),
                                    }
                                  : item
                              ),
                            });
                          }}
                          className="w-16 rounded-lg border border-gray-300 bg-white px-2 py-1 text-right"
                        />
                      </label>

                      <label className="flex items-center gap-1.5 text-gray-600">
                        <span>Target %</span>
                        <input
                          type="number"
                          min={q.currentPct}
                          max={100}
                          value={q.targetPct}
                          onChange={(e) => {
                            const targetPct = Math.max(
                              q.currentPct,
                              Math.min(100, Number(e.target.value) || 80)
                            );
                            updateStation({
                              ...station,
                              queue: station.queue.map((item) =>
                                item.id === q.id
                                  ? { ...item, targetPct }
                                  : item
                              ),
                            });
                          }}
                          className="w-16 rounded-lg border border-gray-300 bg-white px-2 py-1 text-right"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() =>
                          updateStation({
                            ...station,
                            queue: station.queue.filter((item) => item.id !== q.id),
                          })
                        }
                        className="ml-auto rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-red-600"
                        aria-label={`Remove queue item ${idx + 1}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Estimated Wait by Time of Day chart */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-green-600" />
            <div>
              <h2 className="text-sm font-bold text-gray-900">
                Estimated Wait by Time of Day ({station?.name ?? "Station"})
              </h2>
              <p className="text-xs text-gray-500">
                Based on editable sample arrival rates (riders/hour) and{" "}
                {station?.ports.length ?? 1} port(s) at {station?.chargerKw ?? 1.8}{" "}
                kW. Every bar is a{" "}
                <span className="font-medium text-green-700">
                  simulated estimate, not live
                </span>
                .
              </p>
            </div>
          </div>
        </div>

        {/* Bar chart */}
        <div className="mt-5 overflow-x-auto">
          <div className="flex min-w-[680px] items-end gap-2 border-b border-gray-200 pb-2 pt-6">
            {hourlyEstimates.map((item) => {
              const heightPct = Math.max(
                4,
                Math.min(100, (item.estimatedWaitMin / maxChartWait) * 100)
              );
              const barColor =
                item.estimatedWaitMin <= 10
                  ? "bg-green-500"
                  : item.estimatedWaitMin <= 25
                  ? "bg-orange-400"
                  : "bg-orange-600";

              return (
                <div
                  key={item.hour}
                  className="flex flex-1 flex-col items-center gap-1"
                  title={`${item.label}: ${item.estimatedWaitMin} min wait (simulated estimate, not live) at ${item.arrivalsPerHour} arrivals/hr`}
                >
                  <span className="text-[10px] font-semibold text-gray-700">
                    {item.estimatedWaitMin}m
                  </span>
                  <div className="flex h-36 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-[32px] rounded-t-md transition-all ${barColor}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-gray-500">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Editable arrival rates */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-9">
          {hourlyArrivals.map((sample) => (
            <label
              key={sample.hour}
              className="rounded-lg border border-gray-200 bg-gray-50 p-2 text-center"
            >
              <span className="block text-[10px] font-medium text-gray-600">
                {sample.label}
              </span>
              <input
                type="number"
                min={0}
                max={20}
                step={0.1}
                value={sample.arrivalsPerHour}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onHourlyArrivalsChange(
                    hourlyArrivals.map((h) =>
                      h.hour === sample.hour
                        ? { ...h, arrivalsPerHour: val }
                        : h
                    )
                  );
                }}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-1 py-0.5 text-center text-[11px] font-semibold text-gray-900"
              />
              <span className="block text-[9px] text-gray-400">riders/hr</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
