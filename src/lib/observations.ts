import { currentHeadsign } from './headsigns';
import type { Observation } from './punctuality';
import { createStore } from './store';

const store = createStore<Observation[]>('observations:v1', [], (saved) =>
  saved.map((o) => ({ ...o, headsign: currentHeadsign(o.routeId, o.headsign) })),
);

/** Buses this phone has seen, on the device only. The oldest are dropped past 1000. */
export function useObservations() {
  return {
    observations: store.use(),
    add: (observation: Observation) => store.set([...store.get(), observation].slice(-1000)),
    remove: (at: number) => store.set(store.get().filter((o) => o.at !== at)),
    clear: () => store.set([]),
  };
}
