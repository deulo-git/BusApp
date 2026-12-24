import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/** A value kept on the device and shared by every screen that uses it. */
export function createStore<T>(key: string, initial: T) {
  let value = initial;
  let touched = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());

  AsyncStorage.getItem(key)
    .then((saved) => {
      if (!saved || touched) return;
      const parsed = JSON.parse(saved) as T;
      // Objects are merged so settings added in later versions get their default.
      value = Array.isArray(initial) ? parsed : { ...initial, ...parsed };
      emit();
    })
    .catch(() => {
      // Unreadable storage: start from the defaults.
    });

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
  return { get, set, use: () => useSyncExternalStore(subscribe, get, get) };
}
