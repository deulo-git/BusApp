import { network, places } from '@/data';
import { useI18n } from '@/i18n';

import { ringsAt, useAlarms } from './alarms';
import { sameBus, sameJourney, useFavorites, useJourneys } from './favorites';
import { type Favourite, alarmsOnlyOf } from './favourite-alarms';
import { feelRemoved } from './haptics';
import { showToast } from './toast';
import { usePutAlarm } from './use-bus-alarm';

/** Removes a favourite with its alarms, which could not be reached any more, and offers to undo both. */
export function useRemoveFavourite() {
  const { t } = useI18n();
  const { buses, remove: removeBus } = useFavorites();
  const { journeys, remove: removeJourney } = useJourneys();
  const { alarms, remove: dropAlarm } = useAlarms();
  const putAlarm = usePutAlarm();
  return (favourite: Favourite) => {
    const left: Favourite[] = [
      ...buses.filter((b) => !('bus' in favourite && sameBus(b, favourite.bus))).map((bus) => ({ bus })),
      ...journeys.filter((j) => !('journey' in favourite && sameJourney(j, favourite.journey))).map((journey) => ({ journey })),
    ];
    const gone = alarmsOnlyOf(network, places, alarms, favourite, left).filter((a) => ringsAt(a) > Date.now());
    const putBack = 'bus' in favourite ? removeBus(favourite.bus) : removeJourney(favourite.journey);
    gone.forEach(dropAlarm);
    feelRemoved();
    const text = 'bus' in favourite ? t.favouriteRemoved : t.journeyRemoved;
    showToast({
      text: gone.length > 0 ? t.withItsAlarm(text) : text,
      icon: 'trash',
      brief: true,
      undo: () => {
        putBack();
        gone.forEach(putAlarm);
      },
    });
  };
}
