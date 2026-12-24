import { Stack, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/button';
import { BusMap } from '@/components/bus-map';
import { BusRow } from '@/components/bus-row';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { useTheme } from '@/constants/theme';
import { getStop, network } from '@/data';
import { useI18n } from '@/i18n';
import { punctualityText } from '@/i18n/punctuality';
import { type Bus, useFavorites } from '@/lib/favorites';
import { useObservations } from '@/lib/observations';
import { punctuality } from '@/lib/punctuality';
import { clockOf, nextDepartures, steadyInterval } from '@/lib/schedule';
import { useNow } from '@/lib/use-now';

export default function StopScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { t } = useI18n();
  const now = useNow();
  const { isFavorite, toggle } = useFavorites();
  const { observations } = useObservations();
  const stop = getStop(id);

  if (!stop) {
    return (
      <Page>
        <Txt>{t.stopNotFound}</Txt>
      </Page>
    );
  }

  const rows = new Map<string, { bus: Bus; times: Date[] }>();
  for (const { routeId, headsign, at } of nextDepartures(network, id, now, { perDirection: 5, horizonMinutes: 20 * 60 })) {
    const key = `${routeId}|${headsign}`;
    const row = rows.get(key) ?? { bus: { stopId: id, routeId, headsign }, times: [] };
    row.times.push(at);
    rows.set(key, row);
  }

  return (
    <Page>
      <Stack.Screen options={{ title: stop.name }} />
      {rows.size === 0 ? <Txt muted>{t.noBuses}</Txt> : null}
      <View>
        {[...rows].map(([key, { bus, times }]) => {
          const favorite = isFavorite(bus);
          const interval = steadyInterval(times);
          return (
            <BusRow
              key={key}
              routeId={bus.routeId}
              title={bus.headsign}
              details={[
                interval ? t.every(interval) : times.length > 1 ? t.thenAt(times.slice(1, 3).map(clockOf)) : null,
                punctualityText(punctuality(observations, bus.routeId, bus.headsign, now), t),
              ]}
              at={times[0]}
              now={now}
              onPress={() => router.push({ pathname: '/linia/[id]', params: { id: bus.routeId, headsign: bus.headsign } })}>
              <View>
              <IconButton
                name={favorite ? 'starOn' : 'star'}
                label={favorite ? t.removeFavourite : t.addFavourite}
                color={favorite ? theme.accent : theme.textSecondary}
                selected={favorite}
                onPress={() => toggle(bus)}
              />
              <IconButton name="expand" label={t.bigCounter} onPress={() => router.push({ pathname: '/comptador', params: bus })} />
              </View>
            </BusRow>
          );
        })}
      </View>
      <Txt size="small" muted>
        {t.scheduled}
      </Txt>
      <BusMap style={styles.map} stops={[stop]} center={{ lat: stop.lat, lon: stop.lon, span: 0.006 }} label={t.stopMap(stop.name)} />
    </Page>
  );
}

const styles = StyleSheet.create({ map: { height: 220, borderRadius: 12, overflow: 'hidden' } });
