import { useKeepAwake } from 'expo-keep-awake';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Affected } from '@/components/affected';
import { Button, IconButton } from '@/components/button';
import { LineBadge } from '@/components/line-badge';
import { AlarmStepper } from '@/components/stepper';
import { Txt } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { getRoute, getStop, network } from '@/data';
import { useI18n } from '@/i18n';
import { punctualityText } from '@/i18n/punctuality';
import { ringsAt, useAlarms } from '@/lib/alarms';
import { type Bus, sameBus } from '@/lib/favorites';
import { useObservations } from '@/lib/observations';
import { MIN_SAMPLES, delayNow, punctuality } from '@/lib/punctuality';
import { clockOf, formatWait, isAnotherDay, nextDepartures, steadyInterval } from '@/lib/schedule';
import { useSettings } from '@/lib/settings';
import { useStopNames } from '@/lib/stop-names';
import { useNow } from '@/lib/use-now';

/** One bus, readable from across the kitchen. The screen stays on. */
export default function Counter() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const { stopId, routeId, headsign } = useLocalSearchParams<Bus>();
  const bus = { stopId, routeId, headsign };
  const theme = useTheme();
  const { t } = useI18n();
  const now = useNow(1000);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { nameOf } = useStopNames();
  const { settings } = useSettings();
  const { alarms, add: addAlarm, remove: removeAlarm } = useAlarms();
  const { observations, add: addObservation } = useObservations();
  const [message, setMessage] = useState<string | null>(null);

  const route = getRoute(routeId);
  const stop = getStop(stopId);
  if (!route || !stop) return null;

  const times = nextDepartures(network, stopId, now, { bus, perDirection: 5, horizonMinutes: 20 * 60 }).map((d) => d.at);
  const interval = steadyInterval(times);
  const wide = width > height;
  const [figure, minutes] = times[0] ? formatWait(times[0], now, t.now).split(' ') : ['–'];
  const unit = times[0] && isAnotherDay(times[0], now) ? t.tomorrow : minutes;
  // "08:05" is wider than "12": keep both inside the screen.
  const room = wide ? width * 0.5 : width - Spacing.lg * 2;
  const figureSize = Math.floor(Math.min(height * (wide ? 0.6 : 0.34), room / (Math.max(figure.length, 2) * 0.62)));

  const stats = punctuality(observations, routeId, headsign, now);
  const alarm = alarms.find((a) => sameBus(a, bus) && ringsAt(a) > now.getTime());
  const target = times.find((at) => at.getTime() - settings.alarmMinutes * 60000 > now.getTime());

  const toggleAlarm = async () => {
    setMessage(null);
    if (alarm) return removeAlarm(alarm);
    if (!target) return;
    const text = { title: t.alarmTitle(route.shortName), body: t.alarmBody(settings.alarmMinutes, nameOf(stop.name)) };
    const closedToo = await addAlarm({ ...bus, departs: target.getTime(), minutes: settings.alarmMinutes }, text, settings.alarmSound);
    if (!closedToo) setMessage(t.alarmOnlyOpen);
  };
  const justPassed = () => {
    const at = new Date();
    const delaySeconds = delayNow(network, stopId, bus, at);
    if (delaySeconds === null) return setMessage(t.notNoted);
    addObservation({ routeId, headsign, delaySeconds, at: at.getTime() });
    setMessage(t.noted(Math.round(delaySeconds / 60)));
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={styles.top}>
        <LineBadge route={route} large />
        <View style={styles.names}>
          <Txt size="heading" weight="semibold" numberOfLines={2}>
            {headsign}
          </Txt>
          <Txt muted numberOfLines={1}>
            {nameOf(stop.name)}
          </Txt>
        </View>
        <IconButton name="close" label={t.close} onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as Href))} />
      </View>
      <ScrollView contentContainerStyle={[styles.body, wide && styles.wide]}>
        <View style={styles.count} accessible accessibilityLabel={`${figure} ${unit ?? ''}`} accessibilityRole="timer">
          <Txt size={figureSize} weight="semibold" allowFontScaling={false} numberOfLines={1} style={[styles.figure, { lineHeight: Math.round(figureSize * 1.05) }]}>
            {figure}
          </Txt>
          {unit ? (
            <Txt size={Math.max(24, Math.floor(figureSize * 0.18))} weight="medium" muted allowFontScaling={false}>
              {unit}
            </Txt>
          ) : null}
        </View>
        <View style={[styles.info, wide && styles.infoWide]}>
          <Affected days={[times[0] ?? now]} lines={[route.shortName]} />
          {times.length === 0 ? <Txt muted>{t.noBuses}</Txt> : null}
          {times.length > 1 ? <Txt size="heading">{t.thenAt(times.slice(1, 3).map(clockOf))}</Txt> : null}
          {interval ? <Txt muted>{t.every(interval)}</Txt> : null}
          <Txt muted>{punctualityText(stats, t) ?? t.learning(stats.samples, MIN_SAMPLES)}</Txt>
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
            <Button label={t.justPassed} kind="outline" onPress={justPassed} />
            {message ? <Txt accessibilityLiveRegion="polite">{message}</Txt> : null}
          </View>
          <Txt size="small" muted>
            {t.scheduled}
          </Txt>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingLeft: Spacing.lg, paddingRight: Spacing.sm, paddingVertical: Spacing.sm },
  names: { flex: 1 },
  body: { flexGrow: 1, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg, justifyContent: 'space-between', gap: Spacing.md },
  wide: { flexDirection: 'row', alignItems: 'center' },
  count: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  figure: { fontVariant: ['tabular-nums'] },
  info: { gap: Spacing.sm },
  infoWide: { width: '42%' },
  actions: { gap: Spacing.sm, marginVertical: Spacing.sm },
});
