import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Type, useTheme } from '@/constants/theme';
import { getRoute } from '@/data';
import { formatWait } from '@/lib/schedule';
import type { Departure } from '@/lib/types';

import { LineBadge } from './line-badge';

type Row = { key: string; routeId: string; headsign: string; times: Date[] };

/** One row per line + direction, with its next departures side by side. */
export function DepartureList({ departures, now }: { departures: Departure[]; now: Date }) {
  const theme = useTheme();

  const rows = new Map<string, Row>();
  for (const d of departures) {
    const key = `${d.routeId}|${d.headsign}`;
    const row = rows.get(key) ?? { key, routeId: d.routeId, headsign: d.headsign, times: [] };
    row.times.push(d.at);
    rows.set(key, row);
  }

  if (rows.size === 0) {
    return (
      <Text style={[styles.empty, { color: theme.textSecondary }]}>
        Cap bus previst les properes 3 hores.
      </Text>
    );
  }

  return (
    <View>
      {[...rows.values()].map((row) => {
        const route = getRoute(row.routeId);
        if (!route) return null;
        const waits = row.times.map((t) => formatWait(t, now));
        return (
          <View
            key={row.key}
            style={[styles.row, { borderBottomColor: theme.border }]}
            accessible
            accessibilityLabel={`Línia ${route.shortName} cap a ${row.headsign}: ${waits.join(' i ')}`}>
            <LineBadge route={route} />
            <Text style={[styles.headsign, { color: theme.text }]} numberOfLines={1}>
              {row.headsign}
            </Text>
            <Text style={[styles.first, { color: theme.text }]}>{waits[0]}</Text>
            {waits[1] ? <Text style={[styles.next, { color: theme.textSecondary }]}>{waits[1]}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headsign: { flex: 1, fontSize: Type.body },
  first: { fontSize: Type.wait, fontWeight: '700', fontVariant: ['tabular-nums'] },
  next: { fontSize: Type.small, minWidth: 48, textAlign: 'right', fontVariant: ['tabular-nums'] },
  empty: { fontSize: Type.body, paddingVertical: Spacing.sm },
});
