import { StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { Txt } from './text';

export type StopKind = 'start' | 'middle' | 'end';

/** Width and height of each mark. */
export const MARK_SIZE = { start: 24, middle: 12, end: 24 } as const;

/**
 * Told apart by shape: a ring, a small dot and a disc with a square, as on a stop button. Always dark on white, because
 * some lines are yellow and would not show on the map.
 */
export function StopMark({ kind }: { kind: StopKind }) {
  return (
    <View style={[styles.mark, { width: MARK_SIZE[kind], height: MARK_SIZE[kind] }]}>
      <View style={[styles.fill, styles[kind]]}>{kind === 'end' ? <View style={styles.square} /> : null}</View>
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
  mark: { padding: 2, borderRadius: 12, backgroundColor: '#FFFFFF' },
  fill: { flex: 1, borderRadius: 10, borderColor: '#14201B', alignItems: 'center', justifyContent: 'center' },
  start: { borderWidth: 5 },
  middle: { borderWidth: 2 },
  end: { backgroundColor: '#14201B' },
  square: { width: 7, height: 7, borderRadius: 1.5, backgroundColor: '#FFFFFF' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.md, rowGap: Spacing.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
});
