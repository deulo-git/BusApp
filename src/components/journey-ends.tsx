import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';
import type { Place } from '@/lib/journeys';
import { useStopNames } from '@/lib/stop-names';

import { IconButton } from './button';
import { PIN_COLOR, SMALL_PIN } from './map-images';
import { NicknameDialog } from './nickname-dialog';
import { Txt } from './text';

/** One end of the trip, told by its pin, and its name, which can be changed here. */
function End({ kind, place }: { kind: 'start' | 'end'; place: Place }) {
  const theme = useTheme();
  const { t } = useI18n();
  const { nameOf, nicknameOf, officialUnder, rename } = useStopNames();
  const [naming, setNaming] = useState(false);
  const name = nameOf(place.name);
  const official = officialUnder(place.name);
  const title = official ? t.changeNickname : t.addNickname;
  const track = <View style={[styles.track, { backgroundColor: theme.border }]} />;
  return (
    <View style={styles.end}>
      <View style={styles.rail} aria-hidden>
        {kind === 'end' ? track : <View style={styles.fill} />}
        <Image source={SMALL_PIN[kind]} style={styles.pin} />
        {kind === 'start' ? track : <View style={styles.fill} />}
      </View>
      <View style={styles.texts} accessible accessibilityLabel={[`${kind === 'start' ? t.startStop : t.endStop}: ${name}`, official].filter(Boolean).join(', ')}>
        <Txt weight="semibold" numberOfLines={2}>
          {name}
        </Txt>
        {official ? (
          <Txt size="small" muted numberOfLines={1}>
            {official}
          </Txt>
        ) : null}
      </View>
      {/* As its pin: each pencil changes another name. */}
      <IconButton name="edit" label={`${title}: ${name}`} color={PIN_COLOR[kind]} onPress={() => setNaming(true)} />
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

/** The two stops of a trip, joined as on the map, in as little height as two buttons allow. */
export function JourneyEnds({ from, to, onSwap }: { from: Place; to: Place; onSwap: () => void }) {
  const theme = useTheme();
  const { t } = useI18n();
  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.fill}>
        {/* By stop: a window left open does not pass to the other one. */}
        <End key={from.key} kind="start" place={from} />
        <End key={to.key} kind="end" place={to} />
      </View>
      <IconButton name="swap" label={t.swap} onPress={onSwap} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { borderRadius: 14, borderWidth: 1, paddingLeft: Spacing.md, paddingRight: Spacing.xs, paddingVertical: Spacing.xs, flexDirection: 'row', alignItems: 'center' },
  end: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  rail: { width: 18, alignSelf: 'stretch', alignItems: 'center' },
  pin: { width: 18, height: 24 },
  track: { flex: 1, width: 2 },
  texts: { flex: 1, paddingVertical: Spacing.xs },
});
