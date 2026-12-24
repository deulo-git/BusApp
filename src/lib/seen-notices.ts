import { createStore } from './store';

/** Days whose pop-up was already closed, as "notice|date". */
const store = createStore<string[]>('seenNotices:v1', []);

export function useSeenNotices() {
  return { seen: store.use(), loaded: store.useLoaded(), markSeen: (keys: string[]) => store.set(keys) };
}
