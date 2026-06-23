"use client";

import { useEffect, useRef, useState } from "react";
import type { LocationMapProps } from "./location-map-types";

// Minimal Leaflet types to avoid needing @types/leaflet
interface LeafletMap {
  remove: () => void;
  setView: (center: [number, number], zoom: number) => LeafletMap;
  fitBounds: (bounds: unknown, options?: { padding: [number, number] }) => void;
}
interface LeafletMarker {
  addTo: (map: LeafletMap) => LeafletMarker;
  bindPopup: (html: string) => LeafletMarker;
}
interface LeafletLayer {
  addTo: (map: LeafletMap) => LeafletLayer;
}
interface LeafletModule {
  map: (el: HTMLElement, opts?: Record<string, unknown>) => LeafletMap;
  tileLayer: (url: string, opts: Record<string, unknown>) => LeafletLayer;
  marker: (latlng: [number, number], opts?: Record<string, unknown>) => LeafletMarker;
  circle: (latlng: [number, number], opts: Record<string, unknown>) => LeafletLayer;
  latLngBounds: (latlngs: [number, number][]) => unknown;
  divIcon: (opts: Record<string, unknown>) => unknown;
  Icon: {
    Default: {
      prototype: Record<string, unknown>;
      mergeOptions: (opts: Record<string, unknown>) => void;
    };
  };
}

let leafletPromise: Promise<LeafletModule> | null = null;

function loadLeaflet(): Promise<LeafletModule> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("window not available"));
  }
  if ((window as unknown as Record<string, unknown>).L) {
    return Promise.resolve((window as unknown as Record<string, unknown>).L as LeafletModule);
  }
  if (leafletPromise) return leafletPromise;

  leafletPromise = new Promise<LeafletModule>((resolve, reject) => {
    // Load CSS
    const cssId = "leaflet-css";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
    // Load JS
    const scriptId = "leaflet-js";
    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = () => {
        const L = (window as unknown as Record<string, unknown>).L as LeafletModule;
        if (L) resolve(L);
        else reject(new Error("Leaflet failed to initialize"));
      };
      script.onerror = () => reject(new Error("Failed to load Leaflet script"));
      document.head.appendChild(script);
    } else {
      const check = setInterval(() => {
        const L = (window as unknown as Record<string, unknown>).L as LeafletModule;
        if (L) {
          clearInterval(check);
          resolve(L);
        }
      }, 50);
    }
  });
  return leafletPromise;
}

export function LocationMapImpl({
  userLat,
  userLng,
  officeLat,
  officeLng,
  radius = 100,
  className,
}: LocationMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;
    let cancelled = false;

    loadLeaflet()
      .then((L) => {
        if (cancelled || !mapRef.current || mapInstanceRef.current) return;

        // Fix default marker icon for leaflet in bundlers
        delete L.Icon.Default.prototype["_getIconUrl"];
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
          iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
          shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        });

        // Create map centered on user location
        const map = L.map(mapRef.current, {
          zoomControl: true,
          attributionControl: true,
        }).setView([userLat, userLng], 16);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(map);

        // User marker (blue)
        const userIcon = L.divIcon({
          html: `<div style="background: #0ea5e9; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 6px rgba(0,0,0,0.4);"></div>`,
          className: "user-location-marker",
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });
        L.marker([userLat, userLng], { icon: userIcon })
          .addTo(map)
          .bindPopup("<b>Lokasi Anda</b>");

        // Office marker + radius circle (if office location provided)
        if (
          officeLat !== undefined &&
          officeLng !== undefined &&
          !isNaN(officeLat) &&
          !isNaN(officeLng) &&
          officeLat !== 0
        ) {
          const officeIcon = L.divIcon({
            html: `<div style="background: #f59e0b; width: 22px; height: 22px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 6px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; color: white; font-size: 12px; font-weight: bold;">●</div>`,
            className: "office-location-marker",
            iconSize: [22, 22],
            iconAnchor: [11, 11],
          });
          L.marker([officeLat, officeLng], { icon: officeIcon })
            .addTo(map)
            .bindPopup("<b>Lokasi Kantor</b>");

          // Radius circle — merah batas radius toko
          L.circle([officeLat, officeLng], {
            color: "#ef4444",
            fillColor: "#ef4444",
            fillOpacity: 0.08,
            weight: 2,
            radius: radius,
          }).addTo(map);

          // Fit bounds to include both markers
          const bounds = L.latLngBounds([
            [userLat, userLng],
            [officeLat, officeLng],
          ]);
          map.fitBounds(bounds, { padding: [40, 40] });
        }

        mapInstanceRef.current = map;
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Gagal memuat peta");
      });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch {
          // ignore
        }
        mapInstanceRef.current = null;
      }
    };
  }, [userLat, userLng, officeLat, officeLng, radius]);

  if (error) {
    return (
      <div
        className={
          className ??
          "h-48 w-full rounded-lg overflow-hidden border bg-muted flex items-center justify-center text-xs text-muted-foreground p-4 text-center"
        }
      >
        {error}
      </div>
    );
  }

  return (
    <div
      ref={mapRef}
      className={className ?? "h-48 w-full rounded-lg overflow-hidden border"}
      style={{ zIndex: 0 }}
    />
  );
}
