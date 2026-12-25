import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { Empty } from '@/components/empty';
import { FavouriteRow } from '@/components/favourite-row';
import { HomeNotices } from '@/components/home-notices';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { TabSwipe } from '@/components/tab-swipe';
import { network } from '@/data';
import { useI18n } from '@/i18n';
import { useFavorites } from '@/lib/favorites';
import { nextDepartures } from '@/lib/schedule';
import { useNow } from '@/lib/use-now';

export default function Favourites() {
  const { t } = useI18n();
  const now = useNow();
  const { buses, loaded } = useFavorites();

  const add = { label: t.addStop, icon: 'add', onPress: () => router.push({ pathname: '/cerca', params: { save: '1' } }) } as const;

  const rows = buses
    .map((bus) => ({
      bus,
      times: nextDepartures(network, bus.stopId, now, { bus, perDirection: 5, horizonMinutes: 20 * 60 }).map((d) => d.at),
    }))
    .sort((a, b) => (a.times[0]?.getTime() ?? Infinity) - (b.times[0]?.getTime() ?? Infinity));

  return (
    <TabSwipe tab="/">
      <Page>
        <HomeNotices now={now} />
        {!loaded ? null : rows.length === 0 ? (
          <Empty title={t.favouritesEmpty} action={add} />
        ) : (
          <>
            <View>
              {rows.map(({ bus, times }, index) => (
                <FavouriteRow key={`${bus.stopId}|${bus.routeId}|${bus.headsign}`} index={index} bus={bus} times={times} now={now} />
              ))}
            </View>
            <Button {...add} />
          </>
        )}
        <Txt size="small" muted>
          {t.scheduled}
        </Txt>
      </Page>
    </TabSwipe>
  );
}
