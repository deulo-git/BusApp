import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const KEY = 'favoriteStops:v1';

let cache: string[] | null = null;
const listeners = new Set<(ids: string[]) => void>();

async function load(): Promise<string[]> {
  if (cache) return cache;
  try {
    const value = await AsyncStorage.getItem(KEY);
    cache = value ? (JSON.parse(value) as string[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

async function save(ids: string[]) {
  cache = ids;
  listeners.forEach((listener) => listener(ids));
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Storage can fail (full disk); the in-memory list still works this session.
  }
}

/** Favourite stop ids, kept on the device only. Shared across screens. */
export function useFavorites() {
  const [ids, setIds] = useState<string[]>(cache ?? []);

  useEffect(() => {
    load().then(setIds);
    listeners.add(setIds);
    return () => {
      listeners.delete(setIds);
    };
  }, []);

  const toggle = useCallback(async (stopId: string) => {
    const current = await load();
    const next = current.includes(stopId) ? current.filter((id) => id !== stopId) : [...current, stopId];
    await save(next);
  }, []);

  return { ids, isFavorite: (stopId: string) => ids.includes(stopId), toggle };
}
