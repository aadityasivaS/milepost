import type { Place } from "@/domain/types";

const EARTH_RADIUS_KM = 6371.0088;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function hasCoordinates(
  place?: Pick<Place, "latitude" | "longitude"> | null
): place is Pick<Place, "latitude" | "longitude"> & {
  latitude: number;
  longitude: number;
} {
  return (
    !!place &&
    typeof place.latitude === "number" &&
    Number.isFinite(place.latitude) &&
    typeof place.longitude === "number" &&
    Number.isFinite(place.longitude)
  );
}

/**
 * Computes the great-circle distance in kilometres between two coordinates
 * using the haversine formula.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const rLat1 = toRadians(lat1);
  const rLat2 = toRadians(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

/**
 * Samples points along a great-circle arc between two coordinates.
 * Returns [longitude, latitude] tuples suitable for GeoJSON LineString.
 * Handles antimeridian crossing cleanly by returning multiple segments when needed.
 */
export function buildGreatCircleSegments(
  start: [number, number], // [lon, lat]
  end: [number, number],   // [lon, lat]
  steps = 48
): [number, number][][] {
  const [lon1Deg, lat1Deg] = start;
  const [lon2Deg, lat2Deg] = end;

  if (
    Math.abs(lon1Deg - lon2Deg) < 0.0001 &&
    Math.abs(lat1Deg - lat2Deg) < 0.0001
  ) {
    return [[start, end]];
  }

  const lat1 = toRadians(lat1Deg);
  const lon1 = toRadians(lon1Deg);
  const lat2 = toRadians(lat2Deg);
  const lon2 = toRadians(lon2Deg);

  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((lat1 - lat2) / 2) ** 2 +
          Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon1 - lon2) / 2) ** 2
      )
    );

  if (d < 1e-6) return [[start, end]];

  const points: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x =
      A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y =
      A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    const lat = toDegrees(Math.atan2(z, Math.sqrt(x * x + y * y)));
    const lon = toDegrees(Math.atan2(y, x));
    points.push([lon, lat]);
  }

  // Split if crossing the antimeridian so lines don't wrap horizontally across the whole map.
  const segments: [number, number][][] = [];
  let current: [number, number][] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const next = points[i];
    if (Math.abs(next[0] - prev[0]) > 180) {
      segments.push(current);
      current = [next];
    } else {
      current.push(next);
    }
  }
  if (current.length > 0) segments.push(current);
  return segments;
}

export function formatCoordinates(lat?: number, lon?: number): string {
  if (lat === undefined || lon === undefined || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return "No coordinates";
  }
  const latStr = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? "N" : "S"}`;
  const lonStr = `${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? "E" : "W"}`;
  return `${latStr}, ${lonStr}`;
}

export function kmToMiles(km: number): number {
  return km * 0.621371;
}

export function formatDistanceKm(km: number): string {
  if (km >= 100) return `${Math.round(km).toLocaleString()} km`;
  return `${(Math.round(km * 10) / 10).toLocaleString()} km`;
}

export function formatDurationMinutes(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

