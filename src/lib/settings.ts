import type { Language } from '@/i18n/strings';

import { createStore } from './store';

export type Settings = {
  /** The alarm rings this many minutes before the bus. */
  alarmMinutes: number;
  alarmSound: boolean;
  /** Use the location, with the app open, to notice bus rides. */
  rideDetection: boolean;
  /** 'auto' follows the device. */
  language: 'auto' | Language;
};

export const ALARM_MINUTES = [1, 2, 3, 4, 5, 7, 10, 15, 20, 30];

const store = createStore<Settings>('settings:v1', { alarmMinutes: 5, alarmSound: true, rideDetection: false, language: 'auto' });

/** False until the saved settings have been read, the language among them. */
export const useSettingsLoaded = store.useLoaded;

export function useSettings() {
  return {
    settings: store.use(),
    update: (change: Partial<Settings>) => store.set({ ...store.get(), ...change }),
  };
}
