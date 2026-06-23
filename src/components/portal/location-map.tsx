"use client";

import dynamic from "next/dynamic";
import type { LocationMapProps } from "./location-map-types";

// Use next/dynamic with ssr: false to avoid leaflet's window reference during SSR
const LocationMapImpl = dynamic(
  () => import("./location-map-impl").then((mod) => mod.LocationMapImpl),
  {
    ssr: false,
    loading: () => (
      <div className="h-48 w-full rounded-lg overflow-hidden border bg-muted flex items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    ),
  }
);

export function LocationMap(props: LocationMapProps) {
  return <LocationMapImpl {...props} />;
}
