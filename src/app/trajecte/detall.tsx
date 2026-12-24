import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Affected } from '@/components/affected';
import { Button } from '@/components/button';
import { BusRow } from '@/components/bus-row';
import { NotFound } from '@/components/not-found';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { network, places } from '@/data';
import { useI18n } from '@/i18n';
import { type Journey, useJourneys } from '@/lib/favorites';
import { directRides, originsFor, wayBack } from '@/lib/journeys';
import { clockOf, steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { useNow } from '@/lib/use-now';

export default function JourneyScreen() {
  const params = useLocalSearchParams<Journey>();
  const { t } = useI18n();
  const now = useNow();
  const { nameOf, officialUnder } = useStopNames();
  const { remove } = useJourneys();
  const [back, setBack] = useState(false);
  const [asking, setAsking] = useState(false);
  const [origin, end] = [places.get(params.from), places.get(params.to)];
  if (!origin || !end) return <NotFound text={t.stopNotFound} />;
  const { from, to } = back ? wayBack(network, places, origin, end) : { from: origin, to: end };

  const rides = directRides(network, from, to, now, { limit: 8 });
  // One destination on all of them says nothing new on each row.
  const several = new Set(rides.map((r) => r.headsign)).size > 1;
  const interval = steadyInterval(rides.map((r) => r.departs));

  return (
    <Page>
      <View style={styles.names}>
        <Txt muted>{t.from(nameOf(from.name))}</Txt>
        <Txt size="title" weight="semibold">
          {nameOf(to.name)}
        </Txt>
        {officialUnder(to.name) ? <Txt muted>{to.name}</Txt> : null}
        {interval ? <Txt muted>{t.every(interval)}</Txt> : null}
      </View>
      <Button label={t.swap} icon="swap" kind="outline" onPress={() => setBack(!back)} />
      <Affected days={rides.map((r) => r.departs)} lines={rides.map((r) => r.routeId)} />
      <View>
        <Txt size="heading" weight="semibold">
          {t.directBuses}
        </Txt>
        {rides.length === 0 ? <Txt muted>{originsFor(network, to).has(from.key) ? t.noDirect : t.noDirectLine}</Txt> : null}
        {rides.map((ride) => (
          <BusRow
            key={`${ride.routeId}|${ride.headsign}|${ride.departs.getTime()}`}
            routeId={ride.routeId}
            title={t.departsAt(clockOf(ride.departs))}
            towards={ride.headsign}
            details={[t.arrivesAt(clockOf(ride.arrives)), several ? t.towards(ride.headsign) : null]}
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
        label={asking ? t.confirmRemove : t.removeJourney}
        kind="outline"
        onPress={() => {
          if (!asking) return setAsking(true);
          remove({ from: params.from, to: params.to });
          router.back();
        }}
      />
    </Page>
  );
}

const styles = StyleSheet.create({ names: { gap: Spacing.xs } });
