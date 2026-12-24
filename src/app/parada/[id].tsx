import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { IconButton } from '@/components/button';
import { BusMap } from '@/components/bus-map';
import { BusRow } from '@/components/bus-row';
import { NotFound } from '@/components/not-found';
import { Page } from '@/components/screen';
import { NicknameForm } from '@/components/nickname-form';
import { Txt } from '@/components/text';
import { Motion } from '@/constants/motion';
import { useTheme } from '@/constants/theme';
import { getStop, network } from '@/data';
import { useI18n } from '@/i18n';
import { punctualityText } from '@/i18n/punctuality';
import { thenText } from '@/i18n/then';
import { type Bus, useFavorites } from '@/lib/favorites';
import { feelDone, feelRemoved } from '@/lib/haptics';
import { useObservations } from '@/lib/observations';
import { punctuality } from '@/lib/punctuality';
import { nextDepartures, steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { useNow } from '@/lib/use-now';

export default function StopScreen() {
  const { id, naming: startNaming } = useLocalSearchParams<{ id: string; naming?: string }>();
  const theme = useTheme();
  const { t } = useI18n();
  const now = useNow();
  const { isFavorite, toggle } = useFavorites();
  const { observations } = useObservations();
  const { nameOf, nicknameOf, rename } = useStopNames();
  const [naming, setNaming] = useState(startNaming === '1');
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
      <Txt muted>{nicknameOf(stop.name) ? t.stopNamed(stop.name) : t.busStop}</Txt>
      {naming ? (
        <Animated.View entering={Motion.contentIn}>
          <NicknameForm
            label={t.nickname}
            example={t.nicknameExample}
            help={t.nicknameHelp}
            value={nicknameOf(stop.name)}
            onSave={(value) => {
              rename(stop.name, value);
              setNaming(false);
            }}
          />
        </Animated.View>
      ) : null}
      {rows.size === 0 ? <Txt muted>{t.noBuses}</Txt> : null}
      <View>
        {[...rows].map(([key, { bus, times }]) => {
          const favorite = isFavorite(bus);
          const interval = steadyInterval(times);
          return (
            <BusRow
              key={key}
              routeId={bus.routeId}
              title={t.towards(bus.headsign)}
              towards={bus.headsign}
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
                  onPress={() => {
                    toggle(bus);
                    if (favorite) feelRemoved();
                    else feelDone();
                  }}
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
