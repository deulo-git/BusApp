import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { network } from '@/data';
import { useI18n } from '@/i18n';
import { linesFromStop } from '@/lib/lines';
import { useStopNames } from '@/lib/stop-names';
import type { Stop } from '@/lib/types';

import { LineBadge } from './line-badge';
import { Txt } from './text';

/** A stop with its lines. `detail` replaces where they go, which tells apart stops that share a name. */
export function StopRow({ stop, detail }: { stop: Stop; detail?: string }) {
  const theme = useTheme();
  const { t } = useI18n();
  const { nameOf } = useStopNames();
  const lines = linesFromStop(network, stop.id);
  const headsigns = [...new Set(lines.flatMap((l) => l.headsigns))].join(', ');
  const text = detail ?? (headsigns ? t.towards(headsigns) : undefined);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/parada/[id]', params: { id: stop.id } })}
      accessibilityRole="button"
      accessibilityLabel={[t.stopNamed(nameOf(stop.name)), text, lines.map((l) => l.route.shortName).join(', ')].filter(Boolean).join('. ')}
      style={({ pressed }) => [styles.row, { borderBottomColor: theme.border, opacity: pressed ? 0.6 : 1 }]}>
      <View style={styles.texts}>
        <Txt weight="medium">{nameOf(stop.name)}</Txt>
        {text ? (
          <Txt size="small" muted numberOfLines={2}>
            {text}
          </Txt>
        ) : null}
      </View>
      <View style={styles.lines}>
        {lines.map(({ route }) => (
          <LineBadge key={route.id} route={route} />
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 68, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  texts: { flex: 1, gap: 2 },
  lines: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: Spacing.xs, maxWidth: '45%' },
});
