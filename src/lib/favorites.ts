import { currentHeadsign, currentStopKey } from './headsigns';
import { createStore } from './store';

/** One line towards one destination, at one stop. */
export type Bus = { stopId: string; routeId: string; headsign: string };
/** Places by name key, see lib/journeys.ts. */
export type Journey = { from: string; to: string };

export const sameBus = (a: Bus, b: Bus) =>
  a.stopId === b.stopId && a.routeId === b.routeId && a.headsign === b.headsign;
const sameJourney = (a: Journey, b: Journey) => a.from === b.from && a.to === b.to;

const buses = createStore<Bus[]>('favoriteBuses:v1', [], (saved) =>
  saved
    .map((bus) => ({ ...bus, headsign: currentHeadsign(bus.routeId, bus.headsign) }))
    .filter((bus, i, all) => all.findIndex((b) => sameBus(b, bus)) === i),
);
const journeys = createStore<Journey[]>('journeys:v1', [], (saved) =>
  saved.map(({ from, to }) => ({ from: currentStopKey(from), to: currentStopKey(to) })),
);

export function useFavorites() {
  const list = buses.use();
  return {
    buses: list,
    isFavorite: (bus: Bus) => list.some((b) => sameBus(b, bus)),
    toggle: (bus: Bus) => {
      const current = buses.get();
      buses.set(current.some((b) => sameBus(b, bus)) ? current.filter((b) => !sameBus(b, bus)) : [...current, bus]);
    },
  };
}

export function useJourneys() {
  return {
    journeys: journeys.use(),
    add: (journey: Journey) => {
      if (!journeys.get().some((j) => sameJourney(j, journey))) journeys.set([...journeys.get(), journey]);
    },
    remove: (journey: Journey) => journeys.set(journeys.get().filter((j) => !sameJourney(j, journey))),
  };
}
