import { IBMPlexSans_400Regular } from '@expo-google-fonts/ibm-plex-sans/400Regular';
import { IBMPlexSans_500Medium } from '@expo-google-fonts/ibm-plex-sans/500Medium';
import { IBMPlexSans_600SemiBold } from '@expo-google-fonts/ibm-plex-sans/600SemiBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { AlarmHost } from '@/components/alarm-host';
import { NoticePopup } from '@/components/notice-popup';
import { RideBanner } from '@/components/ride-banner';
import { Fonts, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';

export default function RootLayout() {
  const scheme = useColorScheme();
  const theme = useTheme();
  const { t } = useI18n();
  const [loaded, error] = useFonts({ IBMPlexSans_400Regular, IBMPlexSans_500Medium, IBMPlexSans_600SemiBold });
  if (!loaded && !error) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = { ...base.colors, primary: theme.accent, background: theme.background, card: theme.background, text: theme.text, border: theme.border };
  return (
    <ThemeProvider value={{ ...base, colors }}>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerBackTitle: t.back,
          headerShadowVisible: false,
          // Without these, iOS 26 draws the header see-through and over the content.
          headerTransparent: false,
          headerStyle: { backgroundColor: theme.background },
          headerTitleStyle: { fontFamily: Fonts.semibold },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Bus Girona' }} />
        <Stack.Screen name="cerca" options={{ title: t.search }} />
        <Stack.Screen name="parada/[id]" options={{ title: t.stop }} />
        <Stack.Screen name="linia/[id]" options={{ title: t.line }} />
        <Stack.Screen name="trajecte/nou" options={{ title: t.newJourney }} />
        <Stack.Screen name="trajecte/detall" options={{ title: t.journeys }} />
        <Stack.Screen name="configuracio" options={{ title: t.settings }} />
        <Stack.Screen name="incidencies" options={{ title: t.notices }} />
        {/* Not a modal: on iOS the alarm could not open over one. */}
        <Stack.Screen name="comptador" options={{ headerShown: false, animation: 'fade' }} />
      </Stack>
      <RideBanner />
      <NoticePopup />
      <AlarmHost />
    </ThemeProvider>
  );
}
