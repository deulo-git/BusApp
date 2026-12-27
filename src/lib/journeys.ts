import { datedTrips } from './active-trips';
import { distanceMeters, nearestStops } from './geo';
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

/** Stops this close count as the same place for the way back. */
const SAME_PLACE_METERS = 400;

/**
 * The way back. The stop across the street often has another name, so when the very same
 * two have no direct bus it looks for the closest pair that does, leaving out pairs with
 * far fewer buses than the best one (a line that only runs on Sundays, say).
 */
export function wayBack(network: Network, places: Map<string, Place>, from: Place, to: Place): { from: Place; to: Place } {
  const direct = reachableFrom(network, to);
  if (direct.has(from.key)) return { from: to, to: from };
  const stops = new Map(network.stops.map((s) => [s.id, s]));
  const around = (place: Place) =>
    [...places.values()].flatMap((other) => {
      const meters = Math.min(
        ...place.stopIds.flatMap((a) => other.stopIds.map((b) => distanceMeters(stops.get(a)!.lat, stops.get(a)!.lon, stops.get(b)!.lat, stops.get(b)!.lon))),
      );
      return meters <= SAME_PLACE_METERS ? [{ place: other, meters }] : [];
    });
  const ends = around(from);
  const pairs = around(to).flatMap((start) => {
    const reachable = reachableFrom(network, start.place);
    return ends.filter((end) => reachable.has(end.place.key)).map((end) => ({ from: start.place, to: end.place, meters: start.meters + end.meters }));
  });
  const counted = pairs.map((pair) => ({
    ...pair,
    trips: network.patterns.reduce((sum, p) => sum + (leg(p.stopIds, pair.from, pair.to) ? p.trips.length : 0), 0),
  }));
  const most = Math.max(...counted.map((pair) => pair.trips));
  const best = counted.filter((pair) => pair.trips >= most / 2).sort((a, b) => a.meters - b.meters)[0];
  return best ? { from: best.from, to: best.to } : { from: to, to: from };
}

export type Ride = {
  routeId: string;
  patternId: string;
  headsign: string;
  fromStopId: string;
  /** From where it is boarded to where it is left. */ stopIds: string[];
  departs: Date;
  arrives: Date;
};

/** What to look for at the stop where a ride is boarded. */
export const busOf = ({ fromStopId, routeId, headsign }: Ride) => ({ stopId: fromStopId, routeId, headsign });

/** Where a bus goes from `from` to `to`: boarding as late and leaving as early as possible. */
export function leg(stopIds: string[], from: Place, to: Place): [number, number] | null {
  let board = -1;
  for (let i = 0; i < stopIds.length; i++) {
    if (from.stopIds.includes(stopIds[i])) board = i;
    else if (board >= 0 && to.stopIds.includes(stopIds[i])) return [board, i];
  }
  return null;
}

/** The part of the route a rider travels, as [lat, lon] pairs. */
export function ridePath(network: Network, ride: Pick<Ride, 'patternId' | 'stopIds'>): [number, number][] {
  const stops = ride.stopIds.map((id) => network.stops.find((s) => s.id === id)!);
  const shape = network.patterns.find((p) => p.id === ride.patternId)?.shape ?? [];
  const closest = (to: { lat: number; lon: number }, from: number) => {
    let best = from;
    let meters = Infinity;
    for (let i = from; i < shape.length; i++) {
      const away = distanceMeters(shape[i][0], shape[i][1], to.lat, to.lon);
      if (away < meters) [best, meters] = [i, away];
    }
    return best;
  };
  const start = closest(stops[0], 0);
  const end = closest(stops[stops.length - 1], start);
  // Without a shape, or on a loop that confuses the ends: straight from stop to stop.
  return end > start ? shape.slice(start, end + 1) : stops.map((s) => [s.lat, s.lon]);
}

/** Next buses of any line that go from one place to another without changing. */
export function directRides(network: Network, from: Place, to: Place, now: Date, { limit = 5, horizonMinutes = 20 * 60 } = {}): Ride[] {
  const horizon = now.getTime() + horizonMinutes * 60000;
  const rides: Ride[] = [];
  for (const { pattern, trip, dayStart } of datedTrips(network, now, (p) => leg(p.stopIds, from, to) !== null)) {
    const [board, alight] = leg(pattern.stopIds, from, to)!;
    const departs = dayStart + trip.times[board] * 1000;
    if (departs < now.getTime() || departs > horizon) continue;
    rides.push({
      routeId: pattern.routeId,
      patternId: pattern.id,
      headsign: pattern.headsign,
      stopIds: pattern.stopIds.slice(board, alight + 1),
      fromStopId: pattern.stopIds[board],
      departs: new Date(departs),
      arrives: new Date(dayStart + trip.times[alight] * 1000),
    });
  }
  return rides.sort((a, b) => a.departs.getTime() - b.departs.getTime()).slice(0, limit);
}

/** Ids of the lines that go from one place to another without changing, whatever the day. */
export function directLines(network: Network, from: Place, to: Place): string[] {
  const ids = new Set(network.patterns.filter((p) => leg(p.stopIds, from, to)).map((p) => p.routeId));
  return network.routes.filter((r) => ids.has(r.id)).map((r) => r.id);
}

/** Keys of the places with a direct bus to `to`. */
export function originsFor(network: Network, to: Place): Set<string> {
  const names = new Map(network.stops.map((s) => [s.id, normalize(s.name)]));
  const keys = new Set<string>();
  for (const { stopIds } of network.patterns) {
    const alight = stopIds.findLastIndex((id) => to.stopIds.includes(id));
    stopIds.slice(0, Math.max(alight, 0)).forEach((id) => keys.add(names.get(id)!));
  }
  keys.delete(to.key);
  return keys;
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
