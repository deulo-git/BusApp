import { Tabs } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { EmptyTabs } from '@/components/empty';
import { useI18n } from '@/i18n';

export default function TabsLayout() {
  const { t } = useI18n();
  const still = useReducedMotion();
  return (
    // The bars are outside, in the root layout, to stay on every screen. What goes in the
    // place of the bar here is drawn over the tabs and does not move with them.
    <Tabs tabBar={({ state }) => <EmptyTabs tab={state.routes[state.index].name} />} screenOptions={{ animation: still ? 'none' : 'shift', headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: t.favourites }} />
      <Tabs.Screen name="trajectes" options={{ title: t.journeys }} />
      <Tabs.Screen name="aprop" options={{ title: t.nearby }} />
    </Tabs>
  );
}
