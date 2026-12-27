import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { TONES, type Tone } from '@/constants/tones';

import type { Bus } from './favorites';
import { currentHeadsign } from './headsigns';
import { createStore } from './store';

/** Rings `minutes` before one departure. Times in epoch ms. */
export type Alarm = Bus & { departs: number; minutes: number; notificationId?: string };

/** `channel` is what Android calls these notifications in its settings. */
type AlarmText = { title: string; body: string; channel: string };

const store = createStore<Alarm[]>('alarms:v1', [], (saved) =>
  saved.map((a) => ({ ...a, headsign: currentHeadsign(a.routeId, a.headsign) })),
);
/** Android fixes the sound of a channel when it is made: one for each. */
const channelOf = (tone: Tone | null) => (tone === null ? 'bus-alarm-silent' : tone === 'classic' ? 'bus-alarm' : `bus-alarm-${tone}`);

export const ringsAt = (alarm: Alarm) => alarm.departs - alarm.minutes * 60000;
const same = (a: Alarm, b: Alarm) =>
  a.stopId === b.stopId && a.routeId === b.routeId && a.headsign === b.headsign && a.departs === b.departs;

// With the app open it rings by itself (AlarmHost); the notification is for when it is closed.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: false,
      shouldShowList: false,
    }),
  });
}

/** Schedules the system notification. Undefined when it is not possible: the in-app alarm still works. */
async function schedule(alarm: Alarm, text: AlarmText, /** Null for no sound. */ tone: Tone | null): Promise<string | undefined> {
  if (Platform.OS === 'web') return undefined;
  const { channel, ...content } = text;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(channelOf(tone), {
        name: channel,
        // eslint-disable-next-line import/namespace -- exported by the package, but the lint rule reads a build without it
        importance: Notifications.AndroidImportance.MAX,
        sound: tone ? TONES[tone].file : null,
        vibrationPattern: [0, 400, 200, 400],
      });
    }
    const { granted } = await Notifications.requestPermissionsAsync();
    if (!granted) return undefined;
    return await Notifications.scheduleNotificationAsync({
      content: { ...content, sound: tone ? TONES[tone].file : false },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(ringsAt(alarm)),
        // Android: on time even while the phone saves battery.
        delivery: 'alarmClock',
        channelId: channelOf(tone),
      },
    });
  } catch {
    return undefined;
  }
}

/** Android 14 and later: without this permission alarms can ring some minutes late. */
export async function needsExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  return !(await Notifications.getExactAlarmPermissionsAsync()).granted;
}

/** Opens the system screen where the permission is given. True when granted. */
export async function requestExactAlarms(): Promise<boolean> {
  return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
}

function drop(alarm: Alarm) {
  const saved = store.get().find((a) => same(a, alarm));
  store.set(store.get().filter((a) => !same(a, alarm)));
  if (saved?.notificationId && Platform.OS !== 'web') {
    Notifications.cancelScheduledNotificationAsync(saved.notificationId).catch(() => {});
  }
}

export function useAlarms() {
  return {
    alarms: store.use(),
    /** The alarm shows at once; resolves to false when it will only ring with the app open. */
    add: async (alarm: Alarm, text: AlarmText, /** Null for no sound. */ tone: Tone | null): Promise<boolean> => {
      store.set([...store.get().filter((a) => !same(a, alarm)), alarm]);
      const notificationId = await schedule(alarm, text, tone);
      if (!store.get().some((a) => same(a, alarm))) {
        // Cancelled while the system was asking for permission.
        if (notificationId) Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => {});
        return true;
      }
      store.set(store.get().map((a) => (same(a, alarm) ? { ...a, notificationId } : a)));
      return notificationId !== undefined;
    },
    remove: drop,
  };
}
