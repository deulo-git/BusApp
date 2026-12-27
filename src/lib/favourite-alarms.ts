import type { Bus, Journey } from './favorites';
import { type Place, leg } from './journeys';
import type { Network } from './types';

export type Favourite = { bus: Bus } | { journey: Journey };

/** Whether this bus is one of those the favourite shows. */
function shows(network: Network, places: Map<string, Place>, favourite: Favourite, bus: Bus): boolean {
  if ('bus' in favourite) return favourite.bus.stopId === bus.stopId && favourite.bus.routeId === bus.routeId && favourite.bus.headsign === bus.headsign;
  const [from, to] = [places.get(favourite.journey.from), places.get(favourite.journey.to)];
  if (!from || !to) return false;
  return network.patterns.some((p) => {
    if (p.routeId !== bus.routeId || p.headsign !== bus.headsign) return false;
    const ends = leg(p.stopIds, from, to);
    return ends !== null && p.stopIds[ends[0]] === bus.stopId;
  });
}

/** The alarms that go with a favourite when it is removed: its own, unless another one left shows them too. */
export function alarmsOnlyOf<A extends Bus>(network: Network, places: Map<string, Place>, alarms: A[], removed: Favourite, left: Favourite[]): A[] {
  return alarms.filter((alarm) => shows(network, places, removed, alarm) && !left.some((one) => shows(network, places, one, alarm)));
}
