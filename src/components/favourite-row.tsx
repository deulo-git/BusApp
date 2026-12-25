import { router } from 'expo-router';

import { getStop } from '@/data';
import { useI18n } from '@/i18n';
import { punctualityText } from '@/i18n/punctuality';
import { type Bus, useFavorites } from '@/lib/favorites';
import { feelRemoved } from '@/lib/haptics';
import { useObservations } from '@/lib/observations';
import { punctuality } from '@/lib/punctuality';
import { steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';
import { useAlarmAction } from '@/lib/use-alarm-action';

import { IconButton } from './button';
import { BusRow } from './bus-row';

/** A favourite bus. Dragged to the left it offers to go away; to the right, the alarm; held, it opens the menu. */
export function FavouriteRow({ index, bus, times, now }: { index: number; bus: Bus; times: Date[]; now: Date }) {
  const { t } = useI18n();
  const { remove } = useFavorites();
  const { nicknameOf } = useStopNames();
  const { observations } = useObservations();
  const alarm = useAlarmAction(
    times.map((at) => ({ bus, at })),
    now,
  );
  const interval = steadyInterval(times);
  const stopName = getStop(bus.stopId)?.name ?? '';
  const nickname = nicknameOf(stopName);
  const openCounter = () => router.push({ pathname: '/comptador', params: bus });

  const removeIt = () => {
    const undo = remove(bus);
    feelRemoved();
    showToast({ text: t.favouriteRemoved, undo, brief: true });
  };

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
        alarm.detail,
      ]}
      at={times[0]}
      now={now}
      href={{ pathname: '/parada/[id]', params: { id: bus.stopId } }}
      toRight={alarm.swipe}
      toLeft={{ label: t.remove, icon: 'trash', destructive: true, onPress: removeIt }}
      menu={[
        { label: t.bigCounter, icon: 'expand', onPress: openCounter },
        alarm.action,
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
