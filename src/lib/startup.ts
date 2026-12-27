import { Asset } from 'expo-asset';
import { useSyncExternalStore } from 'react';

import { MAP_IMAGES } from '@/components/map-images';
import { BUS, BUS_STREET, BUS_TURN } from '@/constants/pictures';
import { network } from '@/data';

import { checkConnection, isOffline } from './connection';
import { linesFromStop } from './lines';
import { refreshNotices } from './live-notices';
import { type Progress, type Step, runSteps } from './progress';
import { storesReady } from './store';

export type StartupStep = 'saved' | 'timetable' | 'pictures' | 'notices';

/** With a bad connection the app opens anyway, and what is missing comes later. */
const LIMIT_MS = 2500;
/** Stops at a time, to let the screen move in between. */
const SLICE = 40;

/** Reports each promise as it ends, well or not. */
const each = async (all: Promise<unknown>[], report: (part: number) => void) => {
  let ended = 0;
  await Promise.all(all.map((one) => one.catch(() => {}).then(() => report(++ended / all.length))));
};

const STEPS: Step<StartupStep>[] = [
  { key: 'saved', run: (report) => each(storesReady, report) },
  {
    key: 'timetable',
    // The lines of every stop, which the lists ask for again and again.
    run: async (report) => {
      const { stops } = network;
      for (let i = 0; i < stops.length; i += SLICE) {
        stops.slice(i, i + SLICE).forEach((stop) => linesFromStop(network, stop.id));
        report((i + SLICE) / stops.length);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    },
  },
  { key: 'pictures', run: (report) => each([BUS, BUS_TURN, BUS_STREET, ...MAP_IMAGES].map((image) => Asset.loadAsync(image)), report) },
  {
    key: 'notices',
    run: async (report) => {
      await checkConnection();
      report(0.2);
      if (!isOffline()) await refreshNotices();
    },
  },
];

let progress: Progress<StartupStep> = { done: 0, step: 'saved' };
let started = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const get = () => progress;

/** Gets the app ready, once. */
export function startUp() {
  if (started) return;
  started = true;
  runSteps(STEPS, LIMIT_MS, (next) => {
    progress = next;
    listeners.forEach((listener) => listener());
  });
}
export const useStartup = () => useSyncExternalStore(subscribe, get, get);
