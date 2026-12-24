import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Spacing, Type, useTheme } from '@/constants/theme';
import { network } from '@/data';
import { nextDepartures } from '@/lib/schedule';
import type { Stop } from '@/lib/types';

import { DepartureList } from './departure-list';

export function StopCard({ stop, now, subtitle }: { stop: Stop; now: Date; subtitle?: string }) {
  const theme = useTheme();
  const departures = nextDepartures(network, stop.id, now);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/parada/[id]', params: { id: stop.id } })}
      accessibilityRole="button"
      accessibilityHint="Obre la parada"
      style={({ pressed }) => [styles.card, { backgroundColor: theme.card, opacity: pressed ? 0.8 : 1 }]}>
      <Text style={[styles.name, { color: theme.text }]}>{stop.name}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text> : null}
      <DepartureList departures={departures} now={now} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: Spacing.md, gap: Spacing.xs },
  name: { fontSize: Type.heading, fontWeight: '700' },
  subtitle: { fontSize: Type.small },
});
