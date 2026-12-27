import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AffectedSign } from '@/components/affected';
import { BAR_HEIGHT } from '@/components/bottom-bar';
import { Button } from '@/components/button';
import { LineBadge } from '@/components/line-badge';
import { NotFound } from '@/components/not-found';
import { AlarmStepper } from '@/components/stepper';
import { Txt } from '@/components/text';
import { TOP_HEIGHT } from '@/components/top-bar';
import { Spacing, TABLET_WIDTH, useTheme } from '@/constants/theme';
import { getRoute, getStop, network, places } from '@/data';
import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { punctualityText } from '@/i18n/punctuality';
import { thenText } from '@/i18n/then';
import { ringsAt } from '@/lib/alarms';
import { type Bus, type Journey, useJourneys } from '@/lib/favorites';
import { busOf, directLines, directRides } from '@/lib/journeys';
import { isAffected } from '@/lib/notices';
import { useObservations } from '@/lib/observations';
import { MIN_SAMPLES, delayNow, punctuality } from '@/lib/punctuality';
import { clockOf, formatWait, isAnotherDay, isSoon, nextDepartures, steadyInterval } from '@/lib/schedule';
import { useSettings } from '@/lib/settings';
import { useStopNames } from '@/lib/stop-names';
import { type Departure, useBusAlarm } from '@/lib/use-bus-alarm';
import { useNow } from '@/lib/use-now';

/** One bus, or the next one of a trip, readable from across the kitchen. The screen stays on. */
export default function Counter() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const { stopId, routeId, headsign, from, to } = useLocalSearchParams<Partial<Bus> & { from?: string; to?: string }>();
  const { t } = useI18n();
  const now = useNow(1000);
  if (stopId && routeId && headsign && getStop(stopId) && getRoute(routeId)) {
    const bus = { stopId, routeId, headsign };
    const times = nextDepartures(network, stopId, now, { bus, perDirection: 5, horizonMinutes: 20 * 60 }).map((d) => d.at);
    return <BusCounter bus={bus} times={times} departures={times.map((at) => ({ bus, at }))} now={now} />;
  }
  const [origin, end] = [places.get(from ?? ''), places.get(to ?? '')];
  const line = origin && end ? directLines(network, origin, end)[0] : undefined;
  if (!origin || !end || !line) return <NotFound text={t.stopNotFound} />;
  // Any line that goes there: the one of the next bus is the one on show.
  const rides = directRides(network, origin, end, now);
  const next = rides[0];
  const bus = next ? busOf(next) : { stopId: origin.stopIds[0], routeId: line, headsign: '' };
  return <BusCounter bus={bus} times={rides.map((r) => r.departs)} departures={rides.map((r) => ({ bus: busOf(r), at: r.departs }))} now={now} journey={{ from: origin.key, to: end.key }} arrives={next?.arrives} />;
}

type Props = {
  bus: Bus;
  times: Date[];
  /** What the alarm can be set for: on a trip, any line. */ departures: Departure[];
  now: Date;
  journey?: Journey;
  arrives?: Date;
};

function BusCounter({ bus, times, departures, now, journey, arrives }: Props) {
  const { stopId, routeId, headsign } = bus;
  const theme = useTheme();
  const { t } = useI18n();
  const { width, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const height = windowHeight - BAR_HEIGHT - TOP_HEIGHT;
  const { nameOf } = useStopNames();
  const { nameOfJourney } = useJourneys();
  const { settings } = useSettings();
  const { observations, add: addObservation, remove: removeObservation } = useObservations();
  const [message, setMessage] = useState<string | null>(null);
  const [noted, setNoted] = useState<{ text: string; at: number } | null>(null);

  const { alarm, set, clear } = useBusAlarm(departures, now);
  const route = getRoute(routeId);
  const stop = getStop(stopId);
  if (!route || !stop) return null;
  const end = journey ? places.get(journey.to) : undefined;
  const title = journey && end ? (nameOfJourney(journey) ?? t.upTo(nameOf(end.name))) : t.towards(headsign);

  const color = times[0] && isSoon(times[0], now) ? theme.soon : undefined;
  const after = thenText(times, now, t);
  const interval = steadyInterval(times);
  const wide = width > height;
  const big = Math.min(width, height) >= TABLET_WIDTH;
  const [figure, minutes] = times[0] ? formatWait(times[0], now, t.now).split(' ') : ['–'];
  const unit = times[0] && isAnotherDay(times[0], now) ? t.tomorrow : minutes;
  // "08:05" is wider than "12": keep both inside the screen.
  const room = wide ? width * 0.5 : width - Spacing.lg * 2;
  // The "w" of "now" is wider than any digit.
  const glyph = figure.includes('w') ? 0.72 : 0.62;
  // On its side, what the header leaves has to fit the unit too.
  const tall = wide ? (height - insets.top - insets.bottom - (big ? 200 : 136) - (journey ? 24 : 0)) * 0.75 : height * 0.34;
  const figureSize = Math.floor(Math.min(tall, room / (Math.max(figure.length, 2) * glyph)));

  // Only when a bus is due around now, and not right after noting one.
  const canNote = delayNow(network, stopId, bus, now) !== null && !(noted && now.getTime() - noted.at < 2 * 60000);
  const stats = punctuality(observations, routeId, headsign, now);

  const toggleAlarm = async () => {
    setMessage(null);
    if (alarm) return clear(alarm);
    const done = await set();
    if (!done) setMessage(t.noBusInTime(settings.alarmMinutes));
    else if (!done.closedToo) setMessage(t.alarmOnlyOpen);
  };
  const justPassed = () => {
    const at = new Date();
    const delaySeconds = delayNow(network, stopId, bus, at);
    if (delaySeconds === null) return;
    addObservation({ routeId, headsign, delaySeconds, at: at.getTime() });
    setNoted({ text: t.noted(Math.round(delaySeconds / 60)), at: at.getTime() });
  };
  const undo = () => {
    if (noted) removeObservation(noted.at);
    setNoted(null);
  };

  const count = (
    <View style={styles.count} accessible accessibilityLabel={`${figure} ${unit ?? ''}`} accessibilityRole="timer">
      <Txt size={figureSize} weight="semibold" color={color} allowFontScaling={false} numberOfLines={1} style={[styles.figure, { lineHeight: Math.round(figureSize * 1.05) }]}>
        {figure}
      </Txt>
      {unit ? (
        <Txt size={Math.max(24, Math.floor(figureSize * 0.18))} weight="medium" muted={!color} color={color} allowFontScaling={false}>
          {unit}
        </Txt>
      ) : null}
    </View>
  );
  const detail = big ? 'heading' : 'small';
  const info = (
    <View style={styles.info}>
      {times.length === 0 ? <Txt muted>{journey ? t.noDirect : t.noBuses}</Txt> : null}
      <View style={styles.actions}>
        {alarm ? (
          <>
            <Txt weight="medium">{t.alarmAt(clockOf(new Date(ringsAt(alarm))), clockOf(new Date(alarm.departs)))}</Txt>
            <Button icon="bellOn" label={t.cancelAlarm} kind="outline" onPress={toggleAlarm} />
          </>
        ) : (
          <AlarmStepper>
            <Button icon="bell" label={t.remindMe(settings.alarmMinutes)} compact onPress={toggleAlarm} />
          </AlarmStepper>
        )}
        {message ? <Txt accessibilityLiveRegion="polite">{message}</Txt> : null}
      </View>
      {canNote ? (
        <View style={styles.note}>
          <Button label={t.justPassed} kind="outline" onPress={justPassed} />
          <Txt size={detail} muted style={styles.centred}>
            {t.justPassedHelp}
          </Txt>
        </View>
      ) : null}
      {noted && now.getTime() - noted.at < 2 * 60000 ? (
        <View style={styles.noted}>
          <Txt style={styles.names} accessibilityLiveRegion="polite">
            {noted.text}
          </Txt>
          <Button label={t.undo} kind="outline" onPress={undo} />
        </View>
      ) : null}
      <View style={styles.details}>
        {arrives ? <Txt size={detail}>{t.arrivesAt(clockOf(arrives))}</Txt> : null}
        {after ? <Txt size={detail}>{after}</Txt> : null}
        {interval ? <Txt size={detail} muted>{t.every(interval)}</Txt> : null}
        {stats.samples > 0 ? <Txt size={detail} muted>{punctualityText(stats, t) ?? t.learning(stats.samples, MIN_SAMPLES)}</Txt> : null}
        <Txt size="small" muted>
          {t.scheduled}
        </Txt>
      </View>
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={styles.top}>
        <LineBadge route={route} large size={big ? 56 : undefined} />
        <View style={styles.names}>
          <Txt size={big ? 40 : 'heading'} weight="semibold" numberOfLines={2} accessibilityRole="header">
            {title}
          </Txt>
          {journey && headsign ? (
            <Txt size={big ? 24 : 'body'} muted numberOfLines={2}>
              {t.towards(headsign)}
            </Txt>
          ) : null}
          <Txt size={big ? 24 : 'body'} muted numberOfLines={2}>
            {journey ? t.boardAt(nameOf(stop.name)) : t.stopNamed(nameOf(stop.name))}
          </Txt>
        </View>
        {times[0] && isAffected(notices, times[0], route.shortName) ? <AffectedSign size={big ? 32 : 24} /> : null}
      </View>
      {wide ? (
        // The figure stays whole beside whatever has to scroll.
        <View style={styles.wide}>
          {count}
          <ScrollView alwaysBounceVertical={false} style={styles.side} contentContainerStyle={styles.sideBody}>
            {info}
          </ScrollView>
        </View>
      ) : (
        <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.body}>
          {count}
          {info}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
  names: { flex: 1 },
  body: { flexGrow: 1, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg, justifyContent: 'space-between', gap: Spacing.md },
  wide: { flex: 1, flexDirection: 'row' },
  side: { flexGrow: 0, flexShrink: 0, width: '42%' },
  sideBody: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  count: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  figure: { fontVariant: ['tabular-nums'] },
  info: { gap: Spacing.sm },
  noted: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  note: { gap: Spacing.xs },
  centred: { textAlign: 'center' },
  details: { gap: 2 },
  actions: { gap: Spacing.sm, marginVertical: Spacing.sm },
});
