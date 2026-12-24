import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { SearchField } from '@/components/search-field';
import { Txt } from '@/components/text';
import { MAX_WIDTH, Spacing, useTheme } from '@/constants/theme';
import { network, places } from '@/data';
import { useI18n } from '@/i18n';
import { useJourneys } from '@/lib/favorites';
import { nearestStops } from '@/lib/geo';
import { type Place, reachableFrom } from '@/lib/journeys';
import { normalize } from '@/lib/search';
import { useLocation } from '@/lib/use-location';

const byName = [...places.values()].sort((a, b) => a.name.localeCompare(b.name, 'ca'));

/** Two questions: from where, to where. Destinations are only those with a direct bus. */
export default function NewJourney() {
  const theme = useTheme();
  const { t } = useI18n();
  const { add } = useJourneys();
  const location = useLocation();
  const [from, setFrom] = useState<Place | null>(null);
  const [to, setTo] = useState<Place | null>(null);
  const [query, setQuery] = useState('');

  const options = useMemo(() => {
    const words = normalize(query).split(' ').filter(Boolean);
    const matches = (p: Place) => words.every((w) => p.key.includes(w));
    if (from) {
      const reachable = reachableFrom(network, from);
      return byName.filter((p) => reachable.has(p.key) && matches(p));
    }
    if (words.length > 0 || location.status !== 'ready') return byName.filter(matches);
    // Nothing typed: the closest places first, then the rest.
    const near = nearestStops(network.stops, location.lat, location.lon, { limit: 12, maxMeters: 1500 }).map((s) => places.get(normalize(s.name))!);
    return [...new Set([...near, ...byName])];
  }, [from, query, location]);

  const pick = (place: Place) => {
    setQuery('');
    if (from) setTo(place);
    else setFrom(place);
  };
  const save = () => {
    if (!from || !to) return;
    add({ from: from.key, to: to.key });
    router.back();
  };
  const chosen = (label: string, place: Place, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${place.name}`}
      style={({ pressed }) => [styles.chosen, { backgroundColor: theme.tint, opacity: pressed ? 0.7 : 1 }]}>
      <View style={styles.texts}>
        <Txt size="small" muted>
          {label}
        </Txt>
        <Txt weight="semibold">{place.name}</Txt>
      </View>
      <Icon name="close" size={20} />
    </Pressable>
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      {from
        ? chosen(t.journeyFrom, from, () => {
            setFrom(null);
            setTo(null);
          })
        : null}
      {to ? chosen(t.journeyTo, to, () => setTo(null)) : null}
      {from && to ? (
        <Button label={t.saveJourney} onPress={save} />
      ) : (
        <>
          <Txt size="heading" weight="semibold">
            {from ? t.journeyTo : t.journeyFrom}
          </Txt>
          <SearchField label={from ? t.journeyTo : t.journeyFrom} placeholder={t.searchStop} value={query} onChangeText={setQuery} />
          <FlatList
            data={options}
            keyExtractor={(p) => p.key}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Txt muted>{t.noResults(query)}</Txt>}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => pick(item)}
                accessibilityRole="button"
                accessibilityLabel={item.name}
                style={({ pressed }) => [styles.option, { borderBottomColor: theme.border, opacity: pressed ? 0.6 : 1 }]}>
                <Txt>{item.name}</Txt>
              </Pressable>
            )}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, gap: Spacing.md, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  chosen: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: Spacing.md, gap: Spacing.md },
  texts: { flex: 1 },
  option: { minHeight: 52, paddingVertical: 12, justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
});
