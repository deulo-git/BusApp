import { StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { Txt } from './text';

export type StopKind = 'start' | 'middle' | 'end';

/** Width and height of each mark. */
export const MARK_SIZE = { start: 26, middle: 14, end: 22 } as const;

/**
 * Told apart by shape: a ring, a small dot and a square. Always dark on white, because
 * some lines are yellow and would not show on the map.
 */
export function StopMark({ kind }: { kind: StopKind }) {
  return (
    <View style={[styles.mark, { width: MARK_SIZE[kind], height: MARK_SIZE[kind], borderRadius: kind === 'end' ? 6 : 13 }]}>
      <View style={[styles.fill, styles[kind]]} />
    </View>
  );
}

/** What each mark on a route means. */
export function StopLegend() {
  const theme = useTheme();
  const { t } = useI18n();
  const items: [StopKind, string][] = [
    ['start', t.firstStop],
    ['middle', t.middleStops],
    ['end', t.lastStop],
  ];
  return (
    <View style={styles.legend}>
      {items.map(([kind, label]) => (
        <View key={kind} style={styles.item}>
          <StopMark kind={kind} />
          <Txt size="small" color={theme.textSecondary}>
            {label}
          </Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { padding: 2, backgroundColor: '#FFFFFF' },
  fill: { flex: 1, borderColor: '#14201B' },
  start: { borderRadius: 11, borderWidth: 6 },
  middle: { borderRadius: 5, borderWidth: 3 },
  end: { borderRadius: 4, backgroundColor: '#14201B' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.md, rowGap: Spacing.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
});
