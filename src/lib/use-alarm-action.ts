import { useI18n } from '@/i18n';

import { ringsAt } from './alarms';
import { clockOf } from './schedule';
import { useSettings } from './settings';
import { showToast } from './toast';
import { type Departure, useBusAlarm } from './use-bus-alarm';

/** The alarm as a button of a row: sets it for the next bus there is time for, or takes it away. */
export function useAlarmAction(departures: Departure[], now: Date) {
  const { t } = useI18n();
  const { settings } = useSettings();
  const { alarm, set, clear } = useBusAlarm(departures, now);
  const onPress = async () => {
    if (alarm) {
      clear(alarm);
      return showToast({ text: t.alarmRemoved, icon: 'bell' });
    }
    const done = await set();
    if (!done) return showToast({ text: t.noBusInTime(settings.alarmMinutes), icon: 'bus' });
    const text = t.alarmAt(clockOf(new Date(ringsAt(done.alarm))), clockOf(new Date(done.alarm.departs)));
    showToast({ text: done.closedToo ? text : `${text}. ${t.alarmOnlyOpen}`, icon: 'bellOn', undo: () => clear(done.alarm) });
  };
  const action = { label: alarm ? t.cancelAlarm : t.setAlarm, icon: alarm ? 'bellOn' : 'bell', onPress } as const;
  return {
    action,
    /** With a word short enough for the button under the row. */
    swipe: { ...action, label: alarm ? t.remove : t.alarm },
    /** For the details of the row. */
    detail: alarm ? { strong: t.alarmSet(clockOf(new Date(ringsAt(alarm)))) } : null,
  };
}
