import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { LineBadge } from '@/components/line-badge';
import { Spacing, Type, useTheme } from '@/constants/theme';
import { getRoute, getStop, network } from '@/data';
import { directionsForDay } from '@/lib/lines';
import { formatClock } from '@/lib/schedule';
import { useNow } from '@/lib/use-now';

export default function LineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const now = useNow();
  const route = getRoute(id);
  const directions = directionsForDay(network, id, now);
  const [selected, setSelected] = useState<string | null>(null);

  if (!route || directions.length === 0) {
    return <Text style={[styles.missing, { color: theme.text }]}>No s&apos;ha trobat aquesta línia.</Text>;
  }

  const direction = directions.find((d) => d.headsign === selected) ?? directions[0];
  const pattern = direction.main;
  const stops = pattern.stopIds.map(getStop).filter((s) => s !== undefined);
  const line = pattern.shape.length > 1
    ? pattern.shape.map(([latitude, longitude]) => ({ latitude, longitude }))
    : stops.map((s) => ({ latitude: s.lat, longitude: s.lon }));
  const nowSeconds = now.getHours() * 3600 + now.getMinutes() * 60;

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: `Línia ${route.shortName}` }} />

      <View style={styles.header}>
        <LineBadge route={route} large />
        <Text style={[styles.longName, { color: theme.text }]}>{route.longName}</Text>
      </View>

      {directions.length > 1 ? (
        <View style={styles.directions} accessibilityRole="tablist">
          {directions.map((d) => (
            <Pressable
              key={d.headsign}
              onPress={() => setSelected(d.headsign)}
              accessibilityRole="tab"
              accessibilityLabel={`Cap a ${d.headsign}`}
              accessibilityState={{ selected: d === direction }}
              style={[
                styles.direction,
                { backgroundColor: d === direction ? theme.text : theme.card },
              ]}>
              <Text style={[styles.directionText, { color: d === direction ? theme.background : theme.text }]} numberOfLines={1}>
                Cap a {d.headsign}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <MapView
        key={pattern.id} // initialRegion only applies on mount
        style={styles.map}
        initialRegion={{
          latitude: (Math.min(...line.map((c) => c.latitude)) + Math.max(...line.map((c) => c.latitude))) / 2,
          longitude: (Math.min(...line.map((c) => c.longitude)) + Math.max(...line.map((c) => c.longitude))) / 2,
          latitudeDelta: Math.max(...line.map((c) => c.latitude)) - Math.min(...line.map((c) => c.latitude)) + 0.01,
          longitudeDelta: Math.max(...line.map((c) => c.longitude)) - Math.min(...line.map((c) => c.longitude)) + 0.01,
        }}
        accessibilityLabel={`Mapa del recorregut de la línia ${route.shortName}`}>
        <Polyline coordinates={line} strokeColor={`#${route.color}`} strokeWidth={4} />
        {stops.map((s, i) => (
          <Marker key={`${s.id}-${i}`} coordinate={{ latitude: s.lat, longitude: s.lon }} title={s.name} pinColor={`#${route.color}`} />
        ))}
      </MapView>

      <View style={styles.section}>
        <Text style={[styles.heading, { color: theme.text }]}>Parades</Text>
        {direction.hasVariants ? (
          <Text style={[styles.note, { color: theme.textSecondary }]}>
            Recorregut més habitual avui. Alguns busos en fan un de diferent.
          </Text>
        ) : null}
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

      {direction.origins.length === 0 ? (
        <Text style={[styles.note, { color: theme.textSecondary }]}>Avui no hi ha servei en aquesta línia.</Text>
      ) : null}
      {direction.origins.map(({ stopId, times }) => (
        <View key={stopId} style={styles.section}>
          <Text style={[styles.heading, { color: theme.text }]}>
            Sortides d&apos;avui des de {getStop(stopId)?.name}
          </Text>
          <View style={styles.times}>
            {times.map((t, i) => (
              <Text
                key={`${t}-${i}`}
                style={[styles.time, { color: t < nowSeconds ? theme.textSecondary : theme.text, backgroundColor: theme.card }]}>
                {formatClock(t)}
              </Text>
            ))}
          </View>
        </View>
      ))}
      <Text style={[styles.note, { color: theme.textSecondary }]}>Hores previstes segons l&apos;horari.</Text>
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
