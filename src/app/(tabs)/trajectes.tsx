import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { BusRow } from '@/components/bus-row';
import { HomeNotices } from '@/components/home-notices';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { TabSwipe } from '@/components/tab-swipe';
import { network, places } from '@/data';
import { useI18n } from '@/i18n';
import { type Journey, useJourneys } from '@/lib/favorites';
import { feelRemoved } from '@/lib/haptics';
import { directLines, directRides, originsFor } from '@/lib/journeys';
import { clockOf, steadyInterval } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';
import { useNow } from '@/lib/use-now';

export default function Journeys() {
  const { t } = useI18n();
  const now = useNow();
  const { nameOf, officialUnder } = useStopNames();
  const { journeys, loaded, remove } = useJourneys();
  const removeIt = (journey: Journey) => {
    const undo = remove(journey);
    feelRemoved();
    showToast({ text: t.journeyRemoved, undo, brief: true });
  };
  const create = { label: t.newJourney, icon: 'add', onPress: () => router.push('/trajecte/nou') } as const;

  const rows = journeys.flatMap((journey) => {
    const [from, to] = [places.get(journey.from), places.get(journey.to)];
    return from && to ? [{ journey, from, to, rides: directRides(network, from, to, now) }] : [];
  });

  // EmptyTabs covers this.
  if (loaded && rows.length === 0) return null;

  return (
    <TabSwipe tab="/trajectes">
      <Page>
        <HomeNotices now={now} />
        {!loaded ? null : (
          <>
            <View>
              {rows.map(({ journey, from, to, rides }, index) => {
                const interval = steadyInterval(rides.map((r) => r.departs));
                const lines = directLines(network, from, to);
                const openCounter = () => router.push({ pathname: '/comptador', params: { from: from.key, to: to.key } });
                return (
                  <BusRow
                    index={index}
                    key={`${journey.from}|${journey.to}`}
                    routeId={rides[0]?.routeId}
                    lineIds={lines}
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
                      ...(lines.length > 0 ? [{ label: t.bigCounter, icon: 'expand', onPress: openCounter } as const] : []),
                      { label: t.seeWayBack, icon: 'swap', onPress: () => router.push({ pathname: '/trajecte/detall', params: { from: from.key, to: to.key, back: '1' } }) },
                      {
                        label: journey.name ? t.changeJourneyNickname : t.addJourneyNickname,
                        icon: 'edit',
                        onPress: () => router.push({ pathname: '/trajecte/detall', params: { from: from.key, to: to.key, naming: '1' } }),
                      },
                      { label: t.removeJourney, icon: 'trash', destructive: true, onPress: () => removeIt(journey) },
                    ]}>
                    {lines.length > 0 ? <IconButton name="expand" label={t.bigCounter} onPress={openCounter} /> : null}
                  </BusRow>
                );
              })}
            </View>
            <Button {...create} />
          </>
        )}
        <Txt size="small" muted>
          {t.scheduled}
        </Txt>
      </Page>
    </TabSwipe>
  );
}
