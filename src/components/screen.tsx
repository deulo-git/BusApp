import type { ReactNode, Ref } from 'react';
import { type ScrollViewProps, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_WIDTH, Spacing, useTheme } from '@/constants/theme';

/** Scrolling content with the app margins, centred on tablets. */
export function Page({ children, onScroll, scroller }: { children: ReactNode; scroller?: Ref<Animated.ScrollView>; onScroll?: ScrollViewProps['onScroll'] }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <Animated.ScrollView
      ref={scroller}
      onScroll={onScroll}
      // It only moves when there is more to see.
      alwaysBounceVertical={false}
      // With the keyboard open, the first touch on a button already counts.
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.page, { paddingBottom: bottom + Spacing.md }]}>
      {children}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, gap: Spacing.md, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
