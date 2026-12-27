import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { Fonts, Spacing, useTheme } from '@/constants/theme';

import { Txt } from './text';

/** Points per second: slow enough to read it as it goes by. */
const SPEED = 48;

/** A line of text that crosses the screen, goes out and comes back in where it came from, as on the sign of a bus. */
export function Ticker({ children }: { children: string }) {
  const theme = useTheme();
  const still = useReducedMotion();
  const [room, setRoom] = useState(0);
  const [length, setLength] = useState(0);
  const x = useSharedValue(0);
  const moving = !still && room > 0 && length > 0;
  useEffect(() => {
    if (!moving) return;
    x.set(room);
    x.set(withRepeat(withTiming(-length, { duration: ((room + length) / SPEED) * 1000, easing: Easing.linear }), -1));
  }, [moving, room, length, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
    <View
      style={[styles.strip, { borderTopColor: theme.border, backgroundColor: theme.background }]}
      onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="text"
      accessibilityLabel={children}>
      {still ? (
        <Txt size="small" muted style={[styles.text, styles.still]}>
          {children}
        </Txt>
      ) : (
        // Wider than any screen: the text must not wrap nor be cut.
        <Animated.View style={[styles.track, style, { opacity: moving ? 1 : 0 }]}>
          <View onLayout={(e) => setLength(Math.ceil(e.nativeEvent.layout.width))}>
            <Txt size="small" muted numberOfLines={1} style={styles.text}>
              {children}
            </Txt>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { minHeight: 34, justifyContent: 'center', overflow: 'hidden', borderTopWidth: StyleSheet.hairlineWidth },
  track: { width: 3000, flexDirection: 'row' },
  text: { fontFamily: Fonts.mono },
  still: { textAlign: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.xs },
});
