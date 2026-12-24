import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { LineBadge } from '@/components/line-badge';
import { Spacing, Type, useTheme } from '@/constants/theme';
import { network } from '@/data';
import { linesFromStop } from '@/lib/lines';
import { search } from '@/lib/search';

type Item =
  | { kind: 'route'; id: string; route: (typeof network.routes)[number] }
  | { kind: 'stop'; id: string; stop: (typeof network.stops)[number]; lines: string };

/** "L1 Avellaneda · L5 Aiguaviva, Germans Sàbat": tells apart stops that share a name. */
function describeLines(stopId: string): string {
  return linesFromStop(network, stopId)
    .map(({ route, headsigns }) => `${route.shortName} ${headsigns.join(', ')}`)
    .join(' · ');
}

export default function Search() {
  const theme = useTheme();
  const [query, setQuery] = useState('');

  const items = useMemo<Item[]>(() => {
    const { routes, stops } = search(network, query);
    return [
      ...routes.map((route) => ({ kind: 'route' as const, id: `r-${route.id}`, route })),
      ...stops.map((stop) => ({ kind: 'stop' as const, id: `s-${stop.id}`, stop, lines: describeLines(stop.id) })),
    ];
  }, [query]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <TextInput
        autoFocus
        value={query}
        onChangeText={setQuery}
        placeholder="Nom de la parada o número de línia"
        placeholderTextColor={theme.textSecondary}
        accessibilityLabel="Cercar parada o línia"
        returnKeyType="search"
        autoCorrect={false}
        style={[styles.input, { backgroundColor: theme.card, color: theme.text }]}
      />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          query.trim() ? (
            <Text style={[styles.empty, { color: theme.textSecondary }]}>Cap resultat per «{query}».</Text>
          ) : undefined
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              item.kind === 'route'
                ? `Línia ${item.route.shortName}, ${item.route.longName}`
                : `Parada ${item.stop.name}. ${item.lines}`
            }
            onPress={() =>
              item.kind === 'route'
                ? router.replace({ pathname: '/linia/[id]', params: { id: item.route.id } })
                : router.replace({ pathname: '/parada/[id]', params: { id: item.stop.id } })
            }
            style={({ pressed }) => [styles.row, { borderBottomColor: theme.border, opacity: pressed ? 0.6 : 1 }]}>
            {item.kind === 'route' ? (
              <>
                <LineBadge route={item.route} />
                <Text style={[styles.label, { color: theme.text }]}>{item.route.longName}</Text>
              </>
            ) : (
              <View style={styles.stop}>
                <Text style={[styles.name, { color: theme.text }]}>{item.stop.name}</Text>
                {item.lines ? (
                  <Text style={[styles.lines, { color: theme.textSecondary }]} numberOfLines={2}>
                    {item.lines}
                  </Text>
                ) : null}
              </View>
            )}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: Spacing.md, gap: Spacing.md },
  input: { fontSize: Type.body, borderRadius: 12, paddingHorizontal: Spacing.md, paddingVertical: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  label: { fontSize: Type.body, flex: 1 },
  stop: { flex: 1, gap: 2 },
  name: { fontSize: Type.body },
  lines: { fontSize: Type.small },
  empty: { fontSize: Type.body, paddingTop: Spacing.md },
});
