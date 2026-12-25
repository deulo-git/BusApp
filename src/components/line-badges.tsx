import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { getRoute } from '@/data';

import { LineBadge } from './line-badge';

/** The lines of a trip, one under the other in a row or side by side. */
export function LineBadges({ routeIds, across = false }: { routeIds: string[]; across?: boolean }) {
  return (
    <View style={[styles.lines, across ? styles.across : null]}>
      {routeIds.map(getRoute).map((route, i) => (route ? <LineBadge key={route.id} route={route} index={i} /> : null))}
    </View>
  );
}

const styles = StyleSheet.create({ lines: { gap: Spacing.xs }, across: { flexDirection: 'row', flexWrap: 'wrap' } });
