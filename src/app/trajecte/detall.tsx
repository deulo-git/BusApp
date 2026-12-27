import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { BusRow } from '@/components/bus-row';
import { LineBadges } from '@/components/line-badges';
import { NicknameDialog } from '@/components/nickname-dialog';
import { NotFound } from '@/components/not-found';
import { RideMap } from '@/components/ride-map';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { ScreenHeading } from '@/components/top-bar';
import { Spacing, useTheme } from '@/constants/theme';
import { network, places } from '@/data';
import { useI18n } from '@/i18n';
import { type Journey, useJourneys } from '@/lib/favorites';
import { feelRemoved } from '@/lib/haptics';
import { directLines, directRides, originsFor, wayBack } from '@/lib/journeys';
import { clockOf } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';
import { useNow } from '@/lib/use-now';

export default function JourneyScreen() {
  const params = useLocalSearchParams<Journey & { back?: string }>();
  const theme = useTheme();
  const { t } = useI18n();
  const now = useNow();
  const { nameOf } = useStopNames();
  const { remove, rename, nameOfJourney } = useJourneys();
  const name = nameOfJourney(params);
  const [naming, setNaming] = useState(false);
  const startNaming = useCallback(() => setNaming(true), []);
  const [back, setBack] = useState(params.back === '1');
  const [origin, end] = [places.get(params.from), places.get(params.to)];
  if (!origin || !end) return <NotFound text={t.stopNotFound} />;
  const { from, to } = back ? wayBack(network, places, origin, end) : { from: origin, to: end };

  const rides = directRides(network, from, to, now, { limit: 8 });

  return (
    <Page>
      <ScreenHeading title={name ?? t.upTo(nameOf(to.name))} icon="edit" label={name ? t.changeJourneyNickname : t.addJourneyNickname} onPress={startNaming} />
      <NicknameDialog
        open={naming}
        title={name ? t.changeJourneyNickname : t.addJourneyNickname}
        of={`${nameOf(origin.name)} – ${nameOf(end.name)}`}
        example={t.journeyNicknameExample}
        value={name}
        onSave={(value) => rename({ from: params.from, to: params.to }, value)}
        onClose={() => setNaming(false)}
      />
      <RideMap style={styles.map} from={from} to={to} ride={rides[0]} />
      <Button label={t.swap} icon="swap" kind="outline" onPress={() => setBack(!back)} />
      <View>
        <Txt size="heading" weight="semibold">
          {t.directBuses}
        </Txt>
        <Txt muted>{t.fromStop(nameOf(from.name))}</Txt>
        {/* The title says it, unless the trip has a name of its own. */}
        {name ? <Txt muted>{t.upTo(nameOf(to.name))}</Txt> : null}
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
      <View style={[styles.danger, { borderColor: theme.danger }]}>
        <Txt weight="semibold" color={theme.danger} accessibilityRole="header">
          {t.dangerZone}
        </Txt>
        <Button
          label={t.removeJourney}
          icon="trash"
          kind="danger"
          onPress={() => {
            const undo = remove({ from: params.from, to: params.to });
            feelRemoved();
            showToast({ text: t.journeyRemoved, undo, brief: true });
            if (router.canGoBack()) router.back();
            else router.replace('/' as Href);
          }}
        />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  map: { height: 280, borderRadius: 12, overflow: 'hidden' },
  danger: { gap: Spacing.md, marginTop: Spacing.lg, padding: Spacing.md, borderRadius: 14, borderWidth: 1 },
});
