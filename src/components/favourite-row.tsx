import { router } from 'expo-router';

import { getStop } from '@/data';
import { useI18n } from '@/i18n';
import { punctualityText } from '@/i18n/punctuality';
import { ringsAt } from '@/lib/alarms';
import { type Bus, useFavorites } from '@/lib/favorites';
import { feelRemoved } from '@/lib/haptics';
import { useObservations } from '@/lib/observations';
import { punctuality } from '@/lib/punctuality';
import { clockOf, steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';
import { useBusAlarm } from '@/lib/use-bus-alarm';

import { IconButton } from './button';
import { BusRow } from './bus-row';

/** A favourite bus. Dragged to the left it offers to go away; to the right, the alarm; held, it opens the menu. */
export function FavouriteRow({ index, bus, times, now }: { index: number; bus: Bus; times: Date[]; now: Date }) {
  const { t } = useI18n();
  const { remove } = useFavorites();
  const { nicknameOf } = useStopNames();
  const { observations } = useObservations();
  const { alarm, set, clear } = useBusAlarm(bus, times, now);
  const interval = steadyInterval(times);
  const stopName = getStop(bus.stopId)?.name ?? '';
  const nickname = nicknameOf(stopName);
  const openCounter = () => router.push({ pathname: '/comptador', params: bus });

  const toggleAlarm = async () => {
    if (alarm) {
      clear(alarm);
      return showToast({ text: t.alarmRemoved });
    }
    const done = await set();
    if (!done) return showToast({ text: t.noBuses });
    const text = t.alarmAt(clockOf(new Date(ringsAt(done.alarm))), clockOf(new Date(done.alarm.departs)));
    showToast({ text: done.closedToo ? text : `${text}. ${t.alarmOnlyOpen}`, undo: () => clear(done.alarm) });
  };
  const removeIt = () => {
    const undo = remove(bus);
    feelRemoved();
    showToast({ text: t.favouriteRemoved, undo, brief: true });
  };
  const alarmAction = { label: alarm ? t.cancelAlarm : t.setAlarm, icon: alarm ? 'bellOn' : 'bell', onPress: toggleAlarm } as const;

  return (
    <BusRow
      routeId={bus.routeId}
      index={index}
      // Always where it is taken first, and then where it goes.
      title={t.fromStop(nickname ?? stopName)}
      towards={bus.headsign}
      details={[
        nickname ? t.stopNamed(stopName) : null,
        { strong: t.towards(bus.headsign) },
        interval ? t.every(interval) : null,
        punctualityText(punctuality(observations, bus.routeId, bus.headsign, now), t),
        alarm ? { strong: t.alarmSet(clockOf(new Date(ringsAt(alarm)))) } : null,
      ]}
      at={times[0]}
      now={now}
      href={{ pathname: '/parada/[id]', params: { id: bus.stopId } }}
      toRight={{ ...alarmAction, label: alarm ? t.remove : t.alarm }}
      toLeft={{ label: t.remove, icon: 'trash', destructive: true, onPress: removeIt }}
      menu={[
        { label: t.bigCounter, icon: 'expand', onPress: openCounter },
        alarmAction,
        {
          label: nickname ? t.changeNickname : t.addNickname,
          icon: 'edit',
          onPress: () => router.push({ pathname: '/parada/[id]', params: { id: bus.stopId, naming: '1' } }),
        },
        { label: t.removeFavourite, icon: 'trash', destructive: true, onPress: removeIt },
      ]}>
      <IconButton name="expand" label={t.bigCounter} onPress={openCounter} />
    </BusRow>
  );
}
