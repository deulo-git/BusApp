import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Motion } from '@/constants/motion';
import { Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { feelDone } from '@/lib/haptics';
import { hideToast, useToast } from '@/lib/toast';

import { BAR_HEIGHT } from './bottom-bar';
import { Txt } from './text';

/** Shows the last message over any screen, above the tabs. */
export function ToastHost() {
  const theme = useTheme();
  const { t } = useI18n();
  const { bottom } = useSafeAreaInsets();
  const toast = useToast();
  useEffect(() => {
    if (toast) AccessibilityInfo.announceForAccessibility(toast.text);
  }, [toast]);
  if (!toast) return null;
  const { text, undo } = toast;
  return (
    <Animated.View entering={Motion.toastIn} exiting={Motion.shadeOut} style={[styles.box, { bottom: bottom + BAR_HEIGHT + Spacing.sm, backgroundColor: theme.text }]}>
      <Txt color={theme.background} style={styles.text}>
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
          style={({ pressed }) => [styles.undo, { opacity: pressed ? 0.6 : 1 }]}>
          <Txt weight="semibold" color={theme.background} style={styles.underline}>
            {t.undo}
          </Txt>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', left: Spacing.md, right: Spacing.md, maxWidth: 520, marginHorizontal: 'auto', minHeight: 56, borderRadius: 12, paddingLeft: Spacing.md, flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, paddingVertical: Spacing.sm },
  undo: { minHeight: 56, justifyContent: 'center', paddingHorizontal: Spacing.md },
  underline: { textDecorationLine: 'underline' },
});
