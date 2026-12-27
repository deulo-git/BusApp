import { useSyncExternalStore } from 'react';

import type { IconName } from '@/components/icon';

/** A short message at the bottom, with a way back when there is one. */
export type Toast = { text: string; icon: IconName; undo?: () => void; /** Few words: less time, and less still when something was taken out. */ brief?: boolean };

/** Long enough to read it and reach the button. */
const SHOWN_MS = 6000;
const REMOVED_MS = 1950;

let current: (Toast & { id: number }) | null = null;
let shown = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const get = () => current;
const change = (next: typeof current) => {
  clearTimeout(timer);
  current = next;
  listeners.forEach((listener) => listener());
};

const timeOf = ({ brief, undo }: Toast) => (brief ? (undo ? REMOVED_MS : SHOWN_MS / 2) : SHOWN_MS);

export function showToast(toast: Toast) {
  change({ ...toast, id: ++shown });
  timer = setTimeout(hideToast, timeOf(toast));
}
/** Keeps it while a finger is on it. */
export function holdToast() {
  clearTimeout(timer);
}
/** Its time starts again. */
export function releaseToast() {
  clearTimeout(timer);
  if (current) timer = setTimeout(hideToast, timeOf(current));
}
export function hideToast() {
  change(null);
}
export function useToast() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    get,
    get,
  );
}
