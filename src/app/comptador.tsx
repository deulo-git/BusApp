import { useKeepAwake } from 'expo-keep-awake';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AffectedSign } from '@/components/affected';
import { BAR_HEIGHT } from '@/components/bottom-bar';
import { Button, IconButton } from '@/components/button';
import { LineBadge } from '@/components/line-badge';
import { NotFound } from '@/components/not-found';
import { AlarmStepper } from '@/components/stepper';
import { Txt } from '@/components/text';
import { Spacing, TABLET_WIDTH, useTheme } from '@/constants/theme';
import { getRoute, getStop, network } from '@/data';
import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { punctualityText } from '@/i18n/punctuality';
import { thenText } from '@/i18n/then';
import { ringsAt } from '@/lib/alarms';
import type { Bus } from '@/lib/favorites';
import { isAffected } from '@/lib/notices';
import { useObservations } from '@/lib/observations';
import { MIN_SAMPLES, delayNow, punctuality } from '@/lib/punctuality';
import { clockOf, formatWait, isAnotherDay, isSoon, nextDepartures, steadyInterval } from '@/lib/schedule';
import { useSettings } from '@/lib/settings';
import { useStopNames } from '@/lib/stop-names';
import { useBusAlarm } from '@/lib/use-bus-alarm';
import { useNow } from '@/lib/use-now';

/** One bus, readable from across the kitchen. The screen stays on. */
export default function Counter() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const { stopId, routeId, headsign } = useLocalSearchParams<Bus>();
  const bus = { stopId, routeId, headsign };
  const theme = useTheme();
  const { t } = useI18n();
  const now = useNow(1000);
  const { width, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const height = windowHeight - BAR_HEIGHT;
  const { nicknameOf } = useStopNames();
  const { settings } = useSettings();
  const { observations, add: addObservation, remove: removeObservation } = useObservations();
  const [message, setMessage] = useState<string | null>(null);
  const [noted, setNoted] = useState<{ text: string; at: number } | null>(null);

  const times = nextDepartures(network, stopId, now, { bus, perDirection: 5, horizonMinutes: 20 * 60 }).map((d) => d.at);
  const { alarm, set, clear } = useBusAlarm(bus, times, now);
  const route = getRoute(routeId);
  const stop = getStop(stopId);
  if (!route || !stop) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top + Spacing.md }]}>
        <NotFound text={t.stopNotFound} />
      </View>
    );
  }

  const color = times[0] && isSoon(times[0], now) ? theme.soon : undefined;
  const after = thenText(times, now, t);
  const interval = steadyInterval(times);
  const wide = width > height;
  const big = Math.min(width, height) >= TABLET_WIDTH;
  const [figure, minutes] = times[0] ? formatWait(times[0], now, t.now).split(' ') : ['–'];
  const unit = times[0] && isAnotherDay(times[0], now) ? t.tomorrow : minutes;
  // "08:05" is wider than "12": keep both inside the screen.
  const room = wide ? width * 0.5 : width - Spacing.lg * 2;
  // On its side, what the header leaves has to fit the unit too.
  const tall = wide ? (height - insets.top - insets.bottom - (big ? 180 : 116)) * 0.75 : height * 0.34;
  const figureSize = Math.floor(Math.min(tall, room / (Math.max(figure.length, 2) * 0.62)));

  // Only when a bus is due around now, and not right after noting one.
  const canNote = delayNow(network, stopId, bus, now) !== null && !(noted && now.getTime() - noted.at < 2 * 60000);
  const stats = punctuality(observations, routeId, headsign, now);

  const toggleAlarm = async () => {
    setMessage(null);
    if (alarm) return clear(alarm);
    const done = await set();
    if (done && !done.closedToo) setMessage(t.alarmOnlyOpen);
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
  const info = (
    <View style={styles.info}>
      {times.length === 0 ? <Txt muted>{t.noBuses}</Txt> : null}
      {after ? <Txt size={big ? 28 : 'heading'}>{after}</Txt> : null}
      {interval ? <Txt muted>{t.every(interval)}</Txt> : null}
      {stats.samples > 0 ? <Txt muted>{punctualityText(stats, t) ?? t.learning(stats.samples, MIN_SAMPLES)}</Txt> : null}
      <View style={styles.actions}>
        {alarm ? (
          <Txt weight="medium">{t.alarmAt(clockOf(new Date(ringsAt(alarm))), clockOf(new Date(alarm.departs)))}</Txt>
        ) : (
          <AlarmStepper />
        )}
        <Button
          icon={alarm ? 'bellOn' : 'bell'}
          label={alarm ? t.cancelAlarm : t.remindMe(settings.alarmMinutes)}
          kind={alarm ? 'outline' : 'solid'}
          onPress={toggleAlarm}
        />
        {message ? <Txt accessibilityLiveRegion="polite">{message}</Txt> : null}
      </View>
      {canNote ? <Button label={t.justPassed} kind="outline" onPress={justPassed} /> : null}
      {noted && now.getTime() - noted.at < 2 * 60000 ? (
        <View style={styles.noted}>
          <Txt style={styles.names} accessibilityLiveRegion="polite">
            {noted.text}
          </Txt>
          <Button label={t.undo} kind="outline" onPress={undo} />
        </View>
      ) : null}
      <Txt size="small" muted>
        {t.scheduled}
      </Txt>
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={styles.top}>
        <LineBadge route={route} large size={big ? 56 : undefined} />
        <View style={styles.names}>
          <Txt size={big ? 40 : 'heading'} weight="semibold" numberOfLines={2}>
            {t.fromStop(nicknameOf(stop.name) ?? stop.name)}
          </Txt>
          {nicknameOf(stop.name) ? (
            <Txt size={big ? 24 : 'body'} muted numberOfLines={1}>
              {t.stopNamed(stop.name)}
            </Txt>
          ) : null}
          <Txt size={big ? 24 : 'body'} weight="medium" numberOfLines={1}>
            {t.towards(headsign)}
          </Txt>
        </View>
        {times[0] && isAffected(notices, times[0], route.shortName) ? <AffectedSign size={big ? 32 : 24} /> : null}
        <IconButton name="close" label={t.close} onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as Href))} />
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
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingLeft: Spacing.lg, paddingRight: Spacing.sm, paddingVertical: Spacing.md },
  names: { flex: 1 },
  body: { flexGrow: 1, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg, justifyContent: 'space-between', gap: Spacing.md },
  wide: { flex: 1, flexDirection: 'row' },
  side: { flexGrow: 0, flexShrink: 0, width: '42%' },
  sideBody: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  count: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  figure: { fontVariant: ['tabular-nums'] },
  info: { gap: Spacing.sm },
  noted: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  actions: { gap: Spacing.sm, marginVertical: Spacing.sm },
});
