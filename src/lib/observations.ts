import type { Observation } from './punctuality';
import { createStore } from './store';

const store = createStore<Observation[]>('observations:v1', []);

/** Buses this phone has seen, on the device only. The oldest are dropped past 1000. */
export function useObservations() {
  return {
    observations: store.use(),
    add: (observation: Observation) => store.set([...store.get(), observation].slice(-1000)),
    clear: () => store.set([]),
  };
}
