import type { StyleProp, ViewStyle } from 'react-native';

import { getRoute, getStop, network } from '@/data';
import { useI18n } from '@/i18n';
import { type Place, type Ride, ridePath } from '@/lib/journeys';

import { BusMap } from './bus-map';

/** A trip on the map: where to get on, the stops on the way and where to get off. */
export function RideMap({ from, to, ride, style }: { from: Place; to: Place; ride?: Ride; style?: StyleProp<ViewStyle> }) {
  const { t } = useI18n();
  const ids = ride ? ride.stopIds : [...from.stopIds, ...to.stopIds];
  const color = ride && getRoute(ride.routeId)?.color;
  return (
    <BusMap
      style={style}
      label={t.journeyMap}
      stops={ids.map(getStop).filter((s) => s !== undefined)}
      line={ride && color ? { path: ridePath(network, ride), color } : undefined}
      kindOf={ride ? undefined : (stop) => (from.stopIds.includes(stop.id) ? 'start' : 'end')}
    />
  );
}
