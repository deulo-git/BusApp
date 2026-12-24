import type { Network, Pattern, Route, Stop } from '@/lib/types';

import raw from './network.json';

export const network = raw as unknown as Network;

const stopsById = new Map(network.stops.map((s) => [s.id, s]));
const routesById = new Map(network.routes.map((r) => [r.id, r]));

export function getStop(id: string): Stop | undefined {
  return stopsById.get(id);
}

export function getRoute(id: string): Route | undefined {
  return routesById.get(id);
}

export function patternsForRoute(routeId: string): Pattern[] {
  return network.patterns.filter((p) => p.routeId === routeId);
}

/** Routes that serve a stop, in line-number order. */
export function routesAtStop(stopId: string): Route[] {
  const ids = new Set(network.patterns.filter((p) => p.stopIds.includes(stopId)).map((p) => p.routeId));
  return network.routes.filter((r) => ids.has(r.id));
}
