import { Tabs } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { TabHeader } from '@/components/screen';
import { useI18n } from '@/i18n';

export default function TabsLayout() {
  const { t } = useI18n();
  const still = useReducedMotion();
  return (
    // The bar is outside, in the root layout, to stay under every screen.
    <Tabs tabBar={() => null} screenOptions={{ animation: still ? 'none' : 'shift', header: () => <TabHeader /> }}>
      <Tabs.Screen name="index" options={{ title: t.favourites }} />
      <Tabs.Screen name="trajectes" options={{ title: t.journeys }} />
      <Tabs.Screen name="aprop" options={{ title: t.nearby }} />
    </Tabs>
  );
}
