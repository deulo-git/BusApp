import { getRoute, getStop } from '@/data';
import { useI18n } from '@/i18n';

import { type Alarm, ringsAt, useAlarms } from './alarms';
import { type Bus, sameBus } from './favorites';
import { feelDone, feelRemoved } from './haptics';
import { clockOf } from './schedule';
import { useSettings } from './settings';
import { useStopNames } from './stop-names';

/** The alarm of one bus: which is set, and how to set it for the next one there is time for. */
export function useBusAlarm(bus: Bus, times: Date[], now: Date) {
  const { t } = useI18n();
  const { alarms, add, remove } = useAlarms();
  const { settings } = useSettings();
  const { nameOf } = useStopNames();
  const alarm = alarms.find((a) => sameBus(a, bus) && ringsAt(a) > now.getTime());

  /** Null when there is no bus to warn about. `closedToo` is false when it only rings with the app open. */
  const set = async (): Promise<{ alarm: Alarm; closedToo: boolean } | null> => {
    const target = times.find((at) => at.getTime() - settings.alarmMinutes * 60000 > Date.now());
    if (!target) return null;
    const next: Alarm = { stopId: bus.stopId, routeId: bus.routeId, headsign: bus.headsign, departs: target.getTime(), minutes: settings.alarmMinutes };
    const text = {
      title: t.alarmTitle(getRoute(bus.routeId)?.shortName ?? '', bus.headsign),
      body: t.alarmBody(clockOf(target), nameOf(getStop(bus.stopId)?.name ?? '')),
      channel: t.alarm,
    };
    feelDone();
    return { alarm: next, closedToo: await add(next, text, settings.alarmSound) };
  };
  const clear = (which: Alarm) => {
    remove(which);
    feelRemoved();
  };
  return { alarm, set, clear };
}
