import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { LineBadge } from '@/components/line-badge';
import { Spacing, Type, useTheme } from '@/constants/theme';
import { getRoute, getStop, network, patternsForRoute } from '@/data';
import { formatClock, timetableForDay } from '@/lib/schedule';
import { useNow } from '@/lib/use-now';

export default function LineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const now = useNow();
  const route = getRoute(id);
  // Busiest direction first.
  const patterns = patternsForRoute(id).sort((a, b) => b.trips.length - a.trips.length);
  const [index, setIndex] = useState(0);

  if (!route || patterns.length === 0) {
    return <Text style={[styles.missing, { color: theme.text }]}>No s&apos;ha trobat aquesta línia.</Text>;
  }

  const pattern = patterns[Math.min(index, patterns.length - 1)];
  const stops = pattern.stopIds.map(getStop).filter((s) => s !== undefined);
  const line = pattern.shape.length > 1
    ? pattern.shape.map(([latitude, longitude]) => ({ latitude, longitude }))
    : stops.map((s) => ({ latitude: s.lat, longitude: s.lon }));
  const times = timetableForDay(network, pattern.id, now);
  const nowSeconds = now.getHours() * 3600 + now.getMinutes() * 60;

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: `Línia ${route.shortName}` }} />

      <View style={styles.header}>
        <LineBadge route={route} large />
        <Text style={[styles.longName, { color: theme.text }]}>{route.longName}</Text>
      </View>

      {patterns.length > 1 ? (
        <View style={styles.directions} accessibilityRole="tablist">
          {patterns.map((p, i) => (
            <Pressable
              key={p.id}
              onPress={() => setIndex(i)}
              accessibilityRole="tab"
              accessibilityState={{ selected: i === index }}
              style={[
                styles.direction,
                { backgroundColor: i === index ? theme.text : theme.card },
              ]}>
              <Text style={[styles.directionText, { color: i === index ? theme.background : theme.text }]} numberOfLines={1}>
                Cap a {p.headsign}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <MapView
        style={styles.map}
        initialRegion={{
          latitude: (Math.min(...line.map((c) => c.latitude)) + Math.max(...line.map((c) => c.latitude))) / 2,
          longitude: (Math.min(...line.map((c) => c.longitude)) + Math.max(...line.map((c) => c.longitude))) / 2,
          latitudeDelta: Math.max(...line.map((c) => c.latitude)) - Math.min(...line.map((c) => c.latitude)) + 0.01,
          longitudeDelta: Math.max(...line.map((c) => c.longitude)) - Math.min(...line.map((c) => c.longitude)) + 0.01,
        }}
        accessibilityLabel={`Mapa del recorregut de la línia ${route.shortName}`}>
        <Polyline coordinates={line} strokeColor={`#${route.color}`} strokeWidth={4} />
        {stops.map((s) => (
          <Marker key={s.id} coordinate={{ latitude: s.lat, longitude: s.lon }} title={s.name} pinColor={`#${route.color}`} />
        ))}
      </MapView>

      <View style={styles.section}>
        <Text style={[styles.heading, { color: theme.text }]}>Parades</Text>
        {stops.map((s, i) => (
          <Pressable
            key={`${s.id}-${i}`}
            onPress={() => router.push({ pathname: '/parada/[id]', params: { id: s.id } })}
            accessibilityRole="button"
            style={({ pressed }) => [styles.stopRow, { borderBottomColor: theme.border, opacity: pressed ? 0.6 : 1 }]}>
            <View style={[styles.dot, { backgroundColor: `#${route.color}` }]} />
            <Text style={[styles.stopName, { color: theme.text }]}>{s.name}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={[styles.heading, { color: theme.text }]}>Sortides d&apos;avui des de {stops[0]?.name}</Text>
        {times.length === 0 ? (
          <Text style={[styles.note, { color: theme.textSecondary }]}>Avui no hi ha servei en aquest sentit.</Text>
        ) : (
          <View style={styles.times}>
            {times.map((t, i) => (
              <Text
                key={`${t}-${i}`}
                style={[styles.time, { color: t < nowSeconds ? theme.textSecondary : theme.text, backgroundColor: theme.card }]}>
                {formatClock(t)}
              </Text>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: Spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  longName: { fontSize: Type.heading, fontWeight: '600', flex: 1 },
  directions: { gap: Spacing.sm },
  direction: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: Spacing.md },
  directionText: { fontSize: Type.body, fontWeight: '600' },
  map: { height: 240, borderRadius: 16 },
  section: { gap: Spacing.sm },
  heading: { fontSize: Type.heading, fontWeight: '700' },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
  stopName: { fontSize: Type.body, flex: 1 },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  time: {
    fontSize: Type.body,
    fontVariant: ['tabular-nums'],
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    overflow: 'hidden',
  },
  note: { fontSize: Type.body },
  missing: { padding: Spacing.md, fontSize: Type.body },
});
