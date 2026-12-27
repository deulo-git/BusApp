import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { JourneyEnds } from '@/components/journey-ends';
import { LineBadges } from '@/components/line-badges';
import { NicknameDialog } from '@/components/nickname-dialog';
import { NotFound } from '@/components/not-found';
import { PageTitle } from '@/components/page-title';
import { RideMap } from '@/components/ride-map';
import { RideRow } from '@/components/ride-row';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { network, places } from '@/data';
import { useI18n } from '@/i18n';
import { type Journey, useJourneys } from '@/lib/favorites';
import { directLines, directRides, originsFor, wayBack } from '@/lib/journeys';
import { useStopNames } from '@/lib/stop-names';
import { useNow } from '@/lib/use-now';
import { useRemoveFavourite } from '@/lib/use-remove-favourite';

export default function JourneyScreen() {
  const params = useLocalSearchParams<Journey & { back?: string }>();
  const { t } = useI18n();
  const now = useNow();
  const { nameOf } = useStopNames();
  const { rename, nameOfJourney } = useJourneys();
  const remove = useRemoveFavourite();
  const name = nameOfJourney(params);
  const [naming, setNaming] = useState(false);
  const [back, setBack] = useState(params.back === '1');
  const [origin, end] = [places.get(params.from), places.get(params.to)];
  if (!origin || !end) return <NotFound text={t.stopNotFound} />;
  const { from, to } = back ? wayBack(network, places, origin, end) : { from: origin, to: end };

  const rides = directRides(network, from, to, now, { limit: 8 });

  return (
    <Page>
      <PageTitle action={{ icon: 'editTrip', label: name ? t.changeJourneyNickname : t.addJourneyNickname, onPress: () => setNaming(true) }}>{name ?? t.upTo(nameOf(to.name))}</PageTitle>
      <NicknameDialog
        open={naming}
        title={name ? t.changeJourneyNickname : t.addJourneyNickname}
        of={`${nameOf(origin.name)} – ${nameOf(end.name)}`}
        example={t.journeyNicknameExample}
        value={name}
        onSave={(value) => rename({ from: params.from, to: params.to }, value)}
        onClose={() => setNaming(false)}
      />
      <JourneyEnds from={from} to={to} onSwap={() => setBack(!back)} />
      <RideMap style={styles.map} from={from} to={to} ride={rides[0]} />
      <View>
        <Txt size="heading" weight="semibold">
          {t.directBuses}
        </Txt>
        {rides.length === 0 ? <LineBadges across routeIds={directLines(network, from, to)} /> : null}
        {rides.length === 0 ? <Txt muted>{originsFor(network, to).has(from.key) ? t.noDirect : t.noDirectLine}</Txt> : null}
        {rides.map((ride, index) => (
          <RideRow key={`${ride.routeId}|${ride.headsign}|${ride.departs.getTime()}`} ride={ride} index={index} now={now} />
        ))}
      </View>
      <Txt size="small" muted>
        {t.scheduled}
      </Txt>
      <Button
        label={t.removeJourney}
        icon="trash"
        kind="danger"
        onPress={() => {
          remove({ journey: { from: params.from, to: params.to } });
          if (router.canGoBack()) router.back();
          else router.replace('/' as Href);
        }}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  map: { height: 220, borderRadius: 14, overflow: 'hidden' },
});
