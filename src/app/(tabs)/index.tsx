import { router } from 'expo-router';
import { View } from 'react-native';

import { Empty } from '@/components/empty';
import { FavouriteRow } from '@/components/favourite-row';
import { HomeNotices } from '@/components/home-notices';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { network } from '@/data';
import { useI18n } from '@/i18n';
import { useFavorites } from '@/lib/favorites';
import { useGestureHint } from '@/lib/gesture-hint';
import { nextDepartures } from '@/lib/schedule';
import { useNow } from '@/lib/use-now';

export default function Favourites() {
  const { t } = useI18n();
  const now = useNow();
  const { buses } = useFavorites();
  const hint = useGestureHint();

  const rows = buses
    .map((bus) => ({
      bus,
      times: nextDepartures(network, bus.stopId, now, { bus, perDirection: 5, horizonMinutes: 20 * 60 }).map((d) => d.at),
    }))
    .sort((a, b) => (a.times[0]?.getTime() ?? Infinity) - (b.times[0]?.getTime() ?? Infinity));

  return (
    <Page>
      <HomeNotices now={now} />
      {rows.length === 0 ? (
        <Empty
          title={t.favouritesEmpty}
          body={t.favouritesHint}
          action={{ label: t.searchStopOrLine, icon: 'search', onPress: () => router.push('/cerca') }}
        />
      ) : (
        <View>
          {rows.map(({ bus, times }) => (
            <FavouriteRow key={`${bus.stopId}|${bus.routeId}|${bus.headsign}`} bus={bus} times={times} now={now} />
          ))}
        </View>
      )}
      {hint && rows.length > 0 ? (
        <Txt size="small" muted>
          {t.gestureHint}
        </Txt>
      ) : null}
      <Txt size="small" muted>
        {t.scheduled}
      </Txt>
    </Page>
  );
}
