import { router } from 'expo-router';
import { FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';

import { BusMap } from '@/components/bus-map';
import { StopRow } from '@/components/stop-row';
import { TabSwipe } from '@/components/tab-swipe';
import { Txt } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { network } from '@/data';
import { useI18n } from '@/i18n';
import { formatDistance, nearestStops } from '@/lib/geo';
import { useNow } from '@/lib/use-now';
import { useLocation } from '@/lib/use-location';

/** Half map, half list. Side by side when the screen is wider than tall. */
export default function Nearby() {
  const theme = useTheme();
  const { language, t } = useI18n();
  const { width, height } = useWindowDimensions();
  const now = useNow();
  const location = useLocation();
  const ready = location.status === 'ready';
  const stops = ready ? nearestStops(network.stops, location.lat, location.lon, { limit: 12, maxMeters: 1500 }) : [];
  const denied = location.status === 'denied' || location.status === 'unavailable';
  const message = location.status === 'loading' ? t.locating : ready ? t.noneNearby : t.locationOff;

  return (
    <View style={[styles.split, { flexDirection: width > height ? 'row' : 'column', backgroundColor: theme.background }]}>
      <BusMap
        style={styles.half}
        stops={denied ? network.stops : stops}
        label={t.nearbyMap}
        showUser={ready}
        onOpenStop={(id) => router.push({ pathname: '/parada/[id]', params: { id } })}
      />
      {/* The map keeps its own gestures. */}
      <TabSwipe tab="/aprop">
        <FlatList
          alwaysBounceVertical={false}
          style={styles.half}
          contentContainerStyle={styles.list}
          data={stops}
          keyExtractor={(s) => s.id}
          ListEmptyComponent={
            <Txt muted style={styles.message}>
              {message}
            </Txt>
          }
          renderItem={({ item, index }) => <StopRow index={index} stop={item} near={{ distance: formatDistance(item.distance, language === 'en' ? '.' : ','), now }} />}
        />
      </TabSwipe>
    </View>
  );
}

const styles = StyleSheet.create({
  split: { flex: 1 },
  half: { flex: 1 },
  list: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  message: { paddingTop: Spacing.lg },
});
