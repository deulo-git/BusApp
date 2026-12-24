import { Link } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Notice } from '@/components/notice';
import { SearchBar } from '@/components/search-bar';
import { StopCard } from '@/components/stop-card';
import { Spacing, Type, useTheme } from '@/constants/theme';
import { getStop, network } from '@/data';
import { useFavorites } from '@/lib/favorites';
import { formatDistance, nearestStops } from '@/lib/geo';
import { isDataExpired } from '@/lib/schedule';
import { useLocation } from '@/lib/use-location';
import { useNow } from '@/lib/use-now';

export default function Home() {
  const theme = useTheme();
  const now = useNow();
  const { ids } = useFavorites();
  const location = useLocation();

  const favorites = ids.map(getStop).filter((s) => s !== undefined);
  const nearby =
    location.status === 'ready'
      ? nearestStops(network.stops, location.lat, location.lon).filter((s) => !ids.includes(s.id)).slice(0, 3)
      : [];

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}>
      <SearchBar />

      {network.isSample ? (
        <Notice>Dades de mostra: les línies M1 i M2 no són reals. Importa el GTFS de TMG per veure els horaris de debò.</Notice>
      ) : null}
      {isDataExpired(network, now) ? (
        <Notice>Els horaris de l&apos;app han caducat. Cal actualitzar l&apos;app.</Notice>
      ) : null}

      {favorites.length > 0 ? (
        <View style={styles.section}>
          <Text style={[styles.heading, { color: theme.text }]}>Preferides</Text>
          {favorites.map((stop) => (
            <StopCard key={stop.id} stop={stop} now={now} />
          ))}
        </View>
      ) : (
        <Text style={[styles.hint, { color: theme.textSecondary }]}>
          Obre una parada i toca l&apos;estrella per tenir-la sempre aquí.
        </Text>
      )}

      <View style={styles.section}>
        <View style={styles.headingRow}>
          <Text style={[styles.heading, { color: theme.text }]}>A prop</Text>
          {location.status === 'ready' ? (
            <Link href="/mapa" style={[styles.link, { color: theme.accent }]}>
              Veure al mapa
            </Link>
          ) : null}
        </View>
        {location.status === 'loading' ? (
          <Text style={[styles.hint, { color: theme.textSecondary }]}>Buscant la teva ubicació…</Text>
        ) : null}
        {location.status === 'denied' || location.status === 'unavailable' ? (
          <Text style={[styles.hint, { color: theme.textSecondary }]}>
            Activa la ubicació per veure les parades properes, o fes servir la cerca.
          </Text>
        ) : null}
        {location.status === 'ready' && nearby.length === 0 ? (
          <Text style={[styles.hint, { color: theme.textSecondary }]}>No hi ha cap parada a menys de 800 m.</Text>
        ) : null}
        {nearby.map((stop) => (
          <StopCard key={stop.id} stop={stop} now={now} subtitle={formatDistance(stop.distance)} />
        ))}
      </View>

      <Text style={[styles.footer, { color: theme.textSecondary }]}>
        Hores previstes segons l&apos;horari de TMG, no en temps real.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.lg, paddingBottom: Spacing.xl },
  section: { gap: Spacing.sm },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  heading: { fontSize: Type.heading, fontWeight: '700' },
  link: { fontSize: Type.body, fontWeight: '600' },
  hint: { fontSize: Type.body, lineHeight: 24 },
  footer: { fontSize: Type.small, textAlign: 'center' },
});
