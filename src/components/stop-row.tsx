import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { getRoute, network } from '@/data';
import { useI18n } from '@/i18n';
import { linesFromStop } from '@/lib/lines';
import { formatWait, isSoon, nextDepartures } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import type { Stop } from '@/lib/types';

import { LineBadge } from './line-badge';
import { PressCard } from './press-card';
import { RowIn } from './row-in';
import { Txt } from './text';

/** A stop with its lines and where they go, which tells apart stops that share a name. With `near`, also how far it is and its next bus. */
export function StopRow({ index, stop, near, save }: { index: number; stop: Stop; /** To choose a bus to save there. */ save?: boolean; near?: { distance: string; now: Date } }) {
  const theme = useTheme();
  const { t } = useI18n();
  const { nameOf, officialUnder } = useStopNames();
  const lines = linesFromStop(network, stop.id);
  const headsigns = [...new Set(lines.flatMap((l) => l.headsigns))].join(', ');
  const text = headsigns ? t.busesTo(headsigns) : undefined;
  const next = near && nextDepartures(network, stop.id, near.now, { perDirection: 1 })[0];
  const wait = near && next ? formatWait(next.at, near.now, t.now) : '';
  const nearby = near && [near.distance, next && t.nextBus(getRoute(next.routeId)?.shortName ?? '', wait)].filter(Boolean).join('. ');
  return (
    <RowIn index={index}>
      <PressCard
        onPress={() => router.push({ pathname: '/parada/[id]', params: save ? { id: stop.id, save: '1' } : { id: stop.id } })}
        accessibilityRole="button"
        accessibilityLabel={[t.stopNamed(nameOf(stop.name)), nearby, text, lines.map((l) => l.route.shortName).join(', ')].filter(Boolean).join('. ')}
        style={[styles.row, { borderBottomColor: theme.border }]}>
        <View style={styles.texts}>
          <Txt weight="medium">{officialUnder(stop.name) ? nameOf(stop.name) : t.stopNamed(stop.name)}</Txt>
          {officialUnder(stop.name) ? (
            <Txt size="small" muted>
              {t.stopNamed(stop.name)}
            </Txt>
          ) : null}
          {nearby ? (
            <Txt size={15} weight="medium">
              {/* The wait comes last in every language. */}
            {nearby.slice(0, nearby.length - wait.length)}
            {near && next ? (
              <Txt size={15} weight={isSoon(next.at, near.now) ? 'semibold' : 'medium'} color={isSoon(next.at, near.now) ? theme.soon : undefined}>
                {wait}
              </Txt>
            ) : null}
            </Txt>
          ) : null}
          {text ? (
            <Txt size="small" muted numberOfLines={2}>
              {text}
            </Txt>
          ) : null}
        </View>
        <View style={styles.lines}>
          {lines.map(({ route }) => (
            <LineBadge key={route.id} route={route} index={index} />
          ))}
        </View>
      </PressCard>
    </RowIn>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 68, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  texts: { flex: 1, gap: 2 },
  lines: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: Spacing.xs, maxWidth: '45%' },
});
