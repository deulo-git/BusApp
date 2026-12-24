import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Affected } from '@/components/affected';
import { Button } from '@/components/button';
import { BusRow } from '@/components/bus-row';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { network, places } from '@/data';
import { useI18n } from '@/i18n';
import { type Journey, useJourneys } from '@/lib/favorites';
import { directRides } from '@/lib/journeys';
import { clockOf, steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { useNow } from '@/lib/use-now';

export default function JourneyScreen() {
  const params = useLocalSearchParams<Journey>();
  const { t } = useI18n();
  const now = useNow();
  const { nameOf } = useStopNames();
  const { remove } = useJourneys();
  const [back, setBack] = useState(false);
  const from = places.get(back ? params.to : params.from);
  const to = places.get(back ? params.from : params.to);
  if (!from || !to) return null;

  const rides = directRides(network, from, to, now, { limit: 8 });
  const interval = steadyInterval(rides.map((r) => r.departs));

  return (
    <Page>
      <Stack.Screen options={{ title: nameOf(to.name) }} />
      <View style={styles.names}>
        <Txt muted>{t.from(nameOf(from.name))}</Txt>
        <Txt size="title" weight="semibold">
          {nameOf(to.name)}
        </Txt>
        {interval ? <Txt muted>{t.every(interval)}</Txt> : null}
      </View>
      <Button label={t.swap} icon="swap" kind="outline" onPress={() => setBack(!back)} />
      <Affected days={rides.map((r) => r.departs)} lines={rides.map((r) => r.routeId)} />
      <View>
        <Txt size="heading" weight="semibold">
          {t.directBuses}
        </Txt>
        {rides.length === 0 ? <Txt muted>{t.noDirect}</Txt> : null}
        {rides.map((ride) => (
          <BusRow
            key={`${ride.routeId}|${ride.headsign}|${ride.departs.getTime()}`}
            routeId={ride.routeId}
            title={ride.headsign}
            details={[`${t.departs} ${clockOf(ride.departs)}, ${t.arrives.toLowerCase()} ${clockOf(ride.arrives)}`]}
            at={ride.departs}
            now={now}
            onPress={() => router.push({ pathname: '/parada/[id]', params: { id: ride.fromStopId } })}
          />
        ))}
      </View>
      <Txt size="small" muted>
        {t.scheduled}
      </Txt>
      <Button
        label={t.removeJourney}
        kind="outline"
        onPress={() => {
          remove({ from: params.from, to: params.to });
          router.back();
        }}
      />
    </Page>
  );
}

const styles = StyleSheet.create({ names: { gap: Spacing.xs } });
