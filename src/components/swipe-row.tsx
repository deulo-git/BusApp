import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Swipeable, { SwipeDirection, type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { Motion } from '@/constants/motion';
import { Spacing, useTheme } from '@/constants/theme';

import type { RowAction } from './action-menu';
import { Icon } from './icon';
import { Txt } from './text';

/** Width of a button: narrower when there are more. */
const PANEL = 108;
const NARROW_PANEL = 88;
/** Between the buttons and the row. */
const GAP = 16;

type Side = 'flex-start' | 'flex-end';

const widthOf = (count: number) => count * (count > 1 ? NARROW_PANEL : PANEL) + (count - 1) * Spacing.sm + GAP;

/** The buttons, moving along with the row to keep the same gap all the way. */
function Panels({ side, width, translation, children }: { side: Side; width: number; translation: SharedValue<number>; children: ReactNode }) {
  const left = side === 'flex-start';
  const follow = useAnimatedStyle(() => ({ transform: [{ translateX: translation.value + (left ? -width : width) }] }));
  return <Animated.View style={[styles.side, { width, alignSelf: side }, left ? { paddingRight: GAP } : { paddingLeft: GAP }, follow]}>{children}</Animated.View>;
}

/** Only one row stays open at a time. */
let openRow: SwipeableMethods | null = null;

/**
 * A row that shows buttons when dragged to a side, and stays open until a button or the
 * row is touched. Dragging alone never does anything. The same must be reachable without it.
 */
export function SwipeRow({ index, toLeft, toRight, onDrag, children }: { index: number; toLeft?: RowAction[]; toRight?: RowAction[]; onDrag: () => void; children: ReactNode }) {
  const theme = useTheme();
  const ref = useRef<SwipeableMethods>(null);
  const [open, setOpen] = useState<Side | null>(null);
  useEffect(() => {
    const row = ref.current;
    return () => {
      if (openRow === row) openRow = null;
    };
  }, []);

  const button = ({ label, icon, destructive, onPress }: RowAction, side: Side) => {
    const color = destructive ? theme.onDanger : theme.onAccent;
    const shown = open === side;
    return (
      <Pressable
        key={label}
        onPress={() => {
          ref.current?.close();
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={label}
        // Under the row until it is dragged: not for the keyboard nor for screen readers.
        focusable={shown}
        aria-hidden={!shown}
        importantForAccessibility={shown ? 'yes' : 'no-hide-descendants'}
        style={({ pressed }) => [styles.panel, { backgroundColor: destructive ? theme.danger : theme.accent }, pressed ? styles.pressed : null]}>
        <Icon name={icon} color={color} />
        <Txt size="small" weight="semibold" color={color} numberOfLines={1}>
          {label}
        </Txt>
      </Pressable>
    );
  };
  const panels = (actions: RowAction[] | undefined, side: Side) =>
    actions
      ? (_progress: SharedValue<number>, translation: SharedValue<number>) => (
          <Panels side={side} width={widthOf(actions.length)} translation={translation}>
            {actions.map((action) => button(action, side))}
          </Panels>
        )
      : undefined;
  return (
    <Animated.View entering={Motion.rowIn(index)} exiting={Motion.shadeOut} layout={Motion.move}>
      <Swipeable
        ref={ref}
        overshootLeft={false}
        overshootRight={false}
        leftThreshold={PANEL * 0.4}
        rightThreshold={PANEL * 0.4}
        // Past this the list no longer scrolls: less would take over a crooked scroll.
        dragOffsetFromLeft={20}
        dragOffsetFromRight={-20}
        renderLeftActions={panels(toRight, 'flex-start')}
        renderRightActions={panels(toLeft, 'flex-end')}
        onSwipeableOpenStartDrag={onDrag}
        onSwipeableCloseStartDrag={onDrag}
        onSwipeableWillOpen={(direction) => {
          onDrag();
          if (openRow !== ref.current) openRow?.close();
          openRow = ref.current;
          setOpen(direction === SwipeDirection.RIGHT ? 'flex-start' : 'flex-end');
        }}
        onSwipeableWillClose={() => {
          // The touch that closes the row must not open its screen too.
          onDrag();
          if (openRow === ref.current) openRow = null;
          setOpen(null);
        }}
        childrenContainerStyle={{ backgroundColor: theme.background }}>
        {children}
      </Swipeable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  side: { height: '100%', paddingVertical: Spacing.xs, flexDirection: 'row', gap: Spacing.sm },
  panel: { flex: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: Spacing.xs },
  pressed: { opacity: 0.8 },
});
