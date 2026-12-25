import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { BusRow } from '@/components/bus-row';
import { LineBadges } from '@/components/line-badges';
import { NicknameForm } from '@/components/nickname-form';
import { NotFound } from '@/components/not-found';
import { RideMap } from '@/components/ride-map';
import { StopLegend } from '@/components/stop-mark';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { network, places } from '@/data';
import { useI18n } from '@/i18n';
import { type Journey, useJourneys } from '@/lib/favorites';
import { feelRemoved } from '@/lib/haptics';
import { directLines, directRides, originsFor, wayBack } from '@/lib/journeys';
import { clockOf, steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';
import { useNow } from '@/lib/use-now';

export default function JourneyScreen() {
  const params = useLocalSearchParams<Journey & { back?: string; naming?: string }>();
  const { t } = useI18n();
  const now = useNow();
  const { nameOf, officialUnder } = useStopNames();
  const { remove, rename, nameOfJourney } = useJourneys();
  const name = nameOfJourney(params);
  const [naming, setNaming] = useState(params.naming === '1');
  const [back, setBack] = useState(params.back === '1');
  const [origin, end] = [places.get(params.from), places.get(params.to)];
  if (!origin || !end) return <NotFound text={t.stopNotFound} />;
  const { from, to } = back ? wayBack(network, places, origin, end) : { from: origin, to: end };

  const rides = directRides(network, from, to, now, { limit: 8 });
  const interval = steadyInterval(rides.map((r) => r.departs));

  return (
    <Page>
      <Stack.Screen
        options={{
          title: t.journey,
          headerRight: () => <IconButton name="edit" label={name ? t.changeJourneyNickname : t.addJourneyNickname} onPress={() => setNaming(!naming)} />,
        }}
      />
      {naming ? (
        <NicknameForm
          label={t.journeyNickname}
          example={t.journeyNicknameExample}
          value={name}
          onSave={(value) => {
            rename({ from: params.from, to: params.to }, value);
            setNaming(false);
          }}
        />
      ) : null}
      <View style={styles.names}>
        <Txt size="title" weight="semibold">
          {name ?? t.upTo(nameOf(to.name))}
        </Txt>
        <Txt muted>{t.boardAt(nameOf(from.name))}</Txt>
        {name || officialUnder(to.name) ? <Txt muted>{t.alightAt(name ? nameOf(to.name) : to.name)}</Txt> : null}
        {interval ? <Txt muted>{t.every(interval)}</Txt> : null}
      </View>
      <Button label={t.swap} icon="swap" kind="outline" onPress={() => setBack(!back)} />
      <View>
        <Txt size="heading" weight="semibold">
          {t.directBuses}
        </Txt>
        {rides.length === 0 ? <LineBadges across routeIds={directLines(network, from, to)} /> : null}
        {rides.length === 0 ? <Txt muted>{originsFor(network, to).has(from.key) ? t.noDirect : t.noDirectLine}</Txt> : null}
        {rides.map((ride, index) => (
          <BusRow
            index={index}
            key={`${ride.routeId}|${ride.headsign}|${ride.departs.getTime()}`}
            routeId={ride.routeId}
            title={t.departsAt(clockOf(ride.departs))}
            towards={ride.headsign}
            details={[t.arrivesAt(clockOf(ride.arrives)), t.towards(ride.headsign)]}
            at={ride.departs}
            now={now}
            onPress={() => router.push({ pathname: '/parada/[id]', params: { id: ride.fromStopId } })}
          />
        ))}
      </View>
      <Txt size="small" muted>
        {t.scheduled}
      </Txt>
      <RideMap style={styles.map} from={from} to={to} ride={rides[0]} />
      <StopLegend />
      <Button
        label={t.removeJourney}
        kind="outline"
        onPress={() => {
          const undo = remove({ from: params.from, to: params.to });
          feelRemoved();
          showToast({ text: t.journeyRemoved, undo, brief: true });
          if (router.canGoBack()) router.back();
          else router.replace('/trajectes');
        }}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  names: { gap: Spacing.xs },
  map: { height: 280, borderRadius: 12, overflow: 'hidden' },
});
