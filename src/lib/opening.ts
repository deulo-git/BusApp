import { useSyncExternalStore } from 'react';

/** The app opens with a loading screen, once. What moves in by itself waits for it to go. */
let endedAt: number | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const get = () => endedAt !== null;

export function endOpening() {
  if (endedAt !== null) return;
  endedAt = Date.now();
  listeners.forEach((listener) => listener());
}
export const useOpened = () => useSyncExternalStore(subscribe, get, () => false);
/** For what is on the first screen: it makes an entrance, and what comes later does not. */
export const hasJustOpened = () => endedAt !== null && Date.now() - endedAt < 600;
