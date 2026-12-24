import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Spacing, TABLET_WIDTH, useTheme } from '@/constants/theme';
import { getRoute } from '@/data';
import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { isAffected } from '@/lib/notices';
import { formatWait, isAnotherDay } from '@/lib/schedule';

import { Icon } from './icon';
import { LineBadge } from './line-badge';
import { Txt } from './text';

type Props = {
  routeId?: string;
  title: string;
  /** Where the bus goes, when the title is something else. */
  towards?: string;
  /** `strong` stands out from the rest. */
  details: (string | { strong: string } | null | undefined)[];
  at?: Date;
  now: Date;
  onPress: () => void;
  /** Buttons at the end of the row. */
  children?: ReactNode;
};

/** The row used everywhere: line, where it goes, how long it takes. */
export function BusRow({ routeId, title, towards, details, at, now, onPress, children }: Props) {
  const theme = useTheme();
  const big = useWindowDimensions().width >= TABLET_WIDTH;
  const { t } = useI18n();
  const route = routeId ? getRoute(routeId) : undefined;
  const wait = at ? formatWait(at, now, t.now) : '–';
  const [figure, unit] = wait.split(' ');
  const tomorrow = at !== undefined && isAnotherDay(at, now);
  const affected = at !== undefined && route !== undefined && isAffected(notices, at, route.shortName);
  const lines = details.filter((d) => d !== null && d !== undefined).filter((d) => d !== '');
  const spoken = lines.filter((d) => typeof d === 'string');
  return (
    <View style={[styles.row, { borderBottomColor: theme.border }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={[...(towards ? [title] : []), route ? t.departuresLabel(route.shortName, towards ?? title, [tomorrow ? `${t.tomorrow} ${wait}` : wait]) : towards ?? title, ...spoken, ...(affected ? [t.affected] : [])].join('. ')}
        style={({ pressed }) => [styles.main, { opacity: pressed ? 0.6 : 1 }]}>
        {route ? <LineBadge route={route} /> : null}
        <View style={styles.texts}>
          <Txt size={big ? 'heading' : 'body'} weight="medium">
            {title}
          </Txt>
          {lines.map((line) =>
            typeof line === 'string' ? (
              <Txt key={line} size={big ? 'body' : 'small'} muted>
                {line}
              </Txt>
            ) : (
              <Txt key={line.strong} size={big ? 'body' : 15} weight="medium">
                {line.strong}
              </Txt>
            ),
          )}
        </View>
        <View style={styles.wait}>
          <View style={styles.time}>
            {affected ? <Icon name="notice" size={18} color={theme.warning} /> : null}
            <Txt size="small" muted style={styles.figures}>
              <Txt size={big ? (unit ? 40 : 28) : unit ? 'wait' : 'heading'} weight="semibold">
                {figure}
              </Txt>
              {unit ? ` ${unit}` : ''}
            </Txt>
          </View>
          {tomorrow ? (
            <Txt size="small" muted>
              {t.tomorrow}
            </Txt>
          ) : null}
        </View>
      </Pressable>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  main: { flex: 1, minHeight: 80, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  texts: { flex: 1, gap: 2 },
  wait: { alignItems: 'flex-end' },
  time: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  figures: { fontVariant: ['tabular-nums'] },
});
