import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerBackTitle: 'Enrere' }}>
        <Stack.Screen name="index" options={{ title: 'Bus Girona', headerLargeTitle: true }} />
        <Stack.Screen name="cerca" options={{ title: 'Cercar', presentation: 'modal' }} />
        <Stack.Screen name="parada/[id]" options={{ title: 'Parada' }} />
        <Stack.Screen name="linia/[id]" options={{ title: 'Línia' }} />
        <Stack.Screen name="mapa" options={{ title: 'Parades a prop' }} />
      </Stack>
    </ThemeProvider>
  );
}
