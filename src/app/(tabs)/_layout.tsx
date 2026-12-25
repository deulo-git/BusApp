import { Tabs } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { useI18n } from '@/i18n';

export default function TabsLayout() {
  const { t } = useI18n();
  const still = useReducedMotion();
  return (
    // The bars are outside, in the root layout, to stay on every screen.
    <Tabs tabBar={() => null} screenOptions={{ animation: still ? 'none' : 'shift', headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: t.favourites }} />
      <Tabs.Screen name="cerca" options={{ title: t.search }} />
      <Tabs.Screen name="aprop" options={{ title: t.nearby }} />
    </Tabs>
  );
}
