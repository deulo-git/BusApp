import { currentHeadsign, currentStopKey } from './headsigns';
import { createStore } from './store';
import { takeOut } from './take-out';

/** One line towards one destination, at one stop. */
export type Bus = { stopId: string; routeId: string; headsign: string };
/** Places by name key, see lib/journeys.ts. */
export type Journey = { from: string; to: string; /** The user's own name for it. */ name?: string };

export const sameBus = (a: Bus, b: Bus) =>
  a.stopId === b.stopId && a.routeId === b.routeId && a.headsign === b.headsign;
export const sameJourney = (a: Journey, b: Journey) => a.from === b.from && a.to === b.to;

const buses = createStore<Bus[]>('favoriteBuses:v1', [], (saved) =>
  saved
    .map((bus) => ({ ...bus, headsign: currentHeadsign(bus.routeId, bus.headsign) }))
    .filter((bus, i, all) => all.findIndex((b) => sameBus(b, bus)) === i),
);
const journeys = createStore<Journey[]>('journeys:v1', [], (saved) =>
  saved.map(({ from, to, ...rest }) => ({ ...rest, from: currentStopKey(from), to: currentStopKey(to) })),
);

/** Buses of one stop. Only trips are saved now: these are from before, and stay until the user removes them. */
export function useFavorites() {
  const list = buses.use();
  const loaded = buses.useLoaded();
  return {
    /** Before this, an empty list only means that it has not been read yet. */
    loaded,
    buses: list,
    /** Returns the undo. */
    remove: (bus: Bus) => takeOut(buses, (b) => sameBus(b, bus)),
  };
}

export function useJourneys() {
  const list = journeys.use();
  const loaded = journeys.useLoaded();
  return {
    loaded,
    journeys: list,
    nameOfJourney: (journey: Journey) => list.find((j) => sameJourney(j, journey))?.name,
    /** An empty name takes it away. */
    rename: ({ from, to }: Journey, name: string) =>
      journeys.set(journeys.get().map((j) => (sameJourney(j, { from, to }) ? { from, to, ...(name.trim() ? { name: name.trim() } : null) } : j))),
    add: (journey: Journey) => {
      if (!journeys.get().some((j) => sameJourney(j, journey))) journeys.set([...journeys.get(), journey]);
    },
    /** Returns the undo. */
    remove: (journey: Journey) => takeOut(journeys, (j) => sameJourney(j, journey)),
  };
}
