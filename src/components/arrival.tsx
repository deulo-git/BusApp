import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/constants/theme';

/** The favourite just added, by its key in the list. */
let added: string | null = null;
/** Call it before saving, and then go to the list: it makes its entrance there. */
export const announceArrival = (key: string) => {
  added = key;
};

/** Time for the list to come into sight. */
const WAIT = 380;

/** A row of the favourites. One just added pops into its place, lit for a moment, for the user to see where it went. */
export function Arrival({ id, onPlace, children }: { id: string; /** How far down the list it is. */ onPlace: (y: number) => void; children: ReactNode }) {
  const theme = useTheme();
  const [isNew] = useState(() => added === id);
  const size = useSharedValue(isNew ? 0.8 : 1);
  const opacity = useSharedValue(isNew ? 0 : 1);
  const light = useSharedValue(0);
  useEffect(() => {
    if (!isNew) return;
    added = null;
    opacity.set(withDelay(WAIT, withTiming(1, { duration: 220 })));
    size.set(withDelay(WAIT, withSpring(1, { damping: 13, stiffness: 190, mass: 0.9 })));
    light.set(withDelay(WAIT, withSequence(withTiming(1, { duration: 220 }), withDelay(700, withTiming(0, { duration: 700, easing: Easing.out(Easing.quad) })))));
  }, [isNew, opacity, size, light]);
  const pop = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ scale: size.get() }] }));
  const glow = useAnimatedStyle(() => ({ opacity: light.get() }));
  return (
    <Animated.View style={pop} onLayout={isNew ? (e) => onPlace(e.nativeEvent.layout.y) : undefined}>
      {children}
      {isNew ? (
        <Animated.View style={[styles.glow, glow]} aria-hidden>
          <View style={[styles.edge, { borderColor: theme.accent }]} />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Over the row, which has its own background, and a little wider.
  glow: { position: 'absolute', top: 2, bottom: 2, left: -10, right: -10, pointerEvents: 'none' },
  edge: { flex: 1, borderRadius: 14, borderWidth: 2 },
});
