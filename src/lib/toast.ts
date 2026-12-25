import { useSyncExternalStore } from 'react';

/** A short message at the bottom, with a way back when there is one. */
export type Toast = { text: string; undo?: () => void; /** Few words: half the time. */ brief?: boolean };

/** Long enough to read it and reach the button. */
const SHOWN_MS = 6000;

let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const get = () => current;
const change = (next: Toast | null) => {
  clearTimeout(timer);
  current = next;
  listeners.forEach((listener) => listener());
};

export function showToast(toast: Toast) {
  change(toast);
  timer = setTimeout(hideToast, toast.brief ? SHOWN_MS / 2 : SHOWN_MS);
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
