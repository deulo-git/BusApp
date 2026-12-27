import { timetableForDay } from './schedule';
import type { Network, Pattern, Route } from './types';

/** Everything a line does towards one destination on a given day. */
export type Direction = {
  headsign: string;
  /** The variant with most trips that day: the one to draw on the map. */
  main: Pattern;
  /** True when some trips that day follow another path than `main`. */
  hasVariants: boolean;
  /** Departures by first stop, busiest origin first. Seconds of the service day. */
  origins: { stopId: string; times: number[] }[];
};

/**
 * Directions of a line, busiest first. Real feeds have many path variants per
 * destination; they are merged here. Destinations without service that day are
 * dropped, unless the line does not run at all.
 */
export function directionsForDay(network: Network, routeId: string, date: Date): Direction[] {
  const groups = new Map<string, { pattern: Pattern; times: number[] }[]>();
  for (const pattern of network.patterns) {
    if (pattern.routeId !== routeId) continue;
    const variants = groups.get(pattern.headsign) ?? [];
    variants.push({ pattern, times: timetableForDay(network, pattern.id, date) });
    groups.set(pattern.headsign, variants);
  }

  const directions = [...groups].map(([headsign, variants]) => {
    variants.sort(
      (a, b) => b.times.length - a.times.length || b.pattern.trips.length - a.pattern.trips.length,
    );
    const running = variants.filter((v) => v.times.length > 0);
    const origins = new Map<string, number[]>();
    for (const { pattern, times } of running) {
      const stopId = pattern.stopIds[0];
      origins.set(stopId, [...(origins.get(stopId) ?? []), ...times]);
    }
    return {
      headsign,
      main: variants[0].pattern,
      hasVariants: running.length > 1,
      origins: [...origins]
        .map(([stopId, times]) => ({ stopId, times: times.sort((a, b) => a - b) }))
        .sort((a, b) => b.times.length - a.times.length),
      today: running.reduce((sum, v) => sum + v.times.length, 0),
      total: variants.reduce((sum, v) => sum + v.pattern.trips.length, 0),
    };
  });

  const runningToday = directions.filter((d) => d.today > 0);
  return (runningToday.length > 0 ? runningToday : directions)
    .sort((a, b) => b.today - a.today || b.total - a.total)
    .map(({ headsign, main, hasVariants, origins }) => ({ headsign, main, hasVariants, origins }));
}

type StopLine = { route: Route; headsigns: string[] };
/** Worked out once: long lists ask for every stop. */
const known = new WeakMap<Network, Map<string, StopLine[]>>();

/** Lines that can be boarded at a stop and where they go, to tell apart stops with the same name. */
export function linesFromStop(network: Network, stopId: string): StopLine[] {
  const stops = known.get(network) ?? new Map<string, StopLine[]>();
  known.set(network, stops);
  const before = stops.get(stopId);
  if (before) return before;
  const headsigns = new Map<string, Set<string>>();
  for (const pattern of network.patterns) {
    if (!pattern.stopIds.slice(0, -1).includes(stopId)) continue;
    const set = headsigns.get(pattern.routeId) ?? new Set<string>();
    set.add(pattern.headsign);
    headsigns.set(pattern.routeId, set);
  }
  const lines = network.routes
    .filter((route) => headsigns.has(route.id))
    .map((route) => ({ route, headsigns: [...headsigns.get(route.id)!] }));
  stops.set(stopId, lines);
  return lines;
}
