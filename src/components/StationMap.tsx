"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Coordinates, StationEvaluation } from "@/lib/types";
import { calculateReachCircleRadiusKm } from "@/lib/calculations";

interface StationMapProps {
  riderLocation: Coordinates;
  reachKm: number;
  evaluations: StationEvaluation[];
  selectedStationId: string | null;
  onSelectStation: (stationId: string) => void;
  onSelectLocation: (coords: Coordinates) => void;
}

function getMarkerColor(category: StationEvaluation["waitCategory"]): {
  fill: string;
  stroke: string;
} {
  switch (category) {
    case "low":
      return { fill: "#16a34a", stroke: "#14532d" };
    case "moderate":
    case "long":
      return { fill: "#ea580c", stroke: "#7c2d12" };
    case "unreachable":
    default:
      return { fill: "#9ca3af", stroke: "#4b5563" };
  }
}

export default function StationMap({
  riderLocation,
  reachKm,
  evaluations,
  selectedStationId,
  onSelectStation,
  onSelectLocation,
}: StationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectLocationRef = useRef(onSelectLocation);
  const onSelectStationRef = useRef(onSelectStation);

  onSelectLocationRef.current = onSelectLocation;
  onSelectStationRef.current = onSelectStation;

  // Initialize Leaflet map once.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [riderLocation.lat, riderLocation.lng],
      zoom: 12,
      zoomControl: true,
      preferCanvas: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      onSelectLocationRef.current({
        lat: Number(e.latlng.lat.toFixed(5)),
        lng: Number(e.latlng.lng.toFixed(5)),
      });
    });

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    // Ensure map sizes correctly after mount/layout.
    setTimeout(() => {
      map.invalidateSize();
    }, 100);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-center gently when rider moves significantly away from current map view.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const center = map.getCenter();
    const dist = map.distance(center, [riderLocation.lat, riderLocation.lng]);
    if (dist > 15000) {
      map.setView([riderLocation.lat, riderLocation.lng], 12, { animate: true });
    }
  }, [riderLocation.lat, riderLocation.lng]);

  // Redraw overlays when inputs, stations, or selection change.
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Reach circle (radius = reach / 1.3 in km -> converted to meters).
    const reachCircleKm = calculateReachCircleRadiusKm(reachKm);
    if (reachCircleKm > 0) {
      L.circle([riderLocation.lat, riderLocation.lng], {
        radius: reachCircleKm * 1000,
        color: "#16a34a",
        weight: 2,
        dashArray: "6 6",
        fillColor: "#22c55e",
        fillOpacity: 0.08,
        interactive: false,
      }).addTo(group);
    }

    // Approximate dashed line to the chosen station.
    const selectedEval = evaluations.find(
      (e) => e.station.id === selectedStationId
    );
    if (selectedEval) {
      const lineColor = selectedEval.reachable ? "#16a34a" : "#6b7280";
      const line = L.polyline(
        [
          [riderLocation.lat, riderLocation.lng],
          [
            selectedEval.station.coordinates.lat,
            selectedEval.station.coordinates.lng,
          ],
        ],
        {
          color: lineColor,
          weight: 3,
          dashArray: "8 6",
          opacity: 0.9,
        }
      ).addTo(group);

      const midLat =
        (riderLocation.lat + selectedEval.station.coordinates.lat) / 2;
      const midLng =
        (riderLocation.lng + selectedEval.station.coordinates.lng) / 2;
      const approxTag = selectedEval.isDirectRoadDistance
        ? `${selectedEval.roadDistanceKm} km (sample road dist.)`
        : `~${selectedEval.roadDistanceKm} km (approx.)`;

      L.marker([midLat, midLng], {
        interactive: false,
        icon: L.divIcon({
          className: "waitwise-route-label",
          html: `<div style="background:#ffffff;border:1px solid ${lineColor};color:#111827;padding:2px 6px;border-radius:9999px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.12);transform:translate(-50%,-50%);">${approxTag}</div>`,
          iconSize: [0, 0],
        }),
      }).addTo(group);

      // Don't let line clicks steal focus unnecessarily
      line.bringToBack();
    }

    // Station markers.
    for (const ev of evaluations) {
      const isSelected = ev.station.id === selectedStationId;
      const colors = getMarkerColor(ev.waitCategory);

      const marker = L.circleMarker(
        [ev.station.coordinates.lat, ev.station.coordinates.lng],
        {
          radius: isSelected ? 12 : 9,
          color: isSelected ? "#111827" : colors.stroke,
          weight: isSelected ? 3 : 2,
          fillColor: colors.fill,
          fillOpacity: ev.reachable ? 0.92 : 0.65,
        }
      ).addTo(group);

      const statusLabel = !ev.reachable
        ? "Out of reach"
        : ev.waitCategory === "low"
        ? "Low wait"
        : "Longer wait";

      const popupHtml = `
        <div style="min-width:190px;line-height:1.4;">
          <div style="font-weight:700;font-size:13px;color:#111827;">${ev.station.name}</div>
          <div style="font-size:11px;color:#6b7280;margin-bottom:4px;">${ev.station.brand ? `<strong>${ev.station.brand}</strong> · ` : ""}${ev.station.area} · ${ev.station.chargerKw} kW · ${statusLabel}</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:12px;margin-bottom:6px;">
            <div><span style="color:#6b7280;">Wait now:</span> <strong>${ev.wait.waitNowMin} min</strong></div>
            <div><span style="color:#6b7280;">On arrival:</span> <strong>${ev.wait.waitOnArrivalMin} min</strong></div>
            <div><span style="color:#6b7280;">Road dist.:</span> <strong>${ev.isDirectRoadDistance ? "" : "~"}${ev.roadDistanceKm} km</strong></div>
            <div><span style="color:#6b7280;">Total:</span> <strong>${ev.totalMin} min</strong></div>
          </div>
          <div style="font-size:10px;color:#15803d;background:#f0fdf4;border:1px solid #bbf7d0;padding:2px 6px;border-radius:6px;display:inline-block;">
            Simulated estimate, not live
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectStationRef.current(ev.station.id);
      });
    }

    // Rider location marker on top.
    const riderIcon = L.divIcon({
      className: "waitwise-rider-marker",
      html: `<div style="width:18px;height:18px;border-radius:9999px;background:#111827;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    const riderMarker = L.marker([riderLocation.lat, riderLocation.lng], {
      icon: riderIcon,
      draggable: true,
      zIndexOffset: 1000,
    }).addTo(group);

    riderMarker.bindTooltip("Your location (drag or click map)", {
      direction: "top",
      offset: [0, -10],
    });

    riderMarker.on("dragend", () => {
      const pos = riderMarker.getLatLng();
      onSelectLocationRef.current({
        lat: Number(pos.lat.toFixed(5)),
        lng: Number(pos.lng.toFixed(5)),
      });
    });
  }, [riderLocation, reachKm, evaluations, selectedStationId]);

  const reachCircleKm = calculateReachCircleRadiusKm(reachKm);

  return (
    <div className="relative flex h-full min-h-[420px] w-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div ref={containerRef} className="h-full min-h-[420px] w-full flex-1" />

      {/* Map legend overlay */}
      <div className="pointer-events-auto absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white/95 px-3 py-2 text-xs text-gray-700 shadow-sm backdrop-blur">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-green-600" />
          Low wait (≤10 min)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-orange-600" />
          Longer wait (&gt;10 min)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-gray-400" />
          Out of reach
        </span>
        <span className="flex items-center gap-1.5 border-l border-gray-200 pl-3 text-gray-500">
          Reach radius: {reachCircleKm.toFixed(1)} km (straight-line)
        </span>
      </div>

      <div className="pointer-events-none absolute right-3 top-3 z-[400] rounded-lg border border-gray-200 bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-gray-600 shadow-sm">
        Click map or drag pin to set location
      </div>
    </div>
  );
}
