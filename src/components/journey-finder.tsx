import { type Href, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Keyboard, Pressable, ScrollView, SectionList, type StyleProp, StyleSheet, View, type ViewStyle, useWindowDimensions } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BusMap } from '@/components/bus-map';
import { BusRow } from '@/components/bus-row';
import { Button, IconButton } from '@/components/button';
import { Icon } from '@/components/icon';
import { LineBadges } from '@/components/line-badges';
import { LineBadge } from '@/components/line-badge';
import { RideMap } from '@/components/ride-map';
import { SMALL_PIN } from '@/components/map-images';
import { RowIn } from '@/components/row-in';
import { SearchField, useTyping } from '@/components/search-field';
import { TabSwipe } from '@/components/tab-swipe';
import { Txt } from '@/components/text';
import { Motion } from '@/constants/motion';
import { Spacing, useTheme } from '@/constants/theme';
import { getRoute, getStop, network, places } from '@/data';
import { useI18n } from '@/i18n';
import { MAX_WALK_MINUTES } from '@/i18n/far';
import { useJourneys } from '@/lib/favorites';
import { formatDistance, walkMinutes } from '@/lib/geo';
import { feelDone } from '@/lib/haptics';
import { type Place, directLines, directRides, nearestPlaces, originsFor, reachableFrom } from '@/lib/journeys';
import { linesFromStop } from '@/lib/lines';
import { matches, normalize } from '@/lib/search';
import { clockOf } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';
import { useLocation } from '@/lib/use-location';
import { useNow } from '@/lib/use-now';
import { useTabVisit } from '@/lib/use-tab-visit';

type Step = 'from' | 'to';
type Option = { place: Place; distance?: number };

const byName = [...places.values()].sort((a, b) => a.name.localeCompare(b.name, 'ca'));
/** Plaça de Catalunya, close enough to tell the stops apart. */
const CITY = { lat: 41.9812, lon: 2.8237, span: 0.012 };
/** Further than this the map stays on the city. */
const NEARBY_METERS = 5000;

/** Time to get to the stop. Nobody walks to one too far away: they will be there when the bus is. */
const walkMs = (meters: number) => {
  const minutes = walkMinutes(meters);
  return minutes > MAX_WALK_MINUTES ? 0 : minutes * 60000;
};

/**
 * Two questions, answered on the map or on the list: where to, and then from which stop.
 * Once one is answered, the other only offers stops with a direct bus.
 * Touching a question shows its stops; touching it again hides them.
 * `tab`: on the search tab, to look at the buses; saving them is optional.
 */
export function JourneyFinder({ start, end, tab = false }: { /** Keys of places already chosen. */ start?: string; end?: string; tab?: boolean }) {
  const theme = useTheme();
  const { language, t } = useI18n();
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const { add, rename, journeys, loaded } = useJourneys();
  const [name, setName] = useState('');
  const { nameOf, nicknames, officialUnder } = useStopNames();
  // Back from another tab, the map returns to where the rider is now.
  const visit = useTabVisit('/cerca');
  const location = useLocation(visit);
  const now = useNow();
  const [from, setFrom] = useState<Place | null>(places.get(start ?? '') ?? null);
  const [to, setTo] = useState<Place | null>(places.get(end ?? '') ?? null);
  /** The question being answered, if any: its stops are in sight. */
  const [step, setStep] = useState<Step | null>(to ? (from ? null : 'from') : 'to');
  const [query, setQuery] = useState('');
  const { typing, stop: stopTyping, onFocus, onBlur } = useTyping(query);
  /** Metres to `from`, when the location is known. */
  const [walk, setWalk] = useState<number | undefined>();

  /** Stops with a direct bus to or from the one already chosen. */
  const direct = useMemo(() => {
    if (step === 'from') return to ? originsFor(network, to) : null;
    return from ? reachableFrom(network, from) : null;
  }, [step, from, to]);
  const byDistance = useMemo(
    () => (location.status === 'ready' ? nearestPlaces(network, places, location.lat, location.lon, Infinity) : []),
    [location],
  );
  const metersTo = useMemo(() => new Map(byDistance.map(({ place, distance }) => [place.key, distance])), [byDistance]);
  const near = useMemo(() => byDistance.filter(({ place }) => !direct || direct.has(place.key)).slice(0, 3), [byDistance, direct]);
  const found = useMemo(
    () => byName.filter((p) => (!direct || direct.has(p.key)) && matches(query, p.name, nicknames[p.key] ?? '')),
    [direct, query, nicknames],
  );

  const done = from !== null && to !== null && step === null;
  // Where to leave from, the closest first. Where to go, by name: how far it is says little.
  const closestFirst = step === 'from' && metersTo.size > 0;
  const options: Option[] = found.map((place) => ({ place, distance: metersTo.get(place.key) }));
  if (closestFirst) options.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  const title = closestFirst ? (direct ? t.nearestDirect : t.nearestStops) : direct ? t.allDirect : t.allStops;
  const sections = options.length > 0 ? [{ title, data: options }] : [];

  const other = step === 'to' ? from : to;
  // The end already chosen stays in sight, with its own mark.
  const stops = [...found, ...(other && !found.includes(other) ? [other] : [])].flatMap((p) => p.stopIds.map(getStop)).filter((s) => s !== undefined);
  const close = location.status === 'ready' && near.length > 0 && near[0].distance < NEARBY_METERS;
  // Wide enough to see the furthest of the three nearest: a degree is about 111 km.
  const center = query.trim()
    ? undefined
    : close
      ? { lat: location.lat, lon: location.lon, span: Math.max(0.006, (near[near.length - 1].distance / 111000) * 2.4) }
      : CITY;
  // Only buses the rider can still walk to, the same as when choosing the stop.
  const rides = done ? directRides(network, from, to, new Date(now.getTime() + walkMs(walk ?? 0)), { limit: 3 }) : [];
  const wide = width > height;

  const pick = (place: Place, distance?: number) => {
    Keyboard.dismiss();
    stopTyping();
    setQuery('');
    if (step === 'to') setTo(place);
    else {
      setFrom(place);
      setWalk(distance);
    }
    // The other question comes next, unless it was answered before.
    setStep(other ? null : step === 'to' ? 'from' : 'to');
  };
  const toggle = (which: Step) => {
    Keyboard.dismiss();
    stopTyping();
    setQuery('');
    setStep(step === which ? null : which);
  };
  const empty = (which: Step) => {
    setQuery('');
    if (which === 'from') {
      setFrom(null);
      setWalk(undefined);
    } else setTo(null);
    setStep(which);
  };
  const save = () => {
    if (!from || !to) return;
    const journey = { from: from.key, to: to.key };
    add(journey);
    // Also when it was already saved without one.
    if (name.trim()) rename(journey, name);
    feelDone();
    if (tab) return showToast({ text: t.journeySaved, brief: true });
    if (router.canGoBack()) router.back();
    else router.replace('/' as Href);
  };

  const swap = () => {
    setQuery('');
    setFrom(to);
    setTo(from);
    setWalk(undefined);
    if (step) setStep(step === 'to' ? 'from' : 'to');
  };

  const field = (which: Step, label: string, place: Place | null) => {
    const active = step === which;
    if (active) {
      return (
        // Touching any of it hides the stops, except the text being typed.
        <View style={[styles.field, { backgroundColor: theme.tint }]}>
          {/* Behind and not around: on the web, a touch on the text would count for both. */}
          <Pressable onPress={() => toggle(which)} accessible={false} tabIndex={-1} aria-hidden style={StyleSheet.absoluteFill} />
          <View style={[styles.fill, styles.through]}>
            <View style={styles.untouchable}>
              <Txt size="small" weight="medium" color={theme.accent}>
                {label}
              </Txt>
            </View>
            <SearchField bare label={label} placeholder={place ? nameOf(place.name) : t.searchStop} value={query} onChangeText={setQuery} onFocus={onFocus} onBlur={onBlur} />
          </View>
          <IconButton name="up" label={t.hideStops} color={theme.accent} onPress={() => toggle(which)} />
        </View>
      );
    }
    return (
      <View style={styles.field}>
        <Pressable
          onPress={() => toggle(which)}
          accessibilityRole="button"
          accessibilityLabel={`${label} ${place ? nameOf(place.name) : t.chooseStop}`}
          accessibilityState={{ expanded: false }}
          style={({ pressed }) => [styles.closed, { opacity: pressed ? 0.6 : 1 }]}>
          <Txt size="small" muted>
            {label}
          </Txt>
          <Txt weight={place ? 'semibold' : 'regular'} muted={!place} numberOfLines={1}>
            {place ? nameOf(place.name) : t.chooseStop}
          </Txt>
        </Pressable>
        {place ? (
          <IconButton name="close" label={`${t.remove}: ${nameOf(place.name)}`} color={theme.textSecondary} onPress={() => empty(which)} />
        ) : (
          <View style={styles.chevron}>
            <Icon name="down" color={theme.textSecondary} />
          </View>
        )}
      </View>
    );
  };

  // The same marks as on the map: where it starts, on top, and where it ends.
  const top = (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.control }]}>
      <View style={styles.rail} aria-hidden>
        <Image source={SMALL_PIN.start} style={styles.pin} />
        <View style={[styles.track, { backgroundColor: theme.border }]} />
        <Image source={SMALL_PIN.end} style={styles.pin} />
      </View>
      <View style={styles.fill}>
        {field('from', t.journeyFrom, from)}
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        {field('to', t.journeyTo, to)}
      </View>
      {from || to ? <IconButton name="swap" label={t.swap} onPress={swap} /> : null}
    </View>
  );
  // Whoever only wants to know when a bus goes by needs no destination.
  const justStop =
    from || to || typing ? null : (
      <View style={styles.justStop}>
        <Button label={tab ? t.justStopOrLine : t.justStop} icon="pin" kind="outline" onPress={() => router.push(tab ? '/cercar-parada' : '/triar-parada')} />
      </View>
    );
  const routeMap = (style: StyleProp<ViewStyle>) => (done ? <RideMap key={visit} style={style} from={from} to={to} ride={rides[0]} /> : null);
  const map = done ? (
    routeMap(styles.fill)
  ) : (
    <BusMap
      style={wide ? styles.fill : styles.map}
      stops={stops}
      center={center}
      visit={visit}
      label={t.chooseOnMap}
      showUser={location.status === 'ready'}
      kindOf={(stop) => (other?.stopIds.includes(stop.id) ? (step === 'to' ? 'start' : 'end') : undefined)}
      onPickStop={(stop) => {
        const place = places.get(normalize(stop.name))!;
        pick(place, metersTo.get(place.key));
      }}
    />
  );
  const content = done ? (
    <ScrollView
      alwaysBounceVertical={false}
      style={styles.fill}
      contentContainerStyle={[styles.list, { paddingBottom: Spacing.md }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      {tab ? null : (
        <View style={styles.name}>
          <Txt size="small" weight="medium">
            {t.journeyNickname}
          </Txt>
          <SearchField label={t.journeyNickname} placeholder={t.journeyNicknameExample} value={name} onChangeText={setName} maxLength={30} returnKeyType="done" />
        </View>
      )}
      {wide ? null : routeMap(styles.route)}
      <Txt size="heading" weight="semibold" style={styles.section} accessibilityRole="header">
        {t.directBuses}
      </Txt>
      {walk !== undefined ? <Txt muted>{`${nameOf(from.name)}: ${formatDistance(walk, language === 'en' ? '.' : ',')}`}</Txt> : null}
      {rides.length === 0 ? (
        <>
          <LineBadges across routeIds={directLines(network, from, to)} />
          <Txt muted>{t.noDirect}</Txt>
        </>
      ) : null}
      {rides.map((ride, index) => (
        <BusRow
          index={index}
          key={`${ride.routeId}|${ride.departs.getTime()}`}
          routeId={ride.routeId}
          title={t.departsAt(clockOf(ride.departs))}
          towards={ride.headsign}
          details={[t.arrivesAt(clockOf(ride.arrives)), t.towards(ride.headsign)]}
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
      alwaysBounceVertical={false}
      style={styles.fill}
      contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: bottom + Spacing.md }}
      sections={sections}
      keyExtractor={({ place }) => place.key}
      keyboardShouldPersistTaps="handled"
      stickySectionHeadersEnabled={false}
      ListEmptyComponent={<Txt muted>{direct ? t.noDirectMatch(query) : t.noResults(query)}</Txt>}
      renderSectionHeader={({ section }) => (
        <Txt size="small" weight="semibold" muted style={styles.section} accessibilityRole="header">
          {section.title}
        </Txt>
      )}
      renderItem={({ item: { place, distance }, index }) => {
        const away = distance === undefined ? null : formatDistance(distance, language === 'en' ? '.' : ',');
        // With the destination known: the first bus the rider can walk to in time.
        if (step === 'from' && to) {
          const ride = directRides(network, place, to, new Date(now.getTime() + walkMs(distance ?? 0)), { limit: 1 })[0];
          return (
            <BusRow
              index={index}
              routeId={ride?.routeId}
              lineIds={directLines(network, place, to)}
              title={nameOf(place.name)}
              towards={nameOf(to.name)}
              details={[officialUnder(place.name), away, ride ? t.arrivesAt(clockOf(ride.arrives)) : t.noDirect]}
              at={ride?.departs}
              now={now}
              onPress={() => pick(place, distance)}
            />
          );
        }
        // With the start chosen, only the lines that go there from it.
        const lines = from && step === 'to' ? directLines(network, from, place) : [...new Set(place.stopIds.flatMap((id) => linesFromStop(network, id).map((l) => l.route.id)))];
        return (
          <RowIn index={index}>
            <Pressable
              onPress={() => pick(place, distance)}
              accessibilityRole="button"
              accessibilityLabel={[nameOf(place.name), away, ...lines.map((id) => getRoute(id)?.shortName)].filter(Boolean).join(', ')}
              style={({ pressed }) => [styles.option, { borderBottomColor: theme.border, opacity: pressed ? 0.6 : 1 }]}>
              <View style={styles.fill}>
                <Txt weight="medium">{nameOf(place.name)}</Txt>
                {officialUnder(place.name) ? (
                  <Txt size="small" muted>
                    {place.name}
                  </Txt>
                ) : null}
                {away ? (
                  <Txt size="small" muted>
                    {away}
                  </Txt>
                ) : null}
              </View>
              <View style={styles.lines}>
                {lines.map((id) => (
                  <LineBadge key={id} route={getRoute(id)!} />
                ))}
              </View>
            </Pressable>
          </RowIn>
        );
      }}
    />
  );

  // The map keeps its own gestures.
  const list = tab ? <TabSwipe tab="/cerca">{content}</TabSwipe> : content;
  const saved = tab && (!loaded || journeys.some((j) => j.from === from?.key && j.to === to?.key));

  const footer = done && !saved ? (
    <View style={[styles.footer, { borderTopColor: theme.border, paddingBottom: bottom + Spacing.sm }]}>
      <Button label={tab ? t.addFavourite : t.saveJourney} onPress={save} />
    </View>
  ) : null;

  return wide ? (
    <View style={[styles.wide, { backgroundColor: theme.background }]}>
      {step || done ? map : null}
      <View style={styles.fill}>
        {top}
        {justStop}
        {step || done ? list : null}
        {footer}
      </View>
    </View>
  ) : (
    <View style={[styles.fill, { backgroundColor: theme.background }]}>
      {top}
      {justStop}
      {/* The keyboard takes its place while typing. */}
      {step || done ? (
        <Animated.View key={done ? 'done' : 'choosing'} entering={Motion.contentIn} style={styles.fill}>
          {typing || done ? null : map}
          {list}
        </Animated.View>
      ) : null}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  wide: { flex: 1, flexDirection: 'row' },
  card: {
    margin: Spacing.lg,
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.md,
    paddingRight: Spacing.xs,
    paddingVertical: Spacing.xs,
    gap: Spacing.sm,
  },
  justStop: { marginHorizontal: Spacing.lg, marginBottom: Spacing.md },
  rail: { alignSelf: 'stretch', width: 26, alignItems: 'center', paddingVertical: 20 },
  pin: { width: 18, height: 24 },
  track: { flex: 1, width: 3, marginVertical: Spacing.xs, borderRadius: 2 },
  field: {
    minHeight: 64,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingLeft: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  closed: { flex: 1, alignSelf: 'stretch', justifyContent: 'center' },
  through: { pointerEvents: 'box-none' },
  untouchable: { pointerEvents: 'none' },
  chevron: { width: 44, alignItems: 'center', pointerEvents: 'none' },
  divider: { height: 1, marginVertical: Spacing.xs },
  /** A little less than the list, which also says how far each stop is. */
  map: { flex: 0.8, marginHorizontal: Spacing.lg, borderRadius: 16, overflow: 'hidden' },
  route: { height: 220, borderRadius: 16, overflow: 'hidden' },
  name: { gap: Spacing.xs },
  list: { paddingHorizontal: Spacing.lg, gap: Spacing.sm },
  section: { paddingTop: Spacing.md },
  option: { minHeight: 56, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  lines: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: Spacing.xs, maxWidth: '45%' },
  footer: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
