import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { getRoute } from '@/data';
import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { effectsOn } from '@/lib/notices';
import { formatWait, isAnotherDay, toGtfsDate } from '@/lib/schedule';

import { Icon } from './icon';
import { LineBadge } from './line-badge';
import { Txt } from './text';

type Props = {
  routeId?: string;
  title: string;
  details: (string | null | undefined)[];
  at?: Date;
  now: Date;
  onPress: () => void;
  /** Buttons at the end of the row. */
  children?: ReactNode;
};

/** The row used everywhere: line, where it goes, how long it takes. */
export function BusRow({ routeId, title, details, at, now, onPress, children }: Props) {
  const theme = useTheme();
  const { t } = useI18n();
  const route = routeId ? getRoute(routeId) : undefined;
  const wait = at ? formatWait(at, now, t.now) : '–';
  const [figure, unit] = wait.split(' ');
  const tomorrow = at !== undefined && isAnotherDay(at, now);
  const affected = at !== undefined && route !== undefined && effectsOn(notices, toGtfsDate(at), [route.shortName]).length > 0;
  const lines = details.filter(Boolean) as string[];
  return (
    <View style={[styles.row, { borderBottomColor: theme.border }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={[route ? t.departuresLabel(route.shortName, title, [tomorrow ? `${t.tomorrow} ${wait}` : wait]) : title, ...lines, ...(affected ? [t.affected] : [])].join('. ')}
        style={({ pressed }) => [styles.main, { opacity: pressed ? 0.6 : 1 }]}>
        {route ? <LineBadge route={route} /> : null}
        <View style={styles.texts}>
          <Txt weight="medium">{title}</Txt>
          {lines.map((line) => (
            <Txt key={line} size="small" muted>
              {line}
            </Txt>
          ))}
        </View>
        <View style={styles.wait}>
          <View style={styles.time}>
            {affected ? <Icon name="notice" size={18} color={theme.warning} /> : null}
            <Txt size="small" muted style={styles.figures}>
              <Txt size={unit ? 'wait' : 'heading'} weight="semibold">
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
