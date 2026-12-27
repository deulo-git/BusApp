import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const DURATION = 320;
const timing = { duration: DURATION, easing: Easing.bezier(0.2, 0, 0, 1) };

/** Opens to the height of what is inside, pushing down what comes after, and closes the same way. */
export function Unfold({ open, children }: { open: boolean; children: ReactNode }) {
  /** What is inside stays until it has finished closing. */
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);
  // Already open the first time: it does not move.
  const progress = useSharedValue(open ? 1 : 0);
  const height = useSharedValue<number | undefined>(undefined);
  useEffect(() => {
    progress.set(withTiming(open ? 1 : 0, timing));
    if (open) return;
    const timer = setTimeout(() => setPresent(false), DURATION);
    return () => clearTimeout(timer);
  }, [open, progress]);
  const frame = useAnimatedStyle(() => {
    const full = height.get();
    return { height: full === undefined ? (progress.get() === 1 ? undefined : 0) : full * progress.get() };
  });
  // It appears once there is room for it, not squeezed in the gap.
  const inside = useAnimatedStyle(() => ({ opacity: Math.max(0, (progress.get() - 0.35) / 0.65) }));
  return (
    <Animated.View style={[styles.frame, frame]}>
      {present ? (
        <Animated.View style={[styles.inside, inside]}>
          <View onLayout={(e) => height.set(e.nativeEvent.layout.height)}>{children}</View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  // From the bottom edge: it comes out from behind what is above.
  inside: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
