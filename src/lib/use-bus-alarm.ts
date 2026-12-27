import { getRoute, getStop } from '@/data';
import { useI18n } from '@/i18n';

import { type Alarm, ringsAt, useAlarms } from './alarms';
import { type Bus, sameBus } from './favorites';
import { feelDone, feelRemoved } from './haptics';
import { clockOf } from './schedule';
import { useSettings } from './settings';
import { useStopNames } from './stop-names';

export type Departure = { bus: Bus; at: Date };

/** Sets an alarm with its texts and the tone of the settings. False when it only rings with the app open. */
export function usePutAlarm() {
  const { t } = useI18n();
  const { add } = useAlarms();
  const { settings } = useSettings();
  const { nameOf } = useStopNames();
  return (alarm: Alarm): Promise<boolean> => {
    const tone = settings.alarmSound ? settings.alarmTone : null;
    const text = {
      title: t.alarmTitle(getRoute(alarm.routeId)?.shortName ?? '', alarm.headsign),
      body: t.alarmBody(clockOf(new Date(alarm.departs)), nameOf(getStop(alarm.stopId)?.name ?? '')),
      channel: tone ? `${t.alarm}: ${t.tones[tone]}` : t.alarm,
    };
    return add(alarm, text, tone);
  };
}

/** The alarm of any of these buses: which is set, and how to set it for the first one there is time for. */
export function useBusAlarm(departures: Departure[], now: Date) {
  const { alarms, remove } = useAlarms();
  const { settings } = useSettings();
  const put = usePutAlarm();
  const alarm = alarms.find((a) => departures.some(({ bus }) => sameBus(a, bus)) && ringsAt(a) > now.getTime());

  /** Null when there is no bus to warn about. `closedToo` is false when it only rings with the app open. */
  const set = async (): Promise<{ alarm: Alarm; closedToo: boolean } | null> => {
    const target = departures.find(({ at }) => at.getTime() - settings.alarmMinutes * 60000 > Date.now());
    if (!target) return null;
    const { bus, at } = target;
    const next: Alarm = { stopId: bus.stopId, routeId: bus.routeId, headsign: bus.headsign, departs: at.getTime(), minutes: settings.alarmMinutes };
    feelDone();
    return { alarm: next, closedToo: await put(next) };
  };
  const clear = (which: Alarm) => {
    remove(which);
    feelRemoved();
  };
  return { alarm, set, clear };
}
