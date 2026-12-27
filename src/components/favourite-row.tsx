import { useState } from 'react';

import { getStop } from '@/data';
import { useI18n } from '@/i18n';
import { type Bus, useFavorites } from '@/lib/favorites';
import { feelRemoved } from '@/lib/haptics';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';
import { useAlarmAction } from '@/lib/use-alarm-action';
import { useTapChoice } from '@/lib/use-tap-choice';

import { IconButton } from './button';
import { BusRow } from './bus-row';
import { NicknameDialog } from './nickname-dialog';

/** A favourite bus. Dragged to the left it offers to go away; to the right, the alarm; held, it opens the menu. */
export function FavouriteRow({ index, bus, times, now }: { index: number; bus: Bus; times: Date[]; now: Date }) {
  const { t } = useI18n();
  const [naming, setNaming] = useState(false);
  const { remove } = useFavorites();
  const { nicknameOf, rename: renameStop } = useStopNames();
  const alarm = useAlarmAction(
    times.map((at) => ({ bus, at })),
    now,
  );
  const stopName = getStop(bus.stopId)?.name ?? '';
  const nickname = nicknameOf(stopName);
  const { href, other } = useTapChoice({ pathname: '/parada/[id]', params: { id: bus.stopId } }, { pathname: '/comptador', params: { ...bus, favourite: '1' } });

  const removeIt = () => {
    const undo = remove(bus);
    feelRemoved();
    showToast({ text: t.favouriteRemoved, icon: 'trash', undo, brief: true });
  };

  const rename = {
    label: nickname ? t.changeNickname : t.addNickname,
    icon: 'edit',
    // From the menu, once it has gone: iOS does not open a window while another closes.
    onPress: () => setTimeout(() => setNaming(true), 350),
  } as const;

  return (
    <>
      <BusRow
        routeId={bus.routeId}
        index={index}
        // Always where it is taken first, and then where it goes.
        title={t.fromStop(nickname ?? stopName)}
        towards={bus.headsign}
        details={[
          t.towards(bus.headsign),
          alarm.detail,
        ]}
        at={times[0]}
        now={now}
        href={href}
        toRight={[alarm.swipe, { ...rename, label: t.alias, onPress: () => setNaming(true) }]}
        toLeft={[{ label: t.remove, icon: 'trash', destructive: true, onPress: removeIt }]}
        menu={[
          ...(other ? [other] : []),
          alarm.action,
          rename,
          { label: t.removeFavourite, icon: 'trash', destructive: true, onPress: removeIt },
        ]}>
        {other ? <IconButton name={other.icon} label={other.label} onPress={other.onPress} /> : null}
      </BusRow>
      <NicknameDialog open={naming} title={rename.label} of={stopName} example={t.nicknameExample} value={nickname} onSave={(value) => renameStop(stopName, value)} onClose={() => setNaming(false)} />
    </>
  );
}
