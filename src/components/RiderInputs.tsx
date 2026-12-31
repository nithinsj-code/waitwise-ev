"use client";

import { useState } from "react";
import { BatteryCharging, ChevronDown, ChevronUp, MapPin, Navigation } from "lucide-react";
import type { RiderInput } from "@/lib/types";
import { calculateReachKm, roundTo } from "@/lib/calculations";
import { LOCATION_PRESETS } from "@/lib/storage";

interface RiderInputsProps {
  rider: RiderInput;
  onChange: (next: RiderInput) => void;
  isAtDefaultOrigin: boolean;
  onResetOrigin: () => void;
  vehicleFilter: "all" | "scooter" | "car";
  onVehicleFilterChange: (next: "all" | "scooter" | "car") => void;
  brandFilter: string;
  onBrandFilterChange: (next: string) => void;
  brandOptions: Array<{ brand: string; count: number }>;
  totalMatchingCount: number;
}

export default function RiderInputs({
  rider,
  onChange,
  isAtDefaultOrigin,
  onResetOrigin,
  vehicleFilter,
  onVehicleFilterChange,
  brandFilter,
  onBrandFilterChange,
  brandOptions,
  totalMatchingCount,
}: RiderInputsProps) {
  const [showAssumptions, setShowAssumptions] = useState(false);

  const reachKm = calculateReachKm(rider.rangeAt100Km, rider.currentPct);
  const effectiveTarget = Math.max(rider.currentPct, rider.targetPct);

  const handleCityChange = (presetId: string) => {
    const preset = LOCATION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onChange({
      ...rider,
      location: { lat: preset.lat, lng: preset.lng },
    });
  };

  const matchedPreset = LOCATION_PRESETS.find(
    (p) =>
      Math.abs(p.lat - rider.location.lat) < 0.001 &&
      Math.abs(p.lng - rider.location.lng) < 0.001
  );

  return (
    <aside className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-50 text-green-600">
          <BatteryCharging className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-gray-900">Rider Inputs</h2>
          <p className="text-xs text-gray-500">Enter battery &amp; location</p>
        </div>
      </div>

      {/* Battery % */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-medium text-gray-700">
          <label htmlFor="battery-pct">Current battery %</label>
          <span className="rounded bg-gray-100 px-1.5 py-0.5 font-semibold text-gray-900">
            {rider.currentPct}%
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            id="battery-pct"
            type="range"
            min={0}
            max={100}
            step={1}
            value={rider.currentPct}
            onChange={(e) => {
              const currentPct = Number(e.target.value);
              onChange({
                ...rider,
                currentPct,
                targetPct: Math.max(currentPct, rider.targetPct),
              });
            }}
            className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-200 accent-green-600"
          />
          <input
            type="number"
            aria-label="Current battery percentage number"
            min={0}
            max={100}
            value={rider.currentPct}
            onChange={(e) => {
              const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
              onChange({
                ...rider,
                currentPct: val,
                targetPct: Math.max(val, rider.targetPct),
              });
            }}
            className="w-16 rounded-lg border border-gray-300 px-2 py-1 text-right text-xs font-medium focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
          />
        </div>
      </div>

      {/* Target % */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-medium text-gray-700">
          <label htmlFor="target-pct">Target battery %</label>
          <span className="rounded bg-green-50 px-1.5 py-0.5 font-semibold text-green-700">
            {effectiveTarget}%
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            id="target-pct"
            type="range"
            min={0}
            max={100}
            step={1}
            value={effectiveTarget}
            onChange={(e) => {
              const val = Math.max(rider.currentPct, Number(e.target.value));
              onChange({ ...rider, targetPct: val });
            }}
            className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-200 accent-green-600"
          />
          <input
            type="number"
            aria-label="Target battery percentage number"
            min={rider.currentPct}
            max={100}
            value={effectiveTarget}
            onChange={(e) => {
              const val = Math.max(
                rider.currentPct,
                Math.min(100, Number(e.target.value) || rider.currentPct)
              );
              onChange({ ...rider, targetPct: val });
            }}
            className="w-16 rounded-lg border border-gray-300 px-2 py-1 text-right text-xs font-medium focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
          />
        </div>
      </div>

      {/* Reach summary */}
      <div className="rounded-xl border border-green-200 bg-green-50/70 p-3">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-medium text-green-800">Safe reach</span>
          <span className="text-lg font-bold text-green-700">
            {roundTo(reachKm, 1)} km
          </span>
        </div>
        <p className="mt-0.5 text-[11px] text-green-700/80">
          {rider.rangeAt100Km} km × {rider.currentPct}% × 0.8 buffer
        </p>
      </div>

      {/* Vehicle & Brand Filters */}
      <div className="space-y-2 border-t border-gray-100 pt-3">
        <div className="flex items-center justify-between text-xs font-medium text-gray-700">
          <span>Station filters</span>
          <span className="text-[11px] font-normal text-gray-500">
            {totalMatchingCount} stations
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
          {(
            [
              { id: "all", label: "All" },
              { id: "scooter", label: "Scooter" },
              { id: "car", label: "Car" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onVehicleFilterChange(opt.id)}
              className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                vehicleFilter === opt.id
                  ? "bg-white text-green-700 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by brand or operator"
          value={brandFilter}
          onChange={(e) => onBrandFilterChange(e.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
        >
          <option value="all">All brands / operators</option>
          {brandOptions.map((item) => (
            <option key={item.brand} value={item.brand}>
              {item.brand} ({item.count})
            </option>
          ))}
        </select>
      </div>

      {/* Location selector */}
      <div className="space-y-2 border-t border-gray-100 pt-3">
        <div className="flex items-center justify-between">
          <label
            htmlFor="city-select"
            className="flex items-center gap-1.5 text-xs font-medium text-gray-700"
          >
            <MapPin className="h-3.5 w-3.5 text-green-600" />
            Starting location
          </label>
          {!isAtDefaultOrigin && (
            <button
              type="button"
              onClick={onResetOrigin}
              className="text-[11px] font-medium text-green-700 hover:underline"
            >
              Reset to Centre
            </button>
          )}
        </div>
        <select
          id="city-select"
          value={matchedPreset?.id ?? "custom"}
          onChange={(e) => handleCityChange(e.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-800 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
        >
          {!matchedPreset && (
            <option value="custom">Custom map pin</option>
          )}
          <optgroup label="Coimbatore Areas">
            {LOCATION_PRESETS.filter((p) => p.region === "Coimbatore").map(
              (preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              )
            )}
          </optgroup>
          <optgroup label="Other Tamil Nadu Cities">
            {LOCATION_PRESETS.filter((p) => p.region === "Tamil Nadu").map(
              (preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              )
            )}
          </optgroup>
        </select>

        <div className="flex items-center gap-1.5 rounded-lg bg-gray-50 px-2.5 py-1.5 text-[11px] text-gray-600">
          <Navigation className="h-3 w-3 shrink-0 text-gray-400" />
          <span>
            {rider.location.lat.toFixed(4)}, {rider.location.lng.toFixed(4)}
          </span>
        </div>
        <p className="text-[11px] text-gray-500">
          Tip: Click anywhere on the map or drag the black pin.
        </p>
      </div>

      {/* Collapsible Scooter & Speed Assumptions */}
      <div className="border-t border-gray-100 pt-2">
        <button
          type="button"
          onClick={() => setShowAssumptions((prev) => !prev)}
          className="flex w-full items-center justify-between py-1 text-xs font-medium text-gray-600 hover:text-gray-900"
        >
          <span>Scooter &amp; trip assumptions</span>
          {showAssumptions ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        {showAssumptions && (
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            <label className="space-y-1 text-[11px] text-gray-600">
              <span>Speed (km/h)</span>
              <input
                type="number"
                min={5}
                max={80}
                value={rider.speedKmh}
                onChange={(e) =>
                  onChange({
                    ...rider,
                    speedKmh: Math.max(5, Number(e.target.value) || 25),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-2 py-1 text-xs text-gray-900"
              />
            </label>

            <label className="space-y-1 text-[11px] text-gray-600">
              <span>Unplug delay (min)</span>
              <input
                type="number"
                min={0}
                max={30}
                value={rider.unplugDelayMin}
                onChange={(e) =>
                  onChange({
                    ...rider,
                    unplugDelayMin: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-2 py-1 text-xs text-gray-900"
              />
            </label>

            <label className="space-y-1 text-[11px] text-gray-600">
              <span>Battery (kWh)</span>
              <input
                type="number"
                min={0.5}
                max={10}
                step={0.1}
                value={rider.batteryKwh}
                onChange={(e) =>
                  onChange({
                    ...rider,
                    batteryKwh: Math.max(0.5, Number(e.target.value) || 3),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-2 py-1 text-xs text-gray-900"
              />
            </label>

            <label className="space-y-1 text-[11px] text-gray-600">
              <span>100% range (km)</span>
              <input
                type="number"
                min={20}
                max={300}
                value={rider.rangeAt100Km}
                onChange={(e) =>
                  onChange({
                    ...rider,
                    rangeAt100Km: Math.max(20, Number(e.target.value) || 100),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-2 py-1 text-xs text-gray-900"
              />
            </label>
          </div>
        )}
      </div>
    </aside>
  );
}
