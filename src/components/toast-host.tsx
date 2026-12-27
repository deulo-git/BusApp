import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Motion } from '@/constants/motion';
import { Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { feelDone } from '@/lib/haptics';
import { type Toast, hideToast, holdToast, releaseToast, useToast } from '@/lib/toast';

import { BAR_HEIGHT } from './bottom-bar';
import { Icon } from './icon';
import { Txt } from './text';

/** How far, in points, or how fast, in points per second, to put it away. */
const FAR = 24;
const FAST = 500;

/** Shows the last message over any screen, above the tabs. */
export function ToastHost() {
  const toast = useToast();
  // Each message starts in its place, wherever the one before was dragged to.
  return toast ? <Message key={toast.id} toast={toast} /> : null;
}

/** It follows the finger down, and goes away when let go. */
function Message({ toast }: { toast: Toast }) {
  const theme = useTheme();
  const { t } = useI18n();
  const { bottom } = useSafeAreaInsets();
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(toast.text);
  }, [toast]);
  const away = bottom + BAR_HEIGHT + 120;
  const y = useSharedValue(0);
  const pan = usePanGesture({
    activeOffsetY: 8,
    onActivate: () => {
      'worklet';
      scheduleOnRN(holdToast);
    },
    onUpdate: ({ translationY }) => {
      'worklet';
      y.set(Math.max(0, translationY));
    },
    onDeactivate: ({ translationY, velocityY, canceled }) => {
      'worklet';
      if (!canceled && (translationY > FAR || velocityY > FAST)) {
        y.set(
          withTiming(away, { duration: 180 }, (finished) => {
            if (finished) scheduleOnRN(hideToast);
          }),
        );
      } else {
        y.set(withTiming(0, { duration: 180 }));
        scheduleOnRN(releaseToast);
      }
    },
  });
  const dragged = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  const { text, icon, undo } = toast;
  return (
    <Animated.View entering={Motion.toastIn} exiting={Motion.toastOut} style={[styles.place, { bottom: bottom + BAR_HEIGHT + Spacing.sm }]}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.box, { backgroundColor: theme.card, borderColor: theme.border }, dragged]}>
          <View style={[styles.icon, { backgroundColor: theme.tint }]}>
            <Icon name={icon} size={18} color={theme.accent} />
          </View>
          <Txt weight="medium" style={styles.text}>
            {text}
          </Txt>
          {undo ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.undo}
              onPress={() => {
                hideToast();
                undo();
                feelDone();
              }}
              style={({ pressed }) => [styles.undo, { backgroundColor: theme.tint, opacity: pressed ? 0.6 : 1 }]}>
              <Txt weight="semibold" color={theme.accent}>
                {t.undo}
              </Txt>
            </Pressable>
          ) : null}
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: Spacing.lg, right: Spacing.lg, maxWidth: 520, marginHorizontal: 'auto' },
  // The shadow tells it from the cards of the page behind.
  box: { minHeight: 60, borderRadius: 14, borderWidth: 1, padding: Spacing.sm, gap: Spacing.sm, flexDirection: 'row', alignItems: 'center', boxShadow: '0 4px 16px rgba(0,0,0,0.14)' },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  undo: { minHeight: 44, borderRadius: 10, justifyContent: 'center', paddingHorizontal: Spacing.md },
});
