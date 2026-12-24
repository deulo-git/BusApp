import { createStore } from './store';

const store = createStore<{ used: boolean }>('gestureHint:v1', { used: false });

/** The hint about gestures goes away the first time one is used. */
export const markGestureUsed = () => {
  if (!store.get().used) store.set({ used: true });
};

export function useGestureHint(): boolean {
  const { used } = store.use();
  return store.useLoaded() && !used;
}
