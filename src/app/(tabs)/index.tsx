import { router } from 'expo-router';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedScrollHandler } from 'react-native-reanimated';

import { Arrival } from '@/components/arrival';
import { Button } from '@/components/button';
import { Empty } from '@/components/empty';
import { FavouriteRow } from '@/components/favourite-row';
import { HomeNotices } from '@/components/home-notices';
import { JourneyRow } from '@/components/journey-row';
import { Page } from '@/components/screen';
import { TabSwipe } from '@/components/tab-swipe';
import { Ticker } from '@/components/ticker';
import { streetScroll } from '@/components/travelling-bus';
import { network, places } from '@/data';
import { useI18n } from '@/i18n';
import { useFavorites, useJourneys } from '@/lib/favorites';
import { directRides } from '@/lib/journeys';
import { nextDepartures } from '@/lib/schedule';
import { useOpened } from '@/lib/opening';
import { useNow } from '@/lib/use-now';

/** What is left in sight over a favourite just added. */
const ABOVE_NEW = 120;

/** Everything saved, with a destination or without, in one list: the first bus to come goes first. */
export default function Favourites() {
  const { t } = useI18n();
  const now = useNow();
  const opened = useOpened();
  const scroller = useRef<Animated.ScrollView>(null);
  const onScroll = useAnimatedScrollHandler((e) => {
    streetScroll.set(e.contentOffset.y);
  });
  const { buses, loaded: busesLoaded } = useFavorites();
  const { journeys, loaded: journeysLoaded } = useJourneys();

  const rows = [
    ...buses.map((bus) => {
      const times = nextDepartures(network, bus.stopId, now, { bus, perDirection: 5, horizonMinutes: 20 * 60 }).map((d) => d.at);
      return { key: `${bus.stopId}|${bus.routeId}|${bus.headsign}`, next: times[0], row: (index: number) => <FavouriteRow index={index} bus={bus} times={times} now={now} /> };
    }),
    ...journeys.flatMap((journey) => {
      const [from, to] = [places.get(journey.from), places.get(journey.to)];
      if (!from || !to) return [];
      const rides = directRides(network, from, to, now);
      return [{ key: `${journey.from}|${journey.to}`, next: rides[0]?.departs, row: (index: number) => <JourneyRow index={index} journey={journey} from={from} to={to} rides={rides} now={now} /> }];
    }),
  ].sort((a, b) => (a.next?.getTime() ?? Infinity) - (b.next?.getTime() ?? Infinity));
  const add = { label: t.addFavourite, icon: 'add', onPress: () => router.navigate('/cerca') } as const;

  return (
    <View style={styles.fill}>
      <TabSwipe tab="/">
        <Page onScroll={onScroll} scroller={scroller}>
          <HomeNotices now={now} />
          {!busesLoaded || !journeysLoaded ? null : rows.length === 0 ? (
            <Empty action={add} />
          ) : !opened ? null : (
            <>
              <View>
                {rows.map(({ key, row }, index) => (
                  <Arrival key={key} id={key} index={index} onPlace={(y) => scroller.current?.scrollTo({ y: Math.max(0, y - ABOVE_NEW), animated: false })}>
                    {row(index)}
                  </Arrival>
                ))}
              </View>
              <Button {...add} />
            </>
          )}
        </Page>
      </TabSwipe>
      <Ticker>{t.scheduled}</Ticker>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
