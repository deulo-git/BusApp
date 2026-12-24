import { router } from 'expo-router';
import { View } from 'react-native';

import { Affected } from '@/components/affected';
import { Button } from '@/components/button';
import { BusRow } from '@/components/bus-row';
import { Empty } from '@/components/empty';
import { HomeNotices } from '@/components/home-notices';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { network, places } from '@/data';
import { useI18n } from '@/i18n';
import { useJourneys } from '@/lib/favorites';
import { directRides, originsFor } from '@/lib/journeys';
import { clockOf, steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { useNow } from '@/lib/use-now';

export default function Journeys() {
  const { t } = useI18n();
  const now = useNow();
  const { nameOf, officialUnder } = useStopNames();
  const { journeys } = useJourneys();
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
                  title={nameOf(to.name)}
                  details={[officialUnder(to.name), t.from(nameOf(from.name)), rides[0] ? t.arrivesAt(clockOf(rides[0].arrives)) : originsFor(network, to).has(from.key) ? t.noDirect : t.noDirectLine, interval ? t.every(interval) : null]}
                  at={rides[0]?.departs}
                  now={now}
                  onPress={() => router.push({ pathname: '/trajecte/detall', params: journey })}
                />
              );
            })}
          </View>
          <Affected brief days={[now, ...rows.map((r) => r.rides[0]?.departs)]} lines={rows.flatMap((r) => r.rides.map((ride) => ride.routeId))} />
          <Button {...create} />
        </>
      )}
      <Txt size="small" muted>
        {t.scheduled}
      </Txt>
    </Page>
  );
}
