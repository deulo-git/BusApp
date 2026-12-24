import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Keyboard, Pressable, SectionList, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BusMap } from '@/components/bus-map';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { SearchField } from '@/components/search-field';
import { Txt } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { getStop, network, places } from '@/data';
import { useI18n } from '@/i18n';
import { useJourneys } from '@/lib/favorites';
import { formatDistance } from '@/lib/geo';
import { type Place, nearestPlaces, reachableFrom } from '@/lib/journeys';
import { normalize } from '@/lib/search';
import { useStopNames } from '@/lib/stop-names';
import { useLocation } from '@/lib/use-location';

type Step = 'from' | 'to';
type Option = { place: Place; distance?: number };

const byName = [...places.values()].sort((a, b) => a.name.localeCompare(b.name, 'ca'));
const CITY = { lat: 41.9834, lon: 2.8232, span: 0.03 };
/** Further than this the map stays on the city. */
const NEARBY_METERS = 5000;

/** Two questions, from where and to where, answered on the map or on the list. Destinations are only those with a direct bus. */
export default function NewJourney() {
  const theme = useTheme();
  const { language, t } = useI18n();
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const { add } = useJourneys();
  const { nameOf, nicknames } = useStopNames();
  const location = useLocation();
  const [from, setFrom] = useState<Place | null>(null);
  const [to, setTo] = useState<Place | null>(null);
  const [step, setStep] = useState<Step>('from');
  const [query, setQuery] = useState('');
  const [typing, setTyping] = useState(false);

  const near = useMemo(
    () => (location.status === 'ready' ? nearestPlaces(network, places, location.lat, location.lon, 3) : []),
    [location],
  );
  const matches = useMemo(() => {
    const words = normalize(query).split(' ').filter(Boolean);
    const reachable = step === 'to' && from ? reachableFrom(network, from) : null;
    return byName.filter((p) => {
      const name = `${p.key} ${normalize(nicknames[p.key] ?? '')}`;
      return (!reachable || reachable.has(p.key)) && words.every((w) => name.includes(w));
    });
  }, [step, from, query, nicknames]);

  const done = from !== null && to !== null;
  const choosingNear = step === 'from' && !query.trim();
  const sections: { title: string | null; data: Option[] }[] =
    choosingNear && near.length > 0
      ? [
          { title: t.nearestStops, data: near },
          { title: t.allStops, data: matches.map((place) => ({ place })) },
        ]
      : [{ title: null, data: matches.map((place) => ({ place })) }];

  const shown = done ? [from, to] : matches;
  const stops = shown.flatMap((p) => p.stopIds.map(getStop)).filter((s) => s !== undefined);
  const close = location.status === 'ready' && near.length > 0 && near[0].distance < NEARBY_METERS;
  const center = done || !choosingNear ? undefined : close ? { lat: location.lat, lon: location.lon, span: 0.012 } : CITY;

  const pick = (place: Place) => {
    Keyboard.dismiss();
    setTyping(false);
    setQuery('');
    if (step === 'to') return setTo(place);
    setFrom(place);
    // Another origin can leave the destination without a direct bus.
    if (to && !reachableFrom(network, place).has(to.key)) setTo(null);
    setStep('to');
  };
  const edit = (next: Step) => {
    setQuery('');
    if (next === 'from') setFrom(null);
    else setTo(null);
    setStep(next === 'to' && !from ? 'from' : next);
  };
  const save = () => {
    if (!from || !to) return;
    add({ from: from.key, to: to.key });
    router.back();
  };

  const field = (which: Step, label: string, place: Place | null) => {
    const active = !done && step === which;
    return (
      <Pressable
        onPress={() => edit(which)}
        accessibilityRole="button"
        accessibilityLabel={`${label} ${place ? nameOf(place.name) : t.chooseStop}`}
        accessibilityState={{ selected: active }}
        style={({ pressed }) => [
          styles.field,
          { backgroundColor: active ? theme.tint : theme.card, borderColor: active ? theme.accent : theme.border, opacity: pressed ? 0.7 : 1 },
        ]}>
        <View style={styles.fill}>
          <Txt size="small" muted>
            {label}
          </Txt>
          <Txt weight={place ? 'semibold' : 'regular'} muted={!place} numberOfLines={1}>
            {place ? nameOf(place.name) : t.chooseStop}
          </Txt>
        </View>
        {place ? <Icon name="close" size={20} /> : null}
      </Pressable>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.top}>
        {field('from', t.journeyFrom, from)}
        {field('to', t.journeyTo, to)}
        {done ? (
          <Button label={t.saveJourney} onPress={save} />
        ) : (
          <SearchField
            label={step === 'from' ? t.journeyFrom : t.journeyTo}
            placeholder={t.searchStop}
            value={query}
            onChangeText={setQuery}
            onFocus={() => setTyping(true)}
            onBlur={() => setTyping(false)}
          />
        )}
      </View>
      <View style={[styles.split, { flexDirection: width > height ? 'row' : 'column' }]}>
        {/* The keyboard takes its place while typing. */}
        {typing ? null : (
          <BusMap
            style={styles.fill}
            stops={stops}
            center={center}
            label={t.chooseOnMap}
            showUser={location.status === 'ready'}
            onPickStop={done ? undefined : (stop) => pick(places.get(normalize(stop.name))!)}
          />
        )}
        {done ? null : (
          <SectionList
            style={styles.fill}
            contentContainerStyle={[styles.list, { paddingBottom: bottom + Spacing.md }]}
            sections={sections}
            keyExtractor={({ place }) => place.key}
            keyboardShouldPersistTaps="handled"
            stickySectionHeadersEnabled={false}
            ListEmptyComponent={<Txt muted>{t.noResults(query)}</Txt>}
            renderSectionHeader={({ section }) =>
              section.title ? (
                <Txt size="small" weight="semibold" muted style={styles.section} accessibilityRole="header">
                  {section.title}
                </Txt>
              ) : null
            }
            renderItem={({ item: { place, distance } }) => {
              const far = distance === undefined ? null : formatDistance(distance, language === 'en' ? '.' : ',');
              return (
                <Pressable
                  onPress={() => pick(place)}
                  accessibilityRole="button"
                  accessibilityLabel={[nameOf(place.name), far].filter(Boolean).join(', ')}
                  style={({ pressed }) => [styles.option, { borderBottomColor: theme.border, opacity: pressed ? 0.6 : 1 }]}>
                  <Txt style={styles.fill}>{nameOf(place.name)}</Txt>
                  {far ? <Txt muted>{far}</Txt> : null}
                </Pressable>
              );
            }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, gap: Spacing.sm },
  field: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, gap: Spacing.md },
  fill: { flex: 1 },
  split: { flex: 1 },
  list: { paddingHorizontal: Spacing.lg },
  section: { paddingTop: Spacing.md },
  option: { minHeight: 52, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
});
