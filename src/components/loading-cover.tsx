import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { type SharedValue, interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { Fonts, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { Txt } from './text';

const DOTS = 3;

/** What is under the bus while the app opens. It clears as `gone` goes from 0 to 1; touching it saves the wait. */
export function LoadingCover({ gone, textTop, onSkip }: { gone: SharedValue<number>; textTop: number; onSkip: () => void }) {
  const theme = useTheme();
  const { t } = useI18n();
  const [dots, setDots] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setDots((n) => (n + 1) % (DOTS + 1)), 300);
    return () => clearInterval(timer);
  }, []);
  const cover = useAnimatedStyle(() => ({ opacity: interpolate(gone.get(), [0, 0.7], [1, 0], 'clamp') }));
  // Before what is under it shows through.
  const word = useAnimatedStyle(() => ({ opacity: interpolate(gone.get(), [0, 0.08], [1, 0], 'clamp') }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.background }, cover]}>
      <Pressable onPress={onSkip} accessibilityRole="progressbar" accessibilityLabel={t.loading} style={StyleSheet.absoluteFill}>
        <Animated.View style={[styles.text, { top: textTop }, word]}>
          <Txt muted style={styles.mono}>
            {t.loading}
            {'.'.repeat(dots)}
            {/* Their place is kept: the word does not move. */}
            <Txt color="transparent" style={styles.mono}>
              {'.'.repeat(DOTS - dots)}
            </Txt>
          </Txt>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  text: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  mono: { fontFamily: Fonts.mono },
});
