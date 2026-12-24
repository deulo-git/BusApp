import { type ReactNode, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Swipeable, { SwipeDirection, type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated from 'react-native-reanimated';

import { Motion } from '@/constants/motion';
import { Spacing, useTheme } from '@/constants/theme';
import { markGestureUsed } from '@/lib/gesture-hint';

import type { RowAction } from './action-menu';
import { Icon } from './icon';
import { Txt } from './text';

const PANEL = 112;

/**
 * A row that does something when dragged far enough to a side. It acts on letting go, so
 * whatever it does must offer an undo, and be reachable without the gesture too.
 */
export function SwipeRow({ toLeft, toRight, onDrag, children }: { toLeft?: RowAction; toRight?: RowAction; onDrag: () => void; children: ReactNode }) {
  const theme = useTheme();
  const ref = useRef<SwipeableMethods>(null);
  const panel = ({ label, icon, destructive }: RowAction, side: 'flex-start' | 'flex-end') => {
    const color = destructive ? theme.onDanger : theme.onAccent;
    return (
      <View style={[styles.panel, { alignItems: 'center', alignSelf: side, backgroundColor: destructive ? theme.danger : theme.accent }]} aria-hidden>
        <Icon name={icon} color={color} />
        <Txt size="small" weight="semibold" color={color} numberOfLines={1}>
          {label}
        </Txt>
      </View>
    );
  };
  return (
    <Animated.View exiting={Motion.shadeOut} layout={Motion.move}>
      <Swipeable
        ref={ref}
        overshootLeft={false}
        overshootRight={false}
        leftThreshold={PANEL * 0.75}
        rightThreshold={PANEL * 0.75}
        // Past this the list no longer scrolls: less would take over a crooked scroll.
        dragOffsetFromLeft={20}
        dragOffsetFromRight={-20}
        renderLeftActions={toRight ? () => panel(toRight, 'flex-start') : undefined}
        renderRightActions={toLeft ? () => panel(toLeft, 'flex-end') : undefined}
        onSwipeableOpenStartDrag={onDrag}
        onSwipeableWillOpen={(direction) => {
          onDrag();
          const action = direction === SwipeDirection.RIGHT ? toRight : toLeft;
          markGestureUsed();
          // A row about to go stays open. Let the gesture end first: it may take the row with it.
          if (!action?.destructive) ref.current?.close();
          setTimeout(() => action?.onPress(), 100);
        }}
        childrenContainerStyle={{ backgroundColor: theme.background }}>
        {children}
      </Swipeable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: { width: PANEL, height: '100%', justifyContent: 'center', gap: Spacing.xs },
});
