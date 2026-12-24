import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Keyboard, Pressable, ScrollView, SectionList, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BusMap } from '@/components/bus-map';
import { BusRow } from '@/components/bus-row';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { SearchField, useTyping } from '@/components/search-field';
import { Txt } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { getStop, network, places } from '@/data';
import { useI18n } from '@/i18n';
import { useJourneys } from '@/lib/favorites';
import { formatDistance } from '@/lib/geo';
import { type Place, directRides, nearestPlaces, originsFor, reachableFrom } from '@/lib/journeys';
import { matches, normalize } from '@/lib/search';
import { clockOf } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { useLocation } from '@/lib/use-location';
import { useNow } from '@/lib/use-now';

type Step = 'from' | 'to';
type Option = { place: Place; distance?: number };

const byName = [...places.values()].sort((a, b) => a.name.localeCompare(b.name, 'ca'));
const CITY = { lat: 41.9834, lon: 2.8232, span: 0.03 };
/** Further than this the map stays on the city. */
const NEARBY_METERS = 5000;

/** Time to walk there: streets are about a third longer than a straight line, at 4.5 km/h. */
const walkMinutes = (meters: number) => Math.ceil((meters * 1.3) / 75);
const walkMs = (meters: number) => walkMinutes(meters) * 60000;

/**
 * Two questions, answered on the map or on the list: where to, and then from which stop.
 * Once one is answered, the other only offers stops with a direct bus.
 */
export default function NewJourney() {
  const theme = useTheme();
  const { language, t } = useI18n();
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const { add } = useJourneys();
  const { nameOf, nicknames, officialUnder } = useStopNames();
  const location = useLocation();
  const now = useNow();
  const [from, setFrom] = useState<Place | null>(null);
  const [to, setTo] = useState<Place | null>(null);
  const [step, setStep] = useState<Step>('to');
  const [query, setQuery] = useState('');
  const { typing, stop: stopTyping, onFocus, onBlur } = useTyping(query);
  /** Metres to `from`, when it was picked from the nearest ones. */
  const [walk, setWalk] = useState<number | undefined>();

  /** Stops with a direct bus to or from the one already chosen. */
  const direct = useMemo(() => {
    if (step === 'from') return to ? originsFor(network, to) : null;
    return from ? reachableFrom(network, from) : null;
  }, [step, from, to]);
  const near = useMemo(() => {
    if (location.status !== 'ready') return [];
    const options = new Map([...places].filter(([key]) => !direct || direct.has(key)));
    return nearestPlaces(network, options, location.lat, location.lon, 3);
  }, [location, direct]);
  const found = useMemo(() => byName.filter((p) => (!direct || direct.has(p.key)) && matches(query, p.name, nicknames[p.key] ?? '')), [direct, query, nicknames]);

  const done = from !== null && to !== null;
  const choosingNear = step === 'from' && !query.trim();
  const sections: { title: string | null; data: Option[] }[] = (
    choosingNear && near.length > 0
      ? [
          { title: direct ? t.nearestDirect : t.nearestStops, data: near },
          { title: direct ? t.allDirect : t.allStops, data: found.map((place) => ({ place })) },
        ]
      : [{ title: direct ? t.allDirect : null, data: found.map((place) => ({ place })) }]
  ).filter((s) => s.data.length > 0);

  const shown = done ? [from, to] : found;
  const stops = shown.flatMap((p) => p.stopIds.map(getStop)).filter((s) => s !== undefined);
  const close = location.status === 'ready' && near.length > 0 && near[0].distance < NEARBY_METERS;
  // Wide enough to see the furthest of the three: a degree is about 111 km.
  const center =
    done || query.trim() || (step === 'to' && from)
      ? undefined
      : choosingNear && close
        ? { lat: location.lat, lon: location.lon, span: Math.max(0.012, (near[near.length - 1].distance / 111000) * 3) }
        : CITY;
  // Only buses the rider can still walk to, the same as when choosing the stop.
  const rides = done ? directRides(network, from, to, new Date(now.getTime() + walkMs(walk ?? 0)), { limit: 3 }) : [];
  const several = new Set(rides.map((r) => r.headsign)).size > 1;
  const wide = width > height;
  const farText = (meters: number) => `${formatDistance(meters, language === 'en' ? '.' : ',')}, ${t.walk(walkMinutes(meters))}`;

  const pick = (place: Place, distance?: number) => {
    Keyboard.dismiss();
    stopTyping();
    setQuery('');
    if (step === 'to') setTo(place);
    else {
      setFrom(place);
      setWalk(distance);
    }
    setStep(step === 'to' ? 'from' : 'to');
  };
  const edit = (next: Step) => {
    setQuery('');
    if (next === 'from') setFrom(null);
    else setTo(null);
    setStep(next);
  };
  const save = () => {
    if (!from || !to) return;
    add({ from: from.key, to: to.key });
    router.back();
  };

  const field = (which: Step, label: string, place: Place | null) => {
    const active = !done && step === which;
    if (active) {
      return (
        <View style={[styles.field, { borderWidth: 2, backgroundColor: theme.tint, borderColor: theme.accent }]}>
          <View style={styles.fill}>
            <Txt size="small" muted>
              {label}
            </Txt>
            <SearchField bare label={label} placeholder={t.searchStop} value={query} onChangeText={setQuery} onFocus={onFocus} onBlur={onBlur} />
          </View>
          <Icon name="search" size={20} />
        </View>
      );
    }
    return (
      <Pressable
        onPress={() => edit(which)}
        accessibilityRole="button"
        accessibilityLabel={`${label} ${place ? nameOf(place.name) : t.chooseStop}`}
        style={({ pressed }) => [styles.field, { backgroundColor: theme.card, borderColor: theme.control, opacity: pressed ? 0.7 : 1 }]}
      >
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

  const top = (
    <View style={styles.top}>
      {field('to', t.journeyTo, to)}
      {field('from', t.journeyFrom, from)}
      {done ? <Button label={t.saveJourney} onPress={save} /> : null}
    </View>
  );
  const map = (
    <BusMap
      style={!wide && choosingNear && near.length > 0 ? styles.small : styles.fill}
      stops={stops}
      center={center}
      label={t.chooseOnMap}
      showUser={location.status === 'ready'}
      onPickStop={done ? undefined : (stop) => pick(places.get(normalize(stop.name))!)}
    />
  );
  const list = done ? (
    <ScrollView style={styles.fill} contentContainerStyle={[styles.list, { paddingBottom: bottom + Spacing.md }]}>
      <Txt size="small" weight="semibold" muted style={styles.section} accessibilityRole="header">
        {t.directBuses}
      </Txt>
      {walk !== undefined ? <Txt muted>{`${nameOf(from.name)}: ${farText(walk)}`}</Txt> : null}
      {rides.length === 0 ? <Txt muted>{t.noDirect}</Txt> : null}
      {rides.map((ride) => (
        <BusRow
          key={`${ride.routeId}|${ride.departs.getTime()}`}
          routeId={ride.routeId}
          title={t.departsAt(clockOf(ride.departs))}
          towards={ride.headsign}
          details={[t.arrivesAt(clockOf(ride.arrives)), several ? t.towards(ride.headsign) : null]}
          at={ride.departs}
          now={now}
          onPress={() => router.push({ pathname: '/parada/[id]', params: { id: ride.fromStopId } })}
        />
      ))}
      <Txt size="small" muted style={styles.section}>
        {t.scheduled}
      </Txt>
    </ScrollView>
  ) : (
    <SectionList
      style={styles.fill}
      contentContainerStyle={[styles.list, { paddingBottom: bottom + Spacing.md }]}
      sections={sections}
      keyExtractor={({ place }) => place.key}
      keyboardShouldPersistTaps="handled"
      stickySectionHeadersEnabled={false}
      ListEmptyComponent={<Txt muted>{direct ? t.noDirectMatch(query) : t.noResults(query)}</Txt>}
      renderSectionHeader={({ section }) =>
        section.title ? (
          <Txt size="small" weight="semibold" muted style={styles.section} accessibilityRole="header">
            {section.title}
          </Txt>
        ) : null
      }
      renderItem={({ item: { place, distance } }) => {
        const far = distance === undefined ? null : farText(distance);
        // Close by and with the destination known: the first bus the rider can walk to in time.
        if (far && step === 'from' && to) {
          const ride = directRides(network, place, to, new Date(now.getTime() + walkMs(distance!)), { limit: 1 })[0];
          return (
            <BusRow
              routeId={ride?.routeId}
              title={nameOf(place.name)}
              towards={nameOf(to.name)}
              details={[officialUnder(place.name), far, ride ? t.arrivesAt(clockOf(ride.arrives)) : t.noDirect]}
              at={ride?.departs}
              now={now}
              onPress={() => pick(place, distance)}
            />
          );
        }
        return (
          <Pressable
            onPress={() => pick(place, distance)}
            accessibilityRole="button"
            accessibilityLabel={[nameOf(place.name), far].filter(Boolean).join(', ')}
            style={({ pressed }) => [styles.option, { borderBottomColor: theme.border, opacity: pressed ? 0.6 : 1 }]}
          >
            <View style={styles.fill}>
              <Txt>{nameOf(place.name)}</Txt>
              {officialUnder(place.name) ? (
                <Txt size="small" muted>
                  {place.name}
                </Txt>
              ) : null}
            </View>
            {far ? <Txt muted>{far}</Txt> : null}
          </Pressable>
        );
      }}
    />
  );

  return wide ? (
    <View style={[styles.wide, { backgroundColor: theme.background }]}>
      {map}
      <View style={styles.fill}>
        {top}
        {list}
      </View>
    </View>
  ) : (
    <View style={[styles.fill, { backgroundColor: theme.background }]}>
      {top}
      {/* The keyboard takes its place while typing. */}
      {typing ? null : map}
      {list}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, gap: Spacing.sm },
  field: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, gap: Spacing.md },
  fill: { flex: 1 },
  /** Less map when the closest stops are already listed. */
  small: { flex: 0.55 },
  wide: { flex: 1, flexDirection: 'row' },
  list: { paddingHorizontal: Spacing.lg },
  section: { paddingTop: Spacing.md },
  option: { minHeight: 52, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
});
