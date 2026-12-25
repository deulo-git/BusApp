import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_WIDTH, Spacing, useTheme } from '@/constants/theme';

/** Scrolling content with the app margins, centred on tablets. */
export function Page({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      // It only moves when there is more to see.
      alwaysBounceVertical={false}
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.page, { paddingBottom: bottom + Spacing.md }]}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, gap: Spacing.md, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
