import { useEffect, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { reviewedIncidents } from '@/data/service-notices';

import { createStore } from './store';
import { type Incident, freshIncidents, parseIncidents } from './tmg-incidents';

const SOURCE = 'https://web2.girona.cat/tmg/cat/index.php';
/** Coming back to the app sooner than this does not ask again. */
const FRESH_MS = 10 * 60000;
const TIMEOUT_MS = 10000;

/** The last answer is kept, for when there is no connection. */
const store = createStore<{ checkedAt: number; incidents: Incident[] }>('incidents:v1', { checkedAt: 0, incidents: [] });

export type Check = 'idle' | 'checking' | 'failed';
let check: Check = 'idle';
const listeners = new Set<() => void>();
const setCheck = (next: Check) => {
  check = next;
  listeners.forEach((listener) => listener());
};

export async function refreshNotices() {
  // Browsers do not let a page read another website. The web is only for previews.
  if (Platform.OS === 'web' || check === 'checking' || Date.now() - store.get().checkedAt < FRESH_MS) return;
  setCheck('checking');
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const answer = await fetch(SOURCE, { signal: abort.signal });
    const incidents = answer.ok ? parseIncidents(await answer.text()) : null;
    if (incidents) store.set({ checkedAt: Date.now(), incidents });
    setCheck(incidents ? 'idle' : 'failed');
  } catch {
    setCheck('failed');
  } finally {
    clearTimeout(timer);
  }
}

/** Looks for incidents when the app opens and every time it comes back. */
export function useNoticeRefresh() {
  const loaded = store.useLoaded();
  useEffect(() => {
    if (!loaded) return;
    refreshNotices();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshNotices();
    });
    return () => sub.remove();
  }, [loaded]);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getCheck = () => check;

export function useLiveNotices() {
  const saved = store.use();
  const state = useSyncExternalStore(subscribe, getCheck, getCheck);
  return { checkedAt: saved.checkedAt, fresh: freshIncidents(saved.incidents, reviewedIncidents), check: state };
}
