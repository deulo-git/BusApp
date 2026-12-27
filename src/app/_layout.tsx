import { IBMPlexSans_400Regular } from '@expo-google-fonts/ibm-plex-sans/400Regular';
import { IBMPlexSans_500Medium } from '@expo-google-fonts/ibm-plex-sans/500Medium';
import { IBMPlexSans_600SemiBold } from '@expo-google-fonts/ibm-plex-sans/600SemiBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect } from 'react';
import { Platform, StyleSheet, View, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AlarmHost } from '@/components/alarm-host';
import { BottomBar } from '@/components/bottom-bar';
import { RideBanner } from '@/components/ride-banner';
import { ToastHost } from '@/components/toast-host';
import { TopBar } from '@/components/top-bar';
import { Motion } from '@/constants/motion';
import { useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { useNoticeRefresh } from '@/lib/live-notices';
import { useSettingsLoaded } from '@/lib/settings';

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
  const scheme = useColorScheme();
  const theme = useTheme();
  const { language, t } = useI18n();
  const still = useReducedMotion();
  const [loaded, error] = useFonts({ IBMPlexSans_400Regular, IBMPlexSans_500Medium, IBMPlexSans_600SemiBold });
  const settingsLoaded = useSettingsLoaded();
  const insets = useSafeAreaInsets();
  useNoticeRefresh();
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = language;
  }, [language]);
  if ((!loaded && !error) || !settingsLoaded) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = { ...base.colors, primary: theme.accent, background: theme.background, card: theme.background, text: theme.text, border: theme.border };
  return (
    <GestureHandlerRootView style={styles.scene}>
      <ThemeProvider value={{ ...base, colors }}>
        <AlarmHost>
          <StatusBar style="auto" />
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
                <Stack.Screen name="(tabs)" options={{ title: 'Bus Girona' }} />
                <Stack.Screen name="triar-parada" options={{ title: t.addStop }} />
                <Stack.Screen name="cercar-parada" options={{ title: t.searchStopOrLine }} />
                <Stack.Screen name="parada/[id]" options={{ title: t.stop }} />
                <Stack.Screen name="linia/[id]" options={{ title: t.line }} />
                <Stack.Screen name="trajecte/nou" options={{ title: t.addFavourite }} />
                <Stack.Screen name="trajecte/detall" options={{ title: t.journey }} />
                <Stack.Screen name="configuracio" options={{ title: t.settings }} />
                <Stack.Screen name="incidencies" options={{ title: t.notices }} />
                {/* Not a modal: on iOS the alarm could not open over one. */}
                <Stack.Screen name="comptador" options={{ animation: 'fade' }} />
              </Stack>
            </SafeAreaInsetsContext.Provider>
          </View>
          <BottomBar />
          <ToastHost />
          <RideBanner />
        </AlarmHost>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
