"use client";

import { useEffect, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  ClipboardPlus,
  Clock,
  Pause,
  Play,
  RotateCcw,
  X,
  Zap,
} from "lucide-react";
import type { RiderInput, StationEvaluation, WaitLogEntry } from "@/lib/types";
import { roundTo } from "@/lib/calculations";

interface StationDetailProps {
  evaluation: StationEvaluation;
  rider: RiderInput;
  onClose: () => void;
  onLogWait?: (entry: WaitLogEntry) => void;
}

function formatSeconds(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function StationDetail({
  evaluation,
  rider,
  onClose,
  onLogWait,
}: StationDetailProps) {
  const { station, wait } = evaluation;
  const totalChargeSeconds = Math.max(0, Math.round(evaluation.myChargingMin * 60));

  const [remainingSeconds, setRemainingSeconds] = useState(totalChargeSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [showCompleteAlert, setShowCompleteAlert] = useState(false);
  const [actualWaitInput, setActualWaitInput] = useState<string>(
    String(wait.waitOnArrivalMin)
  );
  const [logSavedBanner, setLogSavedBanner] = useState(false);

  // Reset timer if user opens a different station or charging duration changes.
  useEffect(() => {
    setRemainingSeconds(totalChargeSeconds);
    setIsRunning(false);
    setShowCompleteAlert(false);
  }, [station.id, totalChargeSeconds]);

  useEffect(() => {
    if (!isRunning) return;
    if (remainingSeconds <= 0) {
      setIsRunning(false);
      setShowCompleteAlert(true);
      return;
    }

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setShowCompleteAlert(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning, remainingSeconds]);

  const progressPct =
    totalChargeSeconds > 0
      ? Math.min(100, ((totalChargeSeconds - remainingSeconds) / totalChargeSeconds) * 100)
      : 100;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="station-detail-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="station-detail-title"
                className="text-lg font-bold text-gray-900"
              >
                {station.name}
              </h2>
              <span className="rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-[11px] font-medium text-green-700">
                simulated estimate, not live
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              {station.address ?? station.area} · {station.ports.length}{" "}
              {station.ports.length === 1 ? "port" : "ports"} ·{" "}
              {station.chargerKw} kW
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close station details"
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* In-app charging complete alert */}
          {showCompleteAlert && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-green-300 bg-green-50 p-4 text-green-900">
              <div className="flex items-start gap-2.5">
                <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
                <div>
                  <h3 className="text-sm font-bold">
                    Charging complete alert!
                  </h3>
                  <p className="mt-0.5 text-xs text-green-800">
                    Your simulated charging session at {station.name} has
                    reached your target of {rider.targetPct}%. Please unplug to
                    free {wait.assignedPortLabel} for the next rider.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCompleteAlert(false)}
                className="rounded p-1 text-green-700 hover:bg-green-100"
                aria-label="Dismiss alert"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Key metrics row */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <div className="text-[11px] text-gray-500">Travel time</div>
              <div className="mt-0.5 text-lg font-bold text-gray-900">
                {evaluation.travelMin} min
              </div>
              <div className="text-[10px] text-gray-500">
                {evaluation.isDirectRoadDistance ? "" : "~"}
                {evaluation.roadDistanceKm} km @ {rider.speedKmh} km/h
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <div className="text-[11px] text-gray-500">Wait now</div>
              <div className="mt-0.5 text-lg font-bold text-gray-900">
                {wait.waitNowMin} min
              </div>
              <div className="text-[10px] text-green-700">
                simulated estimate, not live
              </div>
            </div>

            <div className="rounded-xl border border-green-200 bg-green-50 p-3">
              <div className="text-[11px] text-green-800">Wait on arrival</div>
              <div className="mt-0.5 text-lg font-bold text-green-700">
                {wait.waitOnArrivalMin} min
              </div>
              <div className="text-[10px] text-green-700/90">
                simulated estimate, not live
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <div className="text-[11px] text-gray-500">My charging</div>
              <div className="mt-0.5 text-lg font-bold text-gray-900">
                {evaluation.myChargingMin} min
              </div>
              <div className="text-[10px] text-gray-500">
                {rider.currentPct}% → {rider.targetPct}%
              </div>
            </div>
          </div>

          {/* Total bar */}
          <div className="rounded-xl border border-gray-200 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-gray-800">
                Total trip + arrival wait + charging
              </span>
              <span className="text-base font-bold text-green-700">
                {evaluation.totalMin} min
              </span>
            </div>
            <p className="mt-1 text-[11px] text-gray-500">
              {evaluation.travelMin} min travel + {wait.waitOnArrivalMin} min
              arrival wait + {evaluation.myChargingMin} min charging ={" "}
              {evaluation.totalMin} min. Assigned port:{" "}
              <strong className="text-gray-800">
                {wait.assignedPortLabel}
              </strong>
              .
            </p>
          </div>

          {/* Wait calculation explanation */}
          <div className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
              <Clock className="h-4 w-4 text-green-600" />
              How this wait is calculated
            </h3>

            <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 text-xs text-gray-700">
              <ul className="space-y-1.5">
                <li>
                  <strong>1. Road distance:</strong>{" "}
                  {evaluation.isDirectRoadDistance
                    ? `${evaluation.roadDistanceKm} km (direct sample road distance for Coimbatore centre reference).`
                    : `${evaluation.straightLineKm} km straight-line × 1.3 = ~${evaluation.roadDistanceKm} km approximate road distance.`}
                </li>
                <li>
                  <strong>2. Travel time:</strong> {evaluation.roadDistanceKm}{" "}
                  km ÷ {rider.speedKmh} km/h × 60 ={" "}
                  <strong>{evaluation.travelMin} min</strong>.
                </li>
                <li>
                  <strong>3. Port &amp; queue simulation:</strong> Each scooter
                  takes the first port to free. Unplug delay is{" "}
                  <strong>{wait.unplugDelayMin} min</strong> per scooter.
                  Earliest port frees at <strong>{wait.waitNowMin} min</strong>.
                </li>
                <li>
                  <strong>4. Wait on arrival:</strong> max(0, {wait.waitNowMin}{" "}
                  − {evaluation.travelMin}) ={" "}
                  <strong>{wait.waitOnArrivalMin} min</strong> (never negative).
                </li>
                <li>
                  <strong>5. My charging time (linear assumption):</strong>{" "}
                  {rider.batteryKwh} kWh × ({rider.targetPct}% −{" "}
                  {rider.currentPct}%) ÷ 100 ÷ {station.chargerKw} kW × 60 ={" "}
                  <strong>{evaluation.myChargingMin} min</strong>.
                </li>
              </ul>
            </div>

            {/* Timeline table */}
            {wait.timeline.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-800">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                All ports are currently free — 0 min wait (simulated estimate,
                not live).
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-[11px] uppercase text-gray-500">
                    <tr>
                      <th className="px-3 py-2 font-medium">Port</th>
                      <th className="px-3 py-2 font-medium">Scooter</th>
                      <th className="px-3 py-2 font-medium">Charge</th>
                      <th className="px-3 py-2 font-medium">Window</th>
                      <th className="px-3 py-2 font-medium">Free at</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {wait.timeline.map((step) => (
                      <tr key={`${step.portId}-${step.scooterId}`}>
                        <td className="px-3 py-2 font-medium text-gray-900">
                          {step.portLabel}
                        </td>
                        <td className="px-3 py-2 text-gray-700">
                          {step.scooterLabel}{" "}
                          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600">
                            {step.source === "plugged_in"
                              ? "plugged in"
                              : "queue"}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-gray-600">
                          {step.currentPct}% → {step.targetPct}% (
                          {step.chargingMin}m
                          {step.unplugDelayMin > 0
                            ? ` + ${step.unplugDelayMin}m unplug`
                            : ""}
                          )
                        </td>
                        <td className="px-3 py-2 text-gray-600">
                          {step.startMin}m → {step.freeAtMin}m
                        </td>
                        <td className="px-3 py-2 font-semibold text-gray-900">
                          {step.freeAtMin} min
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Start Charging Countdown */}
          <div className="rounded-xl border border-green-200 bg-green-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-green-600" />
                <h3 className="text-sm font-semibold text-gray-900">
                  Start charging countdown
                </h3>
              </div>
              <span className="font-mono text-2xl font-bold text-green-700">
                {formatSeconds(remainingSeconds)}
              </span>
            </div>

            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-green-100">
              <div
                className="h-full rounded-full bg-green-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {!isRunning ? (
                <button
                  type="button"
                  disabled={totalChargeSeconds === 0}
                  onClick={() => {
                    if (remainingSeconds === 0) {
                      setRemainingSeconds(totalChargeSeconds);
                    }
                    setShowCompleteAlert(false);
                    setIsRunning(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  {remainingSeconds < totalChargeSeconds && remainingSeconds > 0
                    ? "Resume countdown"
                    : "Start charging"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsRunning(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                >
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setRemainingSeconds(totalChargeSeconds);
                  setShowCompleteAlert(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setRemainingSeconds(0);
                  setShowCompleteAlert(true);
                }}
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-green-300 bg-white px-3 py-2 text-xs font-medium text-green-700 hover:bg-green-50"
              >
                <BellRing className="h-3.5 w-3.5" />
                Test completion alert
              </button>
            </div>
          </div>

          {/* Phase 2: Quick log actual wait vs estimate */}
          {onLogWait && (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-gray-900">
                    Log actual wait vs. estimate
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Compare against {wait.waitOnArrivalMin} min on arrival
                    (simulated estimate, not live).
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={240}
                    step={0.1}
                    aria-label="Actual wait minutes"
                    value={actualWaitInput}
                    onChange={(e) => setActualWaitInput(e.target.value)}
                    className="w-20 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-900"
                  />
                  <span className="text-xs text-gray-500">min</span>
                  <button
                    type="button"
                    onClick={() => {
                      const actual = Math.max(0, Number(actualWaitInput) || 0);
                      onLogWait({
                        id: `log-${Date.now()}`,
                        timestampIso: new Date().toISOString(),
                        stationId: station.id,
                        stationName: station.name,
                        estimatedWaitOnArrivalMin: wait.waitOnArrivalMin,
                        actualWaitMin: roundTo(actual, 2),
                        deltaMin: roundTo(actual - wait.waitOnArrivalMin, 2),
                      });
                      setLogSavedBanner(true);
                      window.setTimeout(() => setLogSavedBanner(false), 3000);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                  >
                    <ClipboardPlus className="h-3.5 w-3.5" />
                    Save log
                  </button>
                </div>
              </div>
              {logSavedBanner && (
                <p className="mt-2 text-[11px] font-medium text-green-700">
                  Saved to Wait Logs! You can view or export CSV from the top
                  bar.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
