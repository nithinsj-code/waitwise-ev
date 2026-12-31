"use client";

import { useState } from "react";
import { ClipboardList, Download, Plus, Trash2 } from "lucide-react";
import type { StationEvaluation, WaitLogEntry } from "@/lib/types";
import { formatWaitLogsCsv, roundTo } from "@/lib/calculations";

interface WaitLogPanelProps {
  evaluations: StationEvaluation[];
  logs: WaitLogEntry[];
  onAddLog: (entry: WaitLogEntry) => void;
  onDeleteLog: (id: string) => void;
  onClearLogs: () => void;
}

export default function WaitLogPanel({
  evaluations,
  logs,
  onAddLog,
  onDeleteLog,
  onClearLogs,
}: WaitLogPanelProps) {
  const [selectedStationId, setSelectedStationId] = useState<string>(
    evaluations[0]?.station.id ?? ""
  );
  const [actualWaitMin, setActualWaitMin] = useState<string>("0");
  const [notes, setNotes] = useState<string>("");

  const selectedEval =
    evaluations.find((e) => e.station.id === selectedStationId) ??
    evaluations[0] ??
    null;

  const avgEstimated =
    logs.length > 0
      ? roundTo(
          logs.reduce((acc, l) => acc + l.estimatedWaitOnArrivalMin, 0) /
            logs.length,
          1
        )
      : 0;
  const avgActual =
    logs.length > 0
      ? roundTo(
          logs.reduce((acc, l) => acc + l.actualWaitMin, 0) / logs.length,
          1
        )
      : 0;
  const avgDelta =
    logs.length > 0
      ? roundTo(
          logs.reduce((acc, l) => acc + l.deltaMin, 0) / logs.length,
          1
        )
      : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEval) return;
    const actual = Math.max(0, Number(actualWaitMin) || 0);
    const est = selectedEval.wait.waitOnArrivalMin;
    const entry: WaitLogEntry = {
      id: `log-${Date.now()}`,
      timestampIso: new Date().toISOString(),
      stationId: selectedEval.station.id,
      stationName: selectedEval.station.name,
      estimatedWaitOnArrivalMin: est,
      actualWaitMin: roundTo(actual, 2),
      deltaMin: roundTo(actual - est, 2),
      notes: notes.trim() || undefined,
    };
    onAddLog(entry);
    setNotes("");
    setActualWaitMin("0");
  };

  const handleExportCsv = () => {
    if (logs.length === 0) return;
    const csv = formatWaitLogsCsv(logs);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `waitwise-ev-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-50 text-green-600">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-900">
              Wait Log &amp; CSV Export
            </h1>
            <p className="text-xs text-gray-500">
              Log your actual wait against the estimated wait on arrival (
              <span className="font-medium text-gray-700">
                simulated estimate, not live
              </span>
              ). Saved in localStorage.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={logs.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={onClearLogs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Add new log form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
      >
        <h2 className="mb-3 text-sm font-semibold text-gray-900">
          Log actual wait
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.4fr_auto] lg:items-end">
          <label className="space-y-1 text-xs text-gray-600">
            <span className="font-medium">Station</span>
            <select
              value={selectedEval?.station.id ?? ""}
              onChange={(e) => setSelectedStationId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-900"
            >
              {evaluations.map((ev) => (
                <option key={ev.station.id} value={ev.station.id}>
                  {ev.station.name} (est. {ev.wait.waitOnArrivalMin} min)
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1 text-xs text-gray-600">
            <span className="font-medium">Est. on arrival</span>
            <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs font-semibold text-green-800">
              {selectedEval?.wait.waitOnArrivalMin ?? 0} min
            </div>
          </div>

          <label className="space-y-1 text-xs text-gray-600">
            <span className="font-medium">Actual wait (min)</span>
            <input
              type="number"
              min={0}
              max={240}
              step={0.1}
              required
              value={actualWaitMin}
              onChange={(e) => setActualWaitMin(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-900 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
            />
          </label>

          <label className="space-y-1 text-xs text-gray-600">
            <span className="font-medium">Notes (optional)</span>
            <input
              type="text"
              placeholder="e.g. Unplug took longer"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-gray-900 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
            />
          </label>

          <button
            type="submit"
            disabled={!selectedEval}
            className="inline-flex h-[34px] items-center justify-center gap-1.5 rounded-lg bg-green-600 px-4 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Save
          </button>
        </div>
        <p className="mt-2 text-[11px] text-gray-500">
          Estimated wait on arrival is a{" "}
          <span className="font-medium text-green-700">
            simulated estimate, not live
          </span>
          .
        </p>
      </form>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-gray-500">Entries logged</div>
          <div className="mt-1 text-2xl font-bold text-gray-900">
            {logs.length}
          </div>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-gray-500">Avg. estimated wait</div>
          <div className="mt-1 text-2xl font-bold text-gray-900">
            {avgEstimated} min
          </div>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-gray-500">Avg. actual wait</div>
          <div className="mt-1 text-2xl font-bold text-gray-900">
            {avgActual} min
          </div>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="text-xs text-gray-500">Avg. diff (actual − est)</div>
          <div
            className={`mt-1 text-2xl font-bold ${
              avgDelta > 2
                ? "text-orange-600"
                : avgDelta < -2
                ? "text-green-700"
                : "text-gray-900"
            }`}
          >
            {avgDelta > 0 ? `+${avgDelta}` : avgDelta} min
          </div>
        </div>
      </div>

      {/* Logged entries table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {logs.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-500">
            No wait logs yet. Record an actual wait above or from any station&apos;s
            detail screen.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-[11px] uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Time</th>
                  <th className="px-4 py-3 font-medium">Station</th>
                  <th className="px-4 py-3 font-medium">
                    Est. wait (simulated)
                  </th>
                  <th className="px-4 py-3 font-medium">Actual wait</th>
                  <th className="px-4 py-3 font-medium">Diff</th>
                  <th className="px-4 py-3 font-medium">Notes</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50/70">
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                      {new Date(entry.timestampIso).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {entry.stationName}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {entry.estimatedWaitOnArrivalMin} min
                    </td>
                    <td className="px-4 py-3 font-semibold text-gray-900">
                      {entry.actualWaitMin} min
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          entry.deltaMin > 2
                            ? "bg-orange-50 text-orange-700"
                            : entry.deltaMin < -2
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {entry.deltaMin > 0
                          ? `+${entry.deltaMin}`
                          : entry.deltaMin}{" "}
                        min
                      </span>
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3 text-gray-500">
                      {entry.notes ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteLog(entry.id)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600"
                        aria-label="Delete log entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
