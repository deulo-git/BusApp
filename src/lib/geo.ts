import type { Stop } from './types';

const EARTH_RADIUS_M = 6371000;

/** Great-circle distance in metres. */
export function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
}

export type NearbyStop = Stop & { distance: number };

export function nearestStops(
  stops: Stop[],
  lat: number,
  lon: number,
  { limit = 5, maxMeters = 800 } = {},
): NearbyStop[] {
  return stops
    .map((stop) => ({ ...stop, distance: distanceMeters(lat, lon, stop.lat, stop.lon) }))
    .filter((stop) => stop.distance <= maxMeters)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
}

/** Time to walk there: streets are about a third longer than a straight line, at 4.5 km/h. */
export const walkMinutes = (meters: number) => Math.ceil((meters * 1.3) / 75);

/** "120 m" or "1,2 km". Catalan and Spanish use a decimal comma. */
export function formatDistance(meters: number, decimalSeparator = ','): string {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  return `${(meters / 1000).toFixed(1).replace('.', decimalSeparator)} km`;
}

/** Photos of the street at that point, in Google Maps. It needs no key, but it does need a connection. */
export const streetViewUrl = ({ lat, lon }: { lat: number; lon: number }) => `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}`;
