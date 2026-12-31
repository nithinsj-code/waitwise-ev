"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Zap } from "lucide-react";
import type { StationEvaluation } from "@/lib/types";

interface StationListProps {
  reachable: StationEvaluation[];
  unreachable: StationEvaluation[];
  bestStationId: string | null;
  selectedStationId: string | null;
  onSelectStation: (stationId: string) => void;
  onOpenDetail: (stationId: string) => void;
}

function badgeClasses(category: StationEvaluation["waitCategory"]): string {
  switch (category) {
    case "low":
      return "bg-green-50 text-green-700 border-green-200";
    case "moderate":
    case "long":
      return "bg-orange-50 text-orange-700 border-orange-200";
    default:
      return "bg-gray-100 text-gray-500 border-gray-200";
  }
}

export default function StationList({
  reachable,
  unreachable,
  bestStationId,
  selectedStationId,
  onSelectStation,
  onOpenDetail,
}: StationListProps) {
  const [visibleCount, setVisibleCount] = useState(60);
  const shownReachable = reachable.slice(0, visibleCount);
  const shownUnreachable = unreachable.slice(0, 20);
  return (
    <aside className="flex max-h-[calc(100vh-7.5rem)] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-100 p-4 pb-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">
            Ranked Stations
          </h2>
          <span className="rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-medium text-green-700">
            {reachable.length} reachable
          </span>
        </div>
        <p className="mt-0.5 text-[11px] text-gray-500">
          Sorted by lowest total (travel + arrival wait + charge). All waits are{" "}
          <span className="font-medium text-gray-700">
            simulated estimate, not live
          </span>
          .
        </p>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {reachable.length === 0 ? (
          <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-center">
            <AlertTriangle className="mx-auto h-6 w-6 text-orange-600" />
            <h3 className="mt-2 text-sm font-semibold text-orange-900">
              No stations are reachable
            </h3>
            <p className="mt-1 text-xs text-orange-800/80">
              Your current safe reach doesn&apos;t cover any sample stations. Try
              increasing battery % or choosing a location in Coimbatore.
            </p>
          </div>
        ) : (
          <>
          {shownReachable.map((ev, idx) => {
            const isBest = ev.station.id === bestStationId;
            const isSelected = ev.station.id === selectedStationId;

            return (
              <div
                key={ev.station.id}
                onClick={() => onSelectStation(ev.station.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectStation(ev.station.id);
                  }
                }}
                className={`cursor-pointer rounded-xl border p-3 transition ${
                  isSelected
                    ? "border-green-600 bg-green-50/40 ring-1 ring-green-600/30"
                    : "border-gray-200 bg-white hover:border-green-300"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-gray-400">
                        #{idx + 1}
                      </span>
                      <h3 className="truncate text-xs font-semibold text-gray-900">
                        {ev.station.name}
                      </h3>
                    </div>
                    <p className="mt-0.5 text-[11px] text-gray-500">
                      {ev.station.brand ? `${ev.station.brand} · ` : ""}
                      {ev.station.vehicleType === "scooter"
                        ? "2W"
                        : ev.station.vehicleType === "both"
                        ? "2W & 4W"
                        : "4W"}{" "}
                      · {ev.isDirectRoadDistance ? "" : "~"}
                      {ev.roadDistanceKm} km road · {ev.station.ports.length}{" "}
                      {ev.station.ports.length === 1 ? "port" : "ports"} ·{" "}
                      {ev.station.chargerKw} kW
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-bold text-gray-900">
                      {ev.totalMin} min
                    </div>
                    <div className="text-[10px] text-gray-500">total</div>
                  </div>
                </div>

                {isBest && (
                  <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-green-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                    <CheckCircle2 className="h-3 w-3" />
                    Lowest total time
                  </div>
                )}

                <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg bg-gray-50 p-2 text-center text-[11px]">
                  <div>
                    <div className="text-gray-500">Wait now</div>
                    <div className="font-semibold text-gray-900">
                      {ev.wait.waitNowMin} min
                    </div>
                  </div>
                  <div
                    className={`rounded border px-1 py-0.5 ${badgeClasses(
                      ev.waitCategory
                    )}`}
                  >
                    <div className="text-[10px] opacity-80">On arrival</div>
                    <div className="font-bold">
                      {ev.wait.waitOnArrivalMin} min
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500">Charge</div>
                    <div className="font-semibold text-gray-900">
                      {ev.myChargingMin} min
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
                  <span className="inline-flex items-center gap-1 text-green-700">
                    <Clock className="h-3 w-3" />
                    simulated estimate, not live
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenDetail(ev.station.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-green-200 bg-white px-2 py-1 text-[11px] font-medium text-green-700 hover:bg-green-50"
                  >
                    <Zap className="h-3 w-3" />
                    Details
                  </button>
                </div>
              </div>
            );
          })}
          {reachable.length > visibleCount && (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 60)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
            >
              Show more ({reachable.length - visibleCount} remaining)
            </button>
          )}
          </>
        )}

        {/* Unreachable section */}
        {unreachable.length > 0 && (
          <div className="pt-2">
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              Out of reach ({unreachable.length}
              {unreachable.length > 20 ? ", showing nearest 20" : ""})
            </h3>
            <div className="space-y-2">
              {shownUnreachable.map((ev) => (
                <div
                  key={ev.station.id}
                  onClick={() => onSelectStation(ev.station.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectStation(ev.station.id);
                    }
                  }}
                  className={`cursor-pointer rounded-xl border p-2.5 opacity-75 transition hover:opacity-100 ${
                    ev.station.id === selectedStationId
                      ? "border-gray-500 bg-gray-100"
                      : "border-gray-200 bg-gray-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-gray-600">
                        {ev.station.name}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {ev.isDirectRoadDistance ? "" : "~"}
                        {ev.roadDistanceKm} km road &gt; {ev.reachKm} km reach
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[10px] font-medium text-gray-500">
                      Out of reach
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-gray-400">
                    Wait now: {ev.wait.waitNowMin} min (simulated estimate, not live)
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
