import { router } from 'expo-router';
import { View } from 'react-native';

import { IconButton } from '@/components/button';
import { BusRow } from '@/components/bus-row';
import { Empty } from '@/components/empty';
import { HomeNotices } from '@/components/home-notices';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { getStop, network } from '@/data';
import { useI18n } from '@/i18n';
import { punctualityText } from '@/i18n/punctuality';
import { useFavorites } from '@/lib/favorites';
import { useObservations } from '@/lib/observations';
import { punctuality } from '@/lib/punctuality';
import { nextDepartures, steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { useNow } from '@/lib/use-now';

export default function Favourites() {
  const { t } = useI18n();
  const now = useNow();
  const { buses } = useFavorites();
  const { nameOf } = useStopNames();
  const { observations } = useObservations();

  const rows = buses
    .map((bus) => ({
      bus,
      times: nextDepartures(network, bus.stopId, now, { bus, perDirection: 5, horizonMinutes: 20 * 60 }).map((d) => d.at),
    }))
    .sort((a, b) => (a.times[0]?.getTime() ?? Infinity) - (b.times[0]?.getTime() ?? Infinity));

  return (
    <Page>
      <HomeNotices now={now} days={rows.map((r) => r.times[0])} />
      {rows.length === 0 ? (
        <Empty
          title={t.favouritesEmpty}
          body={t.favouritesHint}
          action={{ label: t.searchStopOrLine, icon: 'search', onPress: () => router.push('/cerca') }}
        />
      ) : (
        <View>
          {rows.map(({ bus, times }) => {
            const interval = steadyInterval(times);
            return (
              <BusRow
                key={`${bus.stopId}|${bus.routeId}|${bus.headsign}`}
                routeId={bus.routeId}
                title={bus.headsign}
                details={[
                  nameOf(getStop(bus.stopId)?.name ?? ''),
                  interval ? t.every(interval) : null,
                  punctualityText(punctuality(observations, bus.routeId, bus.headsign, now), t),
                ]}
                at={times[0]}
                now={now}
                onPress={() => router.push({ pathname: '/parada/[id]', params: { id: bus.stopId } })}>
                <IconButton name="expand" label={t.bigCounter} onPress={() => router.push({ pathname: '/comptador', params: bus })} />
              </BusRow>
            );
          })}
        </View>
      )}
      <Txt size="small" muted>
        {t.scheduled}
      </Txt>
    </Page>
  );
}
