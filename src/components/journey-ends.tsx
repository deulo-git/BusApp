import { useState } from 'react';
import { Image, Linking, StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { getStop } from '@/data';
import { useI18n } from '@/i18n';
import { streetViewUrl } from '@/lib/geo';
import type { Place, Ride } from '@/lib/journeys';
import { useStopNames } from '@/lib/stop-names';

import { IconButton } from './button';
import { SMALL_PIN } from './map-images';
import { NicknameDialog } from './nickname-dialog';
import { Txt } from './text';

/** One end of the trip: its name, which can be changed here, and how the place looks. */
function End({ kind, place, stopId }: { kind: 'start' | 'end'; place: Place; /** The side of the street the bus uses. */ stopId: string }) {
  const { t } = useI18n();
  const { nameOf, nicknameOf, officialUnder, rename } = useStopNames();
  const [naming, setNaming] = useState(false);
  const stop = getStop(stopId);
  const name = nameOf(place.name);
  const official = officialUnder(place.name);
  const title = official ? t.changeNickname : t.addNickname;
  return (
    <View style={styles.end}>
      <View style={styles.texts}>
        <Txt size="small" muted>
          {kind === 'start' ? t.startStop : t.endStop}
        </Txt>
        <Txt size="heading" weight="semibold">
          {name}
        </Txt>
        {official ? (
          <Txt size="small" muted>
            {official}
          </Txt>
        ) : null}
      </View>
      {stop ? <IconButton name="camera" label={t.seeStreet(name)} onPress={() => Linking.openURL(streetViewUrl(stop))} /> : null}
      <IconButton name="edit" label={`${title}: ${name}`} onPress={() => setNaming(true)} />
      <NicknameDialog
        open={naming}
        title={title}
        of={place.name}
        example={t.nicknameExample}
        value={nicknameOf(place.name)}
        onSave={(value) => rename(place.name, value)}
        onClose={() => setNaming(false)}
      />
    </View>
  );
}

/** The two stops of a trip, joined as on the map. */
export function JourneyEnds({ from, to, ride, onSwap }: { from: Place; to: Place; ride?: Ride; onSwap: () => void }) {
  const theme = useTheme();
  const { t } = useI18n();
  const track = <View style={[styles.track, { backgroundColor: theme.border }]} />;
  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.row}>
        <View style={styles.rail} aria-hidden>
          <View style={styles.fill} />
          <Image source={SMALL_PIN.start} style={styles.pin} />
          {track}
        </View>
        {/* By stop: a window left open does not pass to the other one. */}
        <End key={from.key} kind="start" place={from} stopId={ride?.fromStopId ?? from.stopIds[0]} />
      </View>
      <View style={styles.row}>
        <View style={styles.rail} aria-hidden>
          {track}
        </View>
        <View style={[styles.line, { backgroundColor: theme.border }]} />
        <IconButton name="swap" label={t.swap} onPress={onSwap} />
      </View>
      <View style={styles.row}>
        <View style={styles.rail} aria-hidden>
          {track}
          <Image source={SMALL_PIN.end} style={styles.pin} />
          <View style={styles.fill} />
        </View>
        <End key={to.key} kind="end" place={to} stopId={ride?.stopIds.at(-1) ?? to.stopIds[0]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { borderRadius: 14, borderWidth: 1, paddingVertical: Spacing.xs, paddingLeft: Spacing.md, paddingRight: Spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  rail: { width: 18, alignSelf: 'stretch', alignItems: 'center' },
  pin: { width: 18, height: 24 },
  track: { flex: 1, width: 2 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  end: { flex: 1, minHeight: 72, flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm },
  texts: { flex: 1, gap: 2 },
});
