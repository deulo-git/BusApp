import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/constants/theme';
import { hasJustOpened } from '@/lib/opening';

/** The favourite just added, by its key in the list. */
let added: string | null = null;
/** Call it before saving, and then go to the list: it makes its entrance there. */
export const announceArrival = (key: string) => {
  added = key;
};

/** Time for the list to come into sight. */
const WAIT = 380;
/** When the app opens, all of them pop in, from the top down, once the bus has gone by. */
const FIRST = 380;
const EACH = 90;
const pop = { damping: 13, stiffness: 190, mass: 0.9 };

/** A row of the favourites. One just added pops into its place, lit for a moment, for the user to see where it went. */
export function Arrival({ id, index, onPlace, children }: { id: string; index: number; /** How far down the list it is. */ onPlace: (y: number) => void; children: ReactNode }) {
  const theme = useTheme();
  const [isNew] = useState(() => added === id);
  const [isFirst] = useState(() => !isNew && hasJustOpened());
  /** Its turn, as it was then: the list changes its order later. */
  const [turn] = useState(Math.min(index, 8));
  const size = useSharedValue(isNew || isFirst ? 0.8 : 1);
  const opacity = useSharedValue(isNew || isFirst ? 0 : 1);
  const light = useSharedValue(0);
  useEffect(() => {
    if (!isNew && !isFirst) return;
    const wait = isNew ? WAIT : FIRST + turn * EACH;
    opacity.set(withDelay(wait, withTiming(1, { duration: 220 })));
    size.set(withDelay(wait, withSpring(1, pop)));
    if (!isNew) return;
    added = null;
    light.set(withDelay(WAIT, withSequence(withTiming(1, { duration: 220 }), withDelay(700, withTiming(0, { duration: 700, easing: Easing.out(Easing.quad) })))));
  }, [isNew, isFirst, turn, opacity, size, light]);
  const entrance = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ scale: size.get() }] }));
  const glow = useAnimatedStyle(() => ({ opacity: light.get() }));
  return (
    <Animated.View style={entrance} onLayout={isNew ? (e) => onPlace(e.nativeEvent.layout.y) : undefined}>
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
