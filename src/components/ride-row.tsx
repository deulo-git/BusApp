import { router } from 'expo-router';

import { useI18n } from '@/i18n';
import type { Ride } from '@/lib/journeys';
import { clockOf, formatWait } from '@/lib/schedule';

import { BusRow } from './bus-row';

/** One of the next buses of a trip. It opens the stop where it is taken. */
export function RideRow({ ride, index, now }: { ride: Ride; index: number; now: Date }) {
  const { t } = useI18n();
  const leaves = clockOf(ride.departs);
  return (
    <BusRow
      index={index}
      routeId={ride.routeId}
      title={t.arrivesAt(clockOf(ride.arrives))}
      towards={ride.headsign}
      // Far ahead, the time it leaves is already at the end of the row.
      details={[formatWait(ride.departs, now, t.now) === leaves ? null : t.departsAt(leaves), t.towards(ride.headsign)]}
      at={ride.departs}
      now={now}
      onPress={() => router.push({ pathname: '/parada/[id]', params: { id: ride.fromStopId } })}
    />
  );
}
