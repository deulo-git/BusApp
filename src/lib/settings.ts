import type { Tone } from '@/constants/tones';
import type { Language } from '@/i18n/strings';

import { createStore } from './store';

export type Settings = {
  /** The alarm rings this many minutes before the bus. */
  alarmMinutes: number;
  alarmSound: boolean;
  alarmTone: Tone;
  /** How long it rings with the app open, if nobody touches the screen. */
  alarmSeconds: number;
  /** Use the location, with the app open, to notice bus rides. */
  rideDetection: boolean;
  /** 'auto' follows the device. */
  language: 'auto' | Language;
  /** 'auto' follows the device: light or dark. */
  theme: (typeof THEMES)[number];
  /** What touching a favourite opens. */
  favouriteTap: (typeof FAVOURITE_TAPS)[number];
};

export const ALARM_MINUTES = [1, 2, 3, 4, 5, 7, 10, 15, 20, 30];
export const ALARM_SECONDS = [5, 10, 20, 30, 60];
export const FAVOURITE_TAPS = ['details', 'counter'] as const;
export const THEMES = ['auto', 'light', 'dark', 'blue', 'purple'] as const;

const store = createStore<Settings>('settings:v1', {
  alarmMinutes: 5,
  alarmSound: true,
  alarmTone: 'classic',
  alarmSeconds: 60,
  rideDetection: false,
  language: 'auto',
  theme: 'auto',
  favouriteTap: 'details',
});

/** False until the saved settings have been read, the language among them. */
export const useSettingsLoaded = store.useLoaded;

export function useSettings() {
  return {
    settings: store.use(),
    update: (change: Partial<Settings>) => store.set({ ...store.get(), ...change }),
  };
}
