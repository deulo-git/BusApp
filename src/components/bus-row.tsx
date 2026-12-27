import { type Href, Link, router } from 'expo-router';
import { type ReactNode, useRef, useState } from 'react';
import { Platform, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';

import { Spacing, TABLET_WIDTH, useTheme } from '@/constants/theme';
import { getRoute } from '@/data';
import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { isAffected } from '@/lib/notices';
import { feelMenu } from '@/lib/haptics';
import { formatWait, isAnotherDay, isSoon } from '@/lib/schedule';

import { ActionMenu, type RowAction } from './action-menu';
import { AffectedSign } from './affected';
import { sfSymbol } from './icon';
import { LineBadge } from './line-badge';
import { LineBadges } from './line-badges';
import { RowIn } from './row-in';
import { PressCard } from './press-card';
import { SwipeRow } from './swipe-row';
import { Txt } from './text';

type Props = {
  routeId?: string;
  /** Without a bus to show: the lines that would do. */
  lineIds?: string[];
  title: string;
  /** Where the bus goes, when the title is something else. */
  towards?: string;
  /** `strong` stands out from the rest. */
  details: (string | { strong: string } | null | undefined)[];
  at?: Date;
  now: Date;
  onPress?: () => void;
  /** The screen it opens, instead of `onPress`. Needed for `menu`. */
  href?: Href;
  /** On holding the row. */
  menu?: RowAction[];
  /** The buttons that dragging it to a side uncovers. */
  toLeft?: RowAction[];
  toRight?: RowAction[];
  /** Its place in the list, to come in after the ones above. */
  index?: number;
  /** Buttons at the end of the row. */
  children?: ReactNode;
};

/** The row used everywhere: line, where it goes, how long it takes. */
export function BusRow({ routeId, lineIds, title, towards, details, at, now, onPress, href, menu, toLeft, toRight, index = 0, children }: Props) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const big = useWindowDimensions().width >= TABLET_WIDTH;
  const { t } = useI18n();
  const route = routeId ? getRoute(routeId) : undefined;
  const wait = at ? formatWait(at, now, t.now) : '–';
  const [figure, unit] = wait.split(' ');
  const tomorrow = at !== undefined && isAnotherDay(at, now);
  const soon = at !== undefined && isSoon(at, now);
  const affected = at !== undefined && route !== undefined && isAffected(notices, at, route.shortName);
  const lines = details.filter((d) => d !== null && d !== undefined).filter((d) => d !== '');
  const spoken = lines.filter((d) => typeof d === 'string');
  const dragged = useRef(0);
  const go = () => {
    // On the web, letting go after a drag counts as a click too.
    if (Date.now() - dragged.current < 500) return;
    if (href) router.push(href);
    else onPress?.();
  };
  const spokenRow = {
    accessibilityRole: 'button',
    accessibilityLabel: [
      ...(towards && title !== t.towards(towards) ? [title] : []),
      route ? t.departuresLabel(route.shortName, towards ?? title, [tomorrow ? `${t.tomorrow} ${wait}` : wait]) : (towards ?? title),
      ...spoken,
      ...(affected ? [t.affected] : []),
    ].join('. '),
    // Screen readers cannot drag or hold: they list the same options.
    accessibilityActions: menu?.map(({ label }) => ({ name: label, label })),
    onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) => menu?.find((m) => m.label === event.nativeEvent.actionName)?.onPress(),
  } as const;
  const content = (
    <>
      {route ? <LineBadge route={route} index={index} /> : lineIds?.length ? <LineBadges routeIds={lineIds} /> : null}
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
          {affected ? <AffectedSign size={20} inRow /> : null}
          <Txt size="small" muted={!soon} color={soon ? theme.soon : undefined} style={styles.figures}>
            <Txt size={big ? (unit ? 40 : 28) : unit ? 'wait' : 'heading'} weight="semibold" color={soon ? theme.soon : undefined}>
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
    </>
  );
  const main =
    menu && href && Platform.OS === 'ios' ? (
      // The menu of the system, with a preview of the screen.
      <Link href={href} asChild>
        <Link.Trigger>
          {/* A link cannot pass on a style that depends on the press, as Pressable has. */}
          <TouchableOpacity {...spokenRow} activeOpacity={0.6} style={StyleSheet.flatten([styles.main, { backgroundColor: theme.background }])}>
            {content}
          </TouchableOpacity>
        </Link.Trigger>
        <Link.Preview />
        <Link.Menu>
          {menu.map((action) => (
            <Link.MenuAction
              key={action.label}
              icon={sfSymbol(action.icon)}
              destructive={action.destructive}
              onPress={action.onPress}>
              {action.label}
            </Link.MenuAction>
          ))}
        </Link.Menu>
      </Link>
    ) : (
      <PressCard
        {...spokenRow}
        grow
        onPress={go}
        onLongPress={
          menu
            ? () => {
                feelMenu();
                setOpen(true);
              }
            : undefined
        }
        style={styles.main}>
        {content}
      </PressCard>
    );
  const row = (
    <View style={[styles.row, { borderBottomColor: theme.border }]}>
      {main}
      {children}
    </View>
  );
  return (
    <>
      {toLeft || toRight ? (
        <SwipeRow
          index={index}
          toLeft={toLeft}
          toRight={toRight}
          onDrag={() => {
            dragged.current = Date.now();
          }}>
          {row}
        </SwipeRow>
      ) : (
        <RowIn index={index}>{row}</RowIn>
      )}
      {menu && Platform.OS !== 'ios' ? (
        <ActionMenu title={[route?.shortName, title].filter(Boolean).join(' ')} actions={menu} open={open} onClose={() => setOpen(false)} />
      ) : null}
    </>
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
