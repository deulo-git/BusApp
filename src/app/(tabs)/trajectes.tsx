import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { BusRow } from '@/components/bus-row';
import { Empty } from '@/components/empty';
import { HomeNotices } from '@/components/home-notices';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { network, places } from '@/data';
import { useI18n } from '@/i18n';
import { type Journey, useJourneys } from '@/lib/favorites';
import { useGestureHint } from '@/lib/gesture-hint';
import { feelRemoved } from '@/lib/haptics';
import { directRides, originsFor } from '@/lib/journeys';
import { clockOf, steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';
import { useNow } from '@/lib/use-now';

export default function Journeys() {
  const { t } = useI18n();
  const now = useNow();
  const { nameOf, officialUnder } = useStopNames();
  const { journeys, remove } = useJourneys();
  const hint = useGestureHint();
  const removeIt = (journey: Journey) => {
    const undo = remove(journey);
    feelRemoved();
    showToast({ text: t.journeyRemoved, undo });
  };
  const create = { label: t.newJourney, icon: 'add', onPress: () => router.push('/trajecte/nou') } as const;

  const rows = journeys.flatMap((journey) => {
    const [from, to] = [places.get(journey.from), places.get(journey.to)];
    return from && to ? [{ journey, from, to, rides: directRides(network, from, to, now) }] : [];
  });

  return (
    <Page>
      <HomeNotices now={now} />
      {rows.length === 0 ? (
        <Empty title={t.journeysEmpty} body={t.journeysHint} action={create} />
      ) : (
        <>
          <View>
            {rows.map(({ journey, from, to, rides }) => {
              const interval = steadyInterval(rides.map((r) => r.departs));
              return (
                <BusRow
                  key={`${journey.from}|${journey.to}`}
                  routeId={rides[0]?.routeId}
                  title={journey.name ?? t.upTo(nameOf(to.name))}
                  towards={rides[0]?.headsign}
                  details={[
                    t.boardAt(nameOf(from.name)),
                    journey.name ? t.alightAt(nameOf(to.name)) : officialUnder(to.name) ? t.alightAt(to.name) : null,
                    rides[0] && rides[0].headsign !== to.name ? { strong: t.towards(rides[0].headsign) } : null,
                    rides[0] ? t.arrivesAt(clockOf(rides[0].arrives)) : originsFor(network, to).has(from.key) ? t.noDirect : t.noDirectLine, interval ? t.every(interval) : null]}
                  at={rides[0]?.departs}
                  now={now}
                  href={{ pathname: '/trajecte/detall', params: { from: from.key, to: to.key } }}
                  toLeft={{ label: t.remove, icon: 'trash', destructive: true, onPress: () => removeIt(journey) }}
                  menu={[
                    { label: t.seeWayBack, icon: 'swap', onPress: () => router.push({ pathname: '/trajecte/detall', params: { from: from.key, to: to.key, back: '1' } }) },
                    {
                      label: journey.name ? t.changeJourneyNickname : t.addJourneyNickname,
                      icon: 'edit',
                      onPress: () => router.push({ pathname: '/trajecte/detall', params: { from: from.key, to: to.key, naming: '1' } }),
                    },
                    { label: t.removeJourney, icon: 'trash', destructive: true, onPress: () => removeIt(journey) },
                  ]}
                />
              );
            })}
          </View>
          <Button {...create} />
        </>
      )}
      {hint && rows.length > 0 ? (
        <Txt size="small" muted>
          {t.gestureHint}
        </Txt>
      ) : null}
      <Txt size="small" muted>
        {t.scheduled}
      </Txt>
    </Page>
  );
}
