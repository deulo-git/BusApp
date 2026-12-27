import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/** One for each store, done once its saved value has been read. */
export const storesReady: Promise<void>[] = [];

/** A value kept on the device and shared by every screen that uses it. `update` adapts what older versions saved. */
export function createStore<T>(key: string, initial: T, update: (saved: T) => T = (saved) => saved) {
  let value = initial;
  let touched = false;
  let loaded = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());

  const ready = AsyncStorage.getItem(key)
    .then((saved) => {
      if (!saved || touched) return;
      const parsed = JSON.parse(saved) as T;
      // Objects are merged so settings added in later versions get their default.
      value = update(Array.isArray(initial) ? parsed : { ...initial, ...parsed });
    })
    .catch(() => {
      // Unreadable storage: start from the defaults.
    })
    .finally(() => {
      loaded = true;
      emit();
    });
  storesReady.push(ready);

  const get = () => value;
  const set = (next: T) => {
    value = next;
    touched = true;
    emit();
    AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {
      // Storage can fail (full disk); the value still works this session.
    });
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  const isLoaded = () => loaded;
  return {
    ready,
    get,
    set,
    use: () => useSyncExternalStore(subscribe, get, get),
    /** False until the saved value has been read: what is shown before may be wrong. */
    useLoaded: () => useSyncExternalStore(subscribe, isLoaded, isLoaded),
  };
}
