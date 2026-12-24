import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { TabHeader } from '@/components/screen';
import { Fonts, Type, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';

export default function TabsLayout() {
  const theme = useTheme();
  const { t } = useI18n();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        header: () => <TabHeader />,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarLabelStyle: { fontFamily: Fonts.medium, fontSize: Type.small, lineHeight: 20 },
        tabBarStyle: { backgroundColor: theme.background, borderTopColor: theme.border, height: 64 + bottom, paddingTop: 6 },
      }}>
      <Tabs.Screen name="index" options={{ title: t.favourites, tabBarIcon: ({ color }) => <Icon name="star" color={color as string} /> }} />
      <Tabs.Screen name="trajectes" options={{ title: t.journeys, tabBarIcon: ({ color }) => <Icon name="route" color={color as string} /> }} />
      <Tabs.Screen name="aprop" options={{ title: t.nearby, tabBarIcon: ({ color }) => <Icon name="pin" color={color as string} /> }} />
    </Tabs>
  );
}
