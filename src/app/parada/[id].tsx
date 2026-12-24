import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { DepartureList } from '@/components/departure-list';
import { LineBadge } from '@/components/line-badge';
import { Spacing, Type, useTheme } from '@/constants/theme';
import { getStop, network, routesAtStop } from '@/data';
import { useFavorites } from '@/lib/favorites';
import { nextDepartures } from '@/lib/schedule';
import { useNow } from '@/lib/use-now';

export default function StopScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const now = useNow();
  const { isFavorite, toggle } = useFavorites();
  const stop = getStop(id);

  if (!stop) {
    return <Text style={[styles.missing, { color: theme.text }]}>No s&apos;ha trobat aquesta parada.</Text>;
  }

  const favorite = isFavorite(stop.id);
  const departures = nextDepartures(network, stop.id, now, { perDirection: 3 });

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          title: stop.name,
          headerRight: () => (
            <Pressable
              onPress={() => toggle(stop.id)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityState={{ selected: favorite }}
              accessibilityLabel={favorite ? 'Treure de preferides' : 'Afegir a preferides'}>
              <Text style={[styles.star, { color: theme.accent }]}>{favorite ? '★' : '☆'}</Text>
            </Pressable>
          ),
        }}
      />

      <DepartureList departures={departures} now={now} />
      <Text style={[styles.note, { color: theme.textSecondary }]}>Hores previstes segons l&apos;horari.</Text>

      <View style={styles.section}>
        <Text style={[styles.heading, { color: theme.text }]}>Línies</Text>
        <View style={styles.lines}>
          {routesAtStop(stop.id).map((route) => (
            <Link key={route.id} href={{ pathname: '/linia/[id]', params: { id: route.id } }} asChild>
              <Pressable accessibilityRole="link" accessibilityLabel={`Veure la línia ${route.shortName}`}>
                <LineBadge route={route} large />
              </Pressable>
            </Link>
          ))}
        </View>
      </View>

      <MapView
        style={styles.map}
        initialRegion={{ latitude: stop.lat, longitude: stop.lon, latitudeDelta: 0.006, longitudeDelta: 0.006 }}
        accessibilityLabel={`Mapa amb la ubicació de ${stop.name}`}>
        <Marker coordinate={{ latitude: stop.lat, longitude: stop.lon }} title={stop.name} />
      </MapView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: Spacing.xl },
  star: { fontSize: 28 },
  note: { fontSize: Type.small },
  section: { gap: Spacing.sm },
  heading: { fontSize: Type.heading, fontWeight: '700' },
  lines: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  map: { height: 200, borderRadius: 16 },
  missing: { padding: Spacing.md, fontSize: Type.body },
});
