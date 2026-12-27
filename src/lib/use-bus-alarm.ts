import { getRoute, getStop } from '@/data';
import { useI18n } from '@/i18n';

import { type Alarm, ringsAt, useAlarms } from './alarms';
import { type Bus, sameBus } from './favorites';
import { feelDone, feelRemoved } from './haptics';
import { clockOf } from './schedule';
import { useSettings } from './settings';
import { useStopNames } from './stop-names';

export type Departure = { bus: Bus; at: Date };

/** The alarm of any of these buses: which is set, and how to set it for the first one there is time for. */
export function useBusAlarm(departures: Departure[], now: Date) {
  const { t } = useI18n();
  const { alarms, add, remove } = useAlarms();
  const { settings } = useSettings();
  const { nameOf } = useStopNames();
  const alarm = alarms.find((a) => departures.some(({ bus }) => sameBus(a, bus)) && ringsAt(a) > now.getTime());

  /** Null when there is no bus to warn about. `closedToo` is false when it only rings with the app open. */
  const set = async (): Promise<{ alarm: Alarm; closedToo: boolean } | null> => {
    const target = departures.find(({ at }) => at.getTime() - settings.alarmMinutes * 60000 > Date.now());
    if (!target) return null;
    const { bus, at } = target;
    const next: Alarm = { stopId: bus.stopId, routeId: bus.routeId, headsign: bus.headsign, departs: at.getTime(), minutes: settings.alarmMinutes };
    const tone = settings.alarmSound ? settings.alarmTone : null;
    const text = {
      title: t.alarmTitle(getRoute(bus.routeId)?.shortName ?? '', bus.headsign),
      body: t.alarmBody(clockOf(at), nameOf(getStop(bus.stopId)?.name ?? '')),
      channel: tone ? `${t.alarm}: ${t.tones[tone]}` : t.alarm,
    };
    feelDone();
    return { alarm: next, closedToo: await add(next, text, tone) };
  };
  const clear = (which: Alarm) => {
    remove(which);
    feelRemoved();
  };
  return { alarm, set, clear };
}
