import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, type SharedValue, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { useStartup } from '@/lib/startup';

import { Txt } from './text';

const WIDTH = 220;
/** What the bar takes to reach a new point. */
export const FILL_MS = 350;

/** What is under the bus while the app gets ready, and how much is done. It clears as `gone` goes from 0 to 1; touching it saves the wait. */
export function LoadingCover({ gone, textTop, onSkip }: { gone: SharedValue<number>; textTop: number; onSkip: () => void }) {
  const theme = useTheme();
  const { t } = useI18n();
  const { done, step } = useStartup();
  const percent = Math.round(done * 100);
  const filled = useSharedValue(0);
  useEffect(() => {
    filled.set(withTiming(done, { duration: FILL_MS, easing: Easing.out(Easing.cubic) }));
  }, [done, filled]);
  const cover = useAnimatedStyle(() => ({ opacity: interpolate(gone.get(), [0, 0.7], [1, 0], 'clamp') }));
  // Before what is under it shows through.
  const status = useAnimatedStyle(() => ({ opacity: interpolate(gone.get(), [0, 0.08], [1, 0], 'clamp') }));
  // Moved and not stretched, to keep its round end.
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: (filled.get() - 1) * WIDTH }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.background }, cover]}>
      <Pressable
        onPress={onSkip}
        accessibilityRole="progressbar"
        accessibilityLabel={t.loading}
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        style={StyleSheet.absoluteFill}>
        <Animated.View style={[styles.status, { top: textTop }, status]}>
          <View style={[styles.track, { backgroundColor: theme.border }]}>
            <Animated.View style={[styles.bar, { backgroundColor: theme.accent }, bar]} />
          </View>
          <View style={styles.words}>
            <Txt size="small" muted numberOfLines={1} style={styles.step}>
              {step ? t.startup[step] : t.startup.ready}
            </Txt>
            <Txt size="small" weight="medium" style={styles.percent}>
              {`${percent} %`}
            </Txt>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  status: { position: 'absolute', width: WIDTH, alignSelf: 'center', gap: Spacing.md },
  track: { height: 3, borderRadius: 1.5, overflow: 'hidden' },
  bar: { width: WIDTH, height: 3, borderRadius: 1.5 },
  words: { flexDirection: 'row', gap: Spacing.sm },
  step: { flex: 1 },
  percent: { fontVariant: ['tabular-nums'] },
});
