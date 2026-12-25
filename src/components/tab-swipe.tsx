import { type Href, router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { TABS } from './bottom-bar';

/** How far, in points, or how fast, in points per second, to change tabs. */
const FAR = 70;
const FAST = 600;

/**
 * Changes to the tab beside when dragged to a side. Rows that open with the same gesture
 * keep it: they take it sooner. A shortcut: the bar does the same.
 */
export function TabSwipe({ tab, children }: { tab: (typeof TABS)[number]['href']; children: ReactNode }) {
  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-32, 32],
    // Going up or down is for the list.
    failOffsetY: [-16, 16],
    onDeactivate: ({ translationX, velocityX, canceled }) => {
      if (canceled || (Math.abs(translationX) < FAR && Math.abs(velocityX) < FAST)) return;
      const next = TABS[TABS.findIndex(({ href }) => href === tab) + (translationX < 0 ? 1 : -1)];
      if (next) router.navigate(next.href as Href);
    },
  });
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <View style={styles.fill}>{children}</View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
