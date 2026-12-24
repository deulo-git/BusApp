import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { Spacing, Type, useTheme } from '@/constants/theme';
import { network } from '@/data';
import { nearestStops } from '@/lib/geo';
import { useLocation } from '@/lib/use-location';

export default function NearbyMap() {
  const theme = useTheme();
  const location = useLocation();

  if (location.status !== 'ready') {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={[styles.text, { color: theme.textSecondary }]}>
          {location.status === 'loading' ? 'Buscant la teva ubicació…' : 'Cal activar la ubicació per veure el mapa.'}
        </Text>
      </View>
    );
  }

  const stops = nearestStops(network.stops, location.lat, location.lon, { limit: 30, maxMeters: 1500 });

  return (
    <MapView
      style={styles.map}
      showsUserLocation
      initialRegion={{ latitude: location.lat, longitude: location.lon, latitudeDelta: 0.015, longitudeDelta: 0.015 }}>
      {stops.map((s) => (
        <Marker
          key={s.id}
          coordinate={{ latitude: s.lat, longitude: s.lon }}
          title={s.name}
          description="Toca per veure els busos"
          onCalloutPress={() => router.push({ pathname: '/parada/[id]', params: { id: s.id } })}
        />
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  text: { fontSize: Type.body, textAlign: 'center' },
});
