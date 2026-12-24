import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Affected } from '@/components/affected';
import { IconButton } from '@/components/button';
import { BusMap } from '@/components/bus-map';
import { BusRow } from '@/components/bus-row';
import { NotFound } from '@/components/not-found';
import { Page } from '@/components/screen';
import { StopNickname } from '@/components/stop-nickname';
import { Txt } from '@/components/text';
import { Motion } from '@/constants/motion';
import { useTheme } from '@/constants/theme';
import { getStop, network } from '@/data';
import { useI18n } from '@/i18n';
import { punctualityText } from '@/i18n/punctuality';
import { thenText } from '@/i18n/then';
import { type Bus, useFavorites } from '@/lib/favorites';
import { useObservations } from '@/lib/observations';
import { punctuality } from '@/lib/punctuality';
import { nextDepartures, steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { useNow } from '@/lib/use-now';

export default function StopScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { t } = useI18n();
  const now = useNow();
  const { isFavorite, toggle } = useFavorites();
  const { observations } = useObservations();
  const { nameOf, nicknameOf } = useStopNames();
  const [naming, setNaming] = useState(false);
  const stop = getStop(id);

  if (!stop) {
    return <NotFound text={t.stopNotFound} />;
  }

  const rows = new Map<string, { bus: Bus; times: Date[] }>();
  for (const { routeId, headsign, at } of nextDepartures(network, id, now, { perDirection: 5, horizonMinutes: 20 * 60 })) {
    const key = `${routeId}|${headsign}`;
    const row = rows.get(key) ?? { bus: { stopId: id, routeId, headsign }, times: [] };
    row.times.push(at);
    rows.set(key, row);
  }

  const lines = network.patterns.filter((p) => p.stopIds.includes(id)).map((p) => p.routeId);

  return (
    <Page>
      <Stack.Screen
        options={{
          title: nameOf(stop.name),
          headerRight: () => (
            <IconButton name="edit" label={nicknameOf(stop.name) ? t.changeNickname : t.addNickname} onPress={() => setNaming(!naming)} />
          ),
        }}
      />
      {nicknameOf(stop.name) ? <Txt muted>{stop.name}</Txt> : null}
      {naming ? (
        <Animated.View entering={Motion.contentIn}>
          <StopNickname name={stop.name} onDone={() => setNaming(false)} />
        </Animated.View>
      ) : null}
      <Affected days={[now, ...[...rows.values()].map((r) => r.times[0])]} lines={lines} />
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
                interval ? t.every(interval) : thenText(times, now, t),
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
      <BusMap style={styles.map} stops={[stop]} center={{ lat: stop.lat, lon: stop.lon, span: 0.006 }} label={t.stopMap(nameOf(stop.name))} />
    </Page>
  );
}

const styles = StyleSheet.create({ map: { height: 220, borderRadius: 12, overflow: 'hidden' } });
