import { router } from 'expo-router';

import { network } from '@/data';
import { useI18n } from '@/i18n';
import { type Journey, useJourneys } from '@/lib/favorites';
import { feelRemoved } from '@/lib/haptics';
import { type Place, type Ride, busOf, directLines, originsFor } from '@/lib/journeys';
import { clockOf, steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';
import { useAlarmAction } from '@/lib/use-alarm-action';

import { IconButton } from './button';
import { BusRow } from './bus-row';

type Props = { index: number; journey: Journey; from: Place; to: Place; rides: Ride[]; now: Date };

/** A favourite with a destination: the next bus of any line that goes there. Same gestures as FavouriteRow. */
export function JourneyRow({ index, journey, from, to, rides, now }: Props) {
  const { t } = useI18n();
  const { remove } = useJourneys();
  const { nameOf, officialUnder } = useStopNames();
  const alarm = useAlarmAction(
    rides.map((ride) => ({ bus: busOf(ride), at: ride.departs })),
    now,
  );
  const next = rides[0];
  const interval = steadyInterval(rides.map((r) => r.departs));
  const lines = directLines(network, from, to);
  const params = { from: from.key, to: to.key };
  const openCounter = () => router.push({ pathname: '/comptador', params });
  const removeIt = () => {
    const undo = remove(journey);
    feelRemoved();
    showToast({ text: t.journeyRemoved, undo, brief: true });
  };

  return (
    <BusRow
      index={index}
      routeId={next?.routeId}
      lineIds={lines}
      title={journey.name ?? t.upTo(nameOf(to.name))}
      towards={next?.headsign}
      details={[
        t.boardAt(nameOf(from.name)),
        journey.name ? t.alightAt(nameOf(to.name)) : officialUnder(to.name) ? t.alightAt(to.name) : null,
        next && next.headsign !== to.name ? { strong: t.towards(next.headsign) } : null,
        next ? t.arrivesAt(clockOf(next.arrives)) : originsFor(network, to).has(from.key) ? t.noDirect : t.noDirectLine,
        interval ? t.every(interval) : null,
        alarm.detail,
      ]}
      at={next?.departs}
      now={now}
      href={{ pathname: '/trajecte/detall', params }}
      toRight={alarm.swipe}
      toLeft={{ label: t.remove, icon: 'trash', destructive: true, onPress: removeIt }}
      menu={[
        ...(lines.length > 0 ? [{ label: t.bigCounter, icon: 'expand', onPress: openCounter } as const] : []),
        alarm.action,
        { label: t.seeWayBack, icon: 'swap', onPress: () => router.push({ pathname: '/trajecte/detall', params: { ...params, back: '1' } }) },
        {
          label: journey.name ? t.changeJourneyNickname : t.addJourneyNickname,
          icon: 'edit',
          onPress: () => router.push({ pathname: '/trajecte/detall', params: { ...params, naming: '1' } }),
        },
        { label: t.removeJourney, icon: 'trash', destructive: true, onPress: removeIt },
      ]}>
      {lines.length > 0 ? <IconButton name="expand" label={t.bigCounter} onPress={openCounter} /> : null}
    </BusRow>
  );
}
