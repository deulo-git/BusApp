import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Swipeable, { SwipeDirection, type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated from 'react-native-reanimated';

import { Motion } from '@/constants/motion';
import { Spacing, useTheme } from '@/constants/theme';

import type { RowAction } from './action-menu';
import { Icon } from './icon';
import { Txt } from './text';

const PANEL = 108;
/** Between the button and the row. */
const GAP = 16;

/** Only one row stays open at a time. */
let openRow: SwipeableMethods | null = null;

/**
 * A row that shows a button when dragged to a side, and stays open until the button or the
 * row is touched. Dragging alone never does anything. The same must be reachable without it.
 */
export function SwipeRow({ index, toLeft, toRight, onDrag, children }: { index: number; toLeft?: RowAction; toRight?: RowAction; onDrag: () => void; children: ReactNode }) {
  const theme = useTheme();
  const ref = useRef<SwipeableMethods>(null);
  const [open, setOpen] = useState<'flex-start' | 'flex-end' | null>(null);
  useEffect(() => {
    const row = ref.current;
    return () => {
      if (openRow === row) openRow = null;
    };
  }, []);

  const panel = ({ label, icon, destructive, onPress }: RowAction, side: 'flex-start' | 'flex-end') => {
    const color = destructive ? theme.onDanger : theme.onAccent;
    const shown = open === side;
    return (
      <View style={[styles.side, { alignSelf: side }, side === 'flex-start' ? { paddingRight: GAP } : { paddingLeft: GAP }]}>
        <Pressable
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
      </View>
    );
  };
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
        renderLeftActions={toRight ? () => panel(toRight, 'flex-start') : undefined}
        renderRightActions={toLeft ? () => panel(toLeft, 'flex-end') : undefined}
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
  side: { width: PANEL + GAP, height: '100%', paddingVertical: Spacing.xs },
  panel: { flex: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: Spacing.xs },
  pressed: { opacity: 0.8 },
});
