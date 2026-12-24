import { placesOf } from '@/lib/journeys';
import type { Network, Route, Stop } from '@/lib/types';

import raw from './network.json';
import { interruptions } from './service-notices';

const data = raw as unknown as Network;

export const network: Network = {
  ...data,
  // The feed writes "pl. Poeta Marquina" and "av. Ramon Folch 9 (TMG)"; names start a line in the app.
  stops: data.stops.map((s) => ({ ...s, name: s.name.charAt(0).toUpperCase() + s.name.slice(1).replace(/ \(TMG\)$/, '') })),
  interruptions: data.isSample ? [] : interruptions,
};

export const places = placesOf(network);

const stopsById = new Map(network.stops.map((s) => [s.id, s]));
const routesById = new Map(network.routes.map((r) => [r.id, r]));

export function getStop(id: string): Stop | undefined {
  return stopsById.get(id);
}

export function getRoute(id: string): Route | undefined {
  return routesById.get(id);
}
