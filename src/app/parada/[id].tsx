import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Button, IconButton } from '@/components/button';
import { BusMap } from '@/components/bus-map';
import { BusRow } from '@/components/bus-row';
import { Icon } from '@/components/icon';
import { NotFound } from '@/components/not-found';
import { Page } from '@/components/screen';
import { NicknameForm } from '@/components/nickname-form';
import { Txt } from '@/components/text';
import { ScreenHeading } from '@/components/top-bar';
import { Motion } from '@/constants/motion';
import { Spacing, useTheme } from '@/constants/theme';
import { getRoute, getStop, network, places } from '@/data';
import { useI18n } from '@/i18n';
import { farText } from '@/i18n/far';
import { punctualityText } from '@/i18n/punctuality';
import { thenText } from '@/i18n/then';
import { type Bus, useFavorites } from '@/lib/favorites';
import { distanceMeters, walkMinutes } from '@/lib/geo';
import { feelDone, feelRemoved } from '@/lib/haptics';
import { directLines, directRides, nearestPlaces, originsFor } from '@/lib/journeys';
import { linesFromStop } from '@/lib/lines';
import { useObservations } from '@/lib/observations';
import { punctuality } from '@/lib/punctuality';
import { clockOf, nextDepartures, steadyInterval } from '@/lib/schedule';
import { normalize } from '@/lib/search';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';
import { useLocation } from '@/lib/use-location';
import { useNow } from '@/lib/use-now';

/** Nobody needs a bus to a stop this close. */
const ALREADY_THERE_METERS = 300;

/**
 * A stop answers two questions, in this order: which buses leave from here, and how to get
 * here. With `save`, only the first one, to choose the bus to keep in favourites.
 */
export default function StopScreen() {
  const { id, naming: startNaming, save } = useLocalSearchParams<{ id: string; naming?: string; save?: string }>();
  const theme = useTheme();
  const { language, t } = useI18n();
  const saving = save === '1';
  const location = useLocation();
  const now = useNow();
  const { isFavorite, toggle } = useFavorites();
  const { observations } = useObservations();
  const { nameOf, nicknameOf, officialUnder, rename } = useStopNames();
  const [naming, setNaming] = useState(startNaming === '1');
  const stop = getStop(id);

  if (!stop) {
    return <NotFound text={t.stopNotFound} />;
  }

  const rows = new Map<string, { bus: Bus; times: Date[] }>();
  for (const { routeId, headsign, at } of nextDepartures(network, id, now, { perDirection: 5, horizonMinutes: 20 * 60 })) {
    const key = `${routeId}|${headsign}`;
    const row = rows.get(key) ?? { bus: { stopId: id, routeId, headsign }, times: [] };
    row.times.push(at);
    rows.set(key, row);
  }

  const lines = linesFromStop(network, id);
  // The lines that do not run today too: none seems to be missing, and they can be saved any day.
  const running = new Set([...rows.values()].map(({ bus }) => bus.routeId));
  for (const { route, headsigns } of lines) {
    if (running.has(route.id)) continue;
    for (const headsign of headsigns) rows.set(`${route.id}|${headsign}`, { bus: { stopId: id, routeId: route.id, headsign }, times: [] });
  }
  const place = places.get(normalize(stop.name));
  const meters = location.status === 'ready' ? distanceMeters(location.lat, location.lon, stop.lat, stop.lon) : null;
  const origins = place && !saving ? originsFor(network, place) : new Set<string>();
  const nearest =
    location.status === 'ready' && meters! > ALREADY_THERE_METERS && origins.size > 0
      ? nearestPlaces(network, new Map([...places].filter(([key]) => origins.has(key))), location.lat, location.lon, 3)
      : [];

  const toggleBus = (bus: Bus) => {
    const favorite = isFavorite(bus);
    // Choosing one already saved keeps it.
    if (!(saving && favorite)) toggle(bus);
    if (favorite && !saving) {
      feelRemoved();
      return showToast({ text: t.favouriteRemoved, undo: () => toggle(bus), brief: true });
    }
    feelDone();
    showToast({ text: t.favouriteAdded(getRoute(bus.routeId)?.shortName ?? '', nameOf(stop.name), bus.headsign), brief: true });
    if (saving) router.dismissTo('/' as Href);
  };

  const map = (
    <BusMap style={styles.map} stops={[stop]} showUser={meters !== null} center={{ lat: stop.lat, lon: stop.lon, span: 0.006 }} label={t.stopMap(nameOf(stop.name))} />
  );

  return (
    <Page>
      {/* The name is on the page itself, with the button to change it. */}
      <ScreenHeading title={saving ? t.addStop : t.back} />
      {naming ? (
        <Animated.View entering={Motion.contentIn}>
          <NicknameForm
            label={t.nickname}
            example={t.nicknameExample}
            value={nicknameOf(stop.name)}
            onSave={(value) => {
              rename(stop.name, value);
              setNaming(false);
            }}
          />
        </Animated.View>
      ) : null}
      {saving ? null : map}
      <View style={styles.here}>
        <Icon name="pin" size={28} color={theme.accent} />
        <View style={styles.texts}>
          {lines.length > 0 ? (
            <Txt size="small" muted>
              {t.boardHere}
            </Txt>
          ) : null}
          <Txt weight="semibold" accessibilityRole="header">
            {t.stopNamed(nameOf(stop.name))}
          </Txt>
          {officialUnder(stop.name) ? (
            <Txt size="small" muted>
              {stop.name}
            </Txt>
          ) : null}
          {meters !== null ? <Txt weight="medium">{t.away(farText(meters, language, t))}</Txt> : null}
        </View>
        {saving ? null : <IconButton name="edit" label={nicknameOf(stop.name) ? t.changeNickname : t.addNickname} onPress={() => setNaming(!naming)} />}
      </View>
      <View>
        <Txt size="heading" weight="semibold" accessibilityRole="header">
          {saving ? t.whichBus : t.stopLines}
        </Txt>
        {lines.length === 0 ? <Txt muted>{t.onlyArrivals}</Txt> : null}
        {[...rows].map(([key, { bus, times }], index) => {
          const favorite = isFavorite(bus);
          const interval = steadyInterval(times);
          return (
            <BusRow
              key={key}
              index={index}
              routeId={bus.routeId}
              title={t.towards(bus.headsign)}
              towards={bus.headsign}
              details={[
                times.length === 0 ? t.noBuses : interval ? t.every(interval) : thenText(times, now, t),
                punctualityText(punctuality(observations, bus.routeId, bus.headsign, now), t),
              ]}
              at={times[0]}
              now={now}
              onPress={() => (saving ? toggleBus(bus) : router.push({ pathname: '/linia/[id]', params: { id: bus.routeId, headsign: bus.headsign } }))}>
              <View>
                <IconButton
                  name={favorite ? 'starOn' : 'star'}
                  label={favorite ? t.removeFavourite : t.addFavourite}
                  color={favorite ? theme.accent : theme.textSecondary}
                  selected={favorite}
                  onPress={() => toggleBus(bus)}
                />
                {saving ? null : <IconButton name="expand" label={t.bigCounter} onPress={() => router.push({ pathname: '/comptador', params: bus })} />}
              </View>
            </BusRow>
          );
        })}
      </View>
      {place && origins.size > 0 ? (
        <View style={styles.section}>
          <Txt size="heading" weight="semibold" accessibilityRole="header">
            {t.gettingHere}
          </Txt>
          <View>
            {nearest.map(({ place: origin, distance }, index) => {
              // The first bus the rider can walk to in time.
              const ride = directRides(network, origin, place, new Date(now.getTime() + walkMinutes(distance) * 60000), { limit: 1 })[0];
              return (
                <BusRow
                  key={origin.key}
                  index={index}
                  routeId={ride?.routeId}
                  lineIds={directLines(network, origin, place)}
                  title={t.fromStop(nameOf(origin.name))}
                  towards={ride?.headsign}
                  details={[farText(distance, language, t), ride ? t.arrivesAt(clockOf(ride.arrives)) : t.noDirect]}
                  at={ride?.departs}
                  now={now}
                  onPress={() => router.push({ pathname: '/trajecte/nou', params: { from: origin.key, to: place.key } })}
                />
              );
            })}
          </View>
          <Button label={t.goToStop} icon="route" kind="outline" onPress={() => router.push({ pathname: '/trajecte/nou', params: { to: place.key } })} />
        </View>
      ) : null}
      <Txt size="small" muted>
        {t.scheduled}
      </Txt>
      {saving ? map : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  here: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  texts: { flex: 1, gap: 2 },
  section: { gap: Spacing.sm },
  map: { height: 220, borderRadius: 12, overflow: 'hidden' },
});
