import { IBMPlexSans_400Regular } from '@expo-google-fonts/ibm-plex-sans/400Regular';
import { IBMPlexSans_500Medium } from '@expo-google-fonts/ibm-plex-sans/500Medium';
import { IBMPlexSans_600SemiBold } from '@expo-google-fonts/ibm-plex-sans/600SemiBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect } from 'react';
import { Appearance, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AlarmHost } from '@/components/alarm-host';
import { BottomBar } from '@/components/bottom-bar';
import { RideBanner } from '@/components/ride-banner';
import { ToastHost } from '@/components/toast-host';
import { TopBar, setTabsComing } from '@/components/top-bar';
import { TravellingBus } from '@/components/travelling-bus';
import { Motion } from '@/constants/motion';
import { useTheme, useThemeName } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { useConnectionWatch } from '@/lib/connection';
import { useNoticeRefresh } from '@/lib/live-notices';
import { useSettings, useSettingsLoaded } from '@/lib/settings';

/** On the web the stack changes screens at once: fade the new one in. */
function WebScene({ children }: { children: ReactNode }) {
  return (
    <Animated.View entering={Motion.contentIn} style={styles.scene}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ scene: { flex: 1 } });

export default function RootLayout() {
  const dark = useThemeName() === 'dark';
  const followDevice = useSettings().settings.theme === 'auto';
  const theme = useTheme();
  const { language, t } = useI18n();
  const still = useReducedMotion();
  const [loaded, error] = useFonts({ IBMPlexSans_400Regular, IBMPlexSans_500Medium, IBMPlexSans_600SemiBold });
  const settingsLoaded = useSettingsLoaded();
  const insets = useSafeAreaInsets();
  useConnectionWatch();
  useNoticeRefresh();
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = language;
  }, [language]);
  // What the system draws (keyboard, menus, maps, scroll bars) goes with the theme too.
  useEffect(() => {
    if (!settingsLoaded) return;
    const scheme = dark ? 'dark' : 'light';
    if (Platform.OS === 'web') document.documentElement.style.colorScheme = followDevice ? 'light dark' : scheme;
    else Appearance.setColorScheme(followDevice ? 'unspecified' : scheme);
  }, [settingsLoaded, followDevice, dark]);
  if ((!loaded && !error) || !settingsLoaded) return null;

  const base = dark ? DarkTheme : DefaultTheme;
  const colors = { ...base.colors, primary: theme.accent, background: theme.background, card: theme.background, text: theme.text, border: theme.border };
  return (
    <GestureHandlerRootView style={styles.scene}>
      <ThemeProvider value={{ ...base, colors }}>
        <AlarmHost>
          <StatusBar style={dark ? 'light' : 'dark'} />
          <TopBar />
          <View style={styles.scene}>
            {/* The bars already leave room for the ones of the system. */}
            <SafeAreaInsetsContext.Provider value={{ ...insets, top: 0, bottom: 0 }}>
              <Stack
                screenLayout={Platform.OS === 'web' ? WebScene : undefined}
                screenOptions={{
                  // iOS slides on its own; Android would use a different one in each version.
                  animation: still ? 'fade' : Platform.OS === 'android' ? 'slide_from_right' : 'default',
                  headerShown: false,
                  contentStyle: { backgroundColor: theme.background },
                }}>
                <Stack.Screen name="(tabs)" options={{ title: 'Bus Girona' }} listeners={{ transitionStart: ({ data }) => setTabsComing(!data.closing) }} />
                <Stack.Screen name="parada/[id]" options={{ title: t.stop }} />
                <Stack.Screen name="linia/[id]" options={{ title: t.line }} />
                <Stack.Screen name="trajecte/nou" options={{ title: t.journey }} />
                <Stack.Screen name="trajecte/detall" options={{ title: t.journey }} />
                <Stack.Screen name="configuracio/index" options={{ title: t.settings }} />
                <Stack.Screen name="configuracio/[opcio]" options={{ title: t.settings }} />
                <Stack.Screen name="incidencies" options={{ title: t.notices }} />
                <Stack.Screen name="+not-found" options={{ title: t.whoops }} />
                {/* Not a modal: on iOS the alarm could not open over one. */}
                <Stack.Screen name="comptador" options={{ animation: 'fade' }} />
              </Stack>
            </SafeAreaInsetsContext.Provider>
          </View>
          <BottomBar />
          {/* Over the bars too, for the loading screen. */}
          <TravellingBus />
          <ToastHost />
          <RideBanner />
        </AlarmHost>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
