import { useCallback } from 'react';

import { notices } from '@/data/service-notices';

import { useLiveNotices } from './live-notices';
import { currentNotices, noticeKeys } from './notices';
import { createStore } from './store';

/** Enough for years: old ones are forgotten first. */
const KEPT = 100;
const store = createStore<string[]>('seenNotices:v1', []);

/** The notices in force that the user has not opened yet. One that is rewritten counts as new. */
export function useUnseenNotices() {
  const { fresh } = useLiveNotices();
  const seen = store.use();
  const loaded = store.useLoaded();
  const unseen = loaded ? noticeKeys(currentNotices(notices, new Date()), fresh).filter((key) => !seen.includes(key)) : [];
  const markSeen = useCallback((keys: string[]) => {
    const missing = keys.filter((key) => !store.get().includes(key));
    if (missing.length > 0) store.set([...store.get(), ...missing].slice(-KEPT));
  }, []);
  return { unseen, markSeen };
}
