import { router } from 'expo-router';
import { useState } from 'react';

import { network } from '@/data';
import { useI18n } from '@/i18n';
import { type Journey, useJourneys } from '@/lib/favorites';
import { feelRemoved } from '@/lib/haptics';
import { type Place, type Ride, busOf, directLines, originsFor } from '@/lib/journeys';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';
import { useAlarmAction } from '@/lib/use-alarm-action';
import { useTapChoice } from '@/lib/use-tap-choice';

import { IconButton } from './button';
import { BusRow } from './bus-row';
import { NicknameDialog } from './nickname-dialog';

type Props = { index: number; journey: Journey; from: Place; to: Place; rides: Ride[]; now: Date };

/** A favourite with a destination: the next bus of any line that goes there. Same gestures as FavouriteRow. */
export function JourneyRow({ index, journey, from, to, rides, now }: Props) {
  const { t } = useI18n();
  const [naming, setNaming] = useState(false);
  const { remove, rename: renameJourney } = useJourneys();
  const { nameOf } = useStopNames();
  const alarm = useAlarmAction(
    rides.map((ride) => ({ bus: busOf(ride), at: ride.departs })),
    now,
  );
  const next = rides[0];
  const lines = directLines(network, from, to);
  const params = { from: from.key, to: to.key };
  const { href, other } = useTapChoice({ pathname: '/trajecte/detall', params }, lines.length > 0 ? { pathname: '/comptador', params: { ...params, favourite: '1' } } : null);
  const removeIt = () => {
    const undo = remove(journey);
    feelRemoved();
    showToast({ text: t.journeyRemoved, icon: 'trash', undo, brief: true });
  };

  const rename = {
    label: journey.name ? t.changeJourneyNickname : t.addJourneyNickname,
    icon: 'edit',
    // From the menu, once it has gone: iOS does not open a window while another closes.
    onPress: () => setTimeout(() => setNaming(true), 350),
  } as const;

  return (
    <>
      <BusRow
        index={index}
        routeId={next?.routeId}
        lineIds={lines}
        title={journey.name ?? t.upTo(nameOf(to.name))}
        towards={next?.headsign}
        // Only what tells it apart: the rest is on its screen.
        details={[
          t.fromStop(nameOf(from.name)),
          next ? null : originsFor(network, to).has(from.key) ? t.noDirect : t.noDirectLine,
          alarm.detail,
        ]}
        at={next?.departs}
        now={now}
        href={href}
        toRight={[alarm.swipe, { ...rename, label: t.alias, onPress: () => setNaming(true) }]}
        toLeft={[{ label: t.remove, icon: 'trash', destructive: true, onPress: removeIt }]}
        menu={[
          ...(other ? [other] : []),
          alarm.action,
          { label: t.seeWayBack, icon: 'swap', onPress: () => router.push({ pathname: '/trajecte/detall', params: { ...params, back: '1' } }) },
          rename,
          { label: t.removeJourney, icon: 'trash', destructive: true, onPress: removeIt },
        ]}>
        {other ? <IconButton name={other.icon} label={other.label} onPress={other.onPress} /> : null}
      </BusRow>
      <NicknameDialog open={naming} title={rename.label} of={`${nameOf(from.name)} – ${nameOf(to.name)}`} example={t.journeyNicknameExample} value={journey.name} onSave={(value) => renameJourney(journey, value)} onClose={() => setNaming(false)} />
    </>
  );
}
