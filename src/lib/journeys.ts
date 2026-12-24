import { datedTrips } from './active-trips';
import { nearestStops } from './geo';
import { normalize } from './search';
import type { Network } from './types';

/** Stops that share a name (one per side of the street) are one place to the rider. */
export type Place = { key: string; name: string; stopIds: string[] };

export function placesOf(network: Network): Map<string, Place> {
  const places = new Map<string, Place>();
  for (const stop of network.stops) {
    const key = normalize(stop.name);
    const place = places.get(key) ?? { key, name: stop.name, stopIds: [] };
    place.stopIds.push(stop.id);
    places.set(key, place);
  }
  return places;
}

/** The closest places, by their closest stop. */
export function nearestPlaces(network: Network, places: Map<string, Place>, lat: number, lon: number, limit: number): { place: Place; distance: number }[] {
  const found = new Map<string, { place: Place; distance: number }>();
  for (const stop of nearestStops(network.stops, lat, lon, { limit: Infinity, maxMeters: Infinity })) {
    const place = places.get(normalize(stop.name));
    if (place && !found.has(place.key)) found.set(place.key, { place, distance: stop.distance });
    if (found.size === limit) break;
  }
  return [...found.values()];
}

export type Ride = { routeId: string; headsign: string; fromStopId: string; departs: Date; arrives: Date };

/** Where a bus goes from `from` to `to`: boarding as late and leaving as early as possible. */
function leg(stopIds: string[], from: Place, to: Place): [number, number] | null {
  let board = -1;
  for (let i = 0; i < stopIds.length; i++) {
    if (from.stopIds.includes(stopIds[i])) board = i;
    else if (board >= 0 && to.stopIds.includes(stopIds[i])) return [board, i];
  }
  return null;
}

/** Next buses of any line that go from one place to another without changing. */
export function directRides(
  network: Network,
  from: Place,
  to: Place,
  now: Date,
  { limit = 5, horizonMinutes = 20 * 60 } = {},
): Ride[] {
  const horizon = now.getTime() + horizonMinutes * 60000;
  const rides: Ride[] = [];
  for (const { pattern, trip, dayStart } of datedTrips(network, now, (p) => leg(p.stopIds, from, to) !== null)) {
    const [board, alight] = leg(pattern.stopIds, from, to)!;
    const departs = dayStart + trip.times[board] * 1000;
    if (departs < now.getTime() || departs > horizon) continue;
    rides.push({
      routeId: pattern.routeId,
      headsign: pattern.headsign,
      fromStopId: pattern.stopIds[board],
      departs: new Date(departs),
      arrives: new Date(dayStart + trip.times[alight] * 1000),
    });
  }
  return rides.sort((a, b) => a.departs.getTime() - b.departs.getTime()).slice(0, limit);
}

/** Keys of the places with a direct bus from `from`. */
export function reachableFrom(network: Network, from: Place): Set<string> {
  const names = new Map(network.stops.map((s) => [s.id, normalize(s.name)]));
  const keys = new Set<string>();
  for (const { stopIds } of network.patterns) {
    const board = stopIds.findIndex((id) => from.stopIds.includes(id));
    if (board < 0) continue;
    stopIds.slice(board + 1).forEach((id) => keys.add(names.get(id)!));
  }
  keys.delete(from.key);
  return keys;
}
