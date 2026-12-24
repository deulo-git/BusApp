import { Tabs } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { TabHeader } from '@/components/screen';
import { Fonts, MAX_WIDTH, Type, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';

export default function TabsLayout() {
  const theme = useTheme();
  const { t } = useI18n();
  const { bottom } = useSafeAreaInsets();
  // Under the centred column on tablets.
  const side = Math.max(0, (useWindowDimensions().width - MAX_WIDTH) / 2);
  const still = useReducedMotion();
  return (
    <Tabs
      screenOptions={{
        animation: still ? 'none' : 'shift',
        header: () => <TabHeader />,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarLabelStyle: { fontFamily: Fonts.medium, fontSize: Type.small, lineHeight: 20 },
        tabBarStyle: { backgroundColor: theme.background, borderTopColor: theme.border, height: 64 + bottom, paddingTop: 6, paddingHorizontal: side },
      }}>
      <Tabs.Screen name="index" options={{ title: t.favourites, tabBarIcon: ({ color }) => <Icon name="star" color={color as string} /> }} />
      <Tabs.Screen name="trajectes" options={{ title: t.journeys, tabBarIcon: ({ color }) => <Icon name="route" color={color as string} /> }} />
      <Tabs.Screen name="aprop" options={{ title: t.nearby, tabBarIcon: ({ color }) => <Icon name="pin" color={color as string} /> }} />
    </Tabs>
  );
}
