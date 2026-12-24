import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AffectedSign } from '@/components/affected';
import { BusMap } from '@/components/bus-map';
import { Button } from '@/components/button';
import { DayPicker } from '@/components/day-picker';
import { LineBadge } from '@/components/line-badge';
import { StopLegend } from '@/components/stop-mark';
import { NotFound } from '@/components/not-found';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { getRoute, getStop, network } from '@/data';
import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { directionsForDay } from '@/lib/lines';
import { effectsOn } from '@/lib/notices';
import { formatClock } from '@/lib/schedule';
import { addDays, toGtfsDate } from '@/lib/service-day';
import { useStopNames } from '@/lib/stop-names';
import { useNow } from '@/lib/use-now';

/** Two weeks, the same as the notices ahead. */
const DAYS = 14;

export default function LineScreen() {
  const { id, headsign, day: startDay } = useLocalSearchParams<{ id: string; headsign?: string; day?: string }>();
  const theme = useTheme();
  const { t } = useI18n();
  const now = useNow();
  const { nameOf, officialUnder } = useStopNames();
  const route = getRoute(id);
  const today = toGtfsDate(now);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(now, i));
  const [picked, setPicked] = useState(startDay ?? today);
  // Left open past midnight, the day picked may be over.
  const date = days.find((d) => toGtfsDate(d) === picked) ?? now;
  const day = toGtfsDate(date);
  const isToday = day === today;
  const directions = directionsForDay(network, id, date);
  const [selected, setSelected] = useState(headsign);
  const [showPast, setShowPast] = useState(false);

  if (!route || directions.length === 0) {
    return <NotFound text={t.lineNotFound} />;
  }

  const direction = directions.find((d) => d.headsign === selected) ?? directions[0];
  const pattern = direction.main;
  const stops = pattern.stopIds.map(getStop).filter((s) => s !== undefined);
  const path = pattern.shape.length > 1 ? pattern.shape : stops.map((s): [number, number] => [s.lat, s.lon]);
  const nowSeconds = isToday ? now.getHours() * 3600 + now.getMinutes() * 60 : 0;
  const effects = effectsOn(notices, day, [route.shortName]);
  const all = direction.origins.flatMap((o) => o.times);
  const upcoming = all.filter((time) => time >= nowSeconds).length;
  const gone = all.length - upcoming;
  const shown = direction.origins.map((o) => (showPast ? o : { ...o, times: o.times.filter((time) => time >= nowSeconds) })).filter((o) => o.times.length > 0);

  return (
    <Page>
      <Stack.Screen options={{ title: t.lineNamed(route.shortName) }} />
      <View style={styles.header}>
        <LineBadge route={route} large />
        <Txt size="heading" weight="semibold" style={styles.fill}>
          {route.longName}
        </Txt>
      </View>
      <DayPicker days={days} line={route.shortName} selected={day} onSelect={setPicked} />
      {directions.length > 1 ? (
        <View style={styles.section}>
          {directions.map((d) => (
            <Button key={d.headsign} kind="outline" label={t.towards(d.headsign)} selected={d === direction} onPress={() => setSelected(d.headsign)} />
          ))}
        </View>
      ) : null}
      {effects.length > 0 ? (
        <View style={styles.effect}>
          <AffectedSign />
          <Txt weight="medium" style={styles.fill}>
            {effects.some((e) => e.effect.holiday) ? t.holidayTimetable : t.affected}
          </Txt>
        </View>
      ) : null}
      {direction.origins.length === 0 ? <Txt muted>{isToday ? t.noServiceToday : t.noServiceThatDay}</Txt> : null}
      {upcoming === 0 && gone > 0 ? <Txt muted>{t.noMoreToday}</Txt> : null}
      {shown.map(({ stopId, times }) => (
        <View key={stopId} style={styles.section}>
          <Txt size="heading" weight="semibold">
            {(isToday ? t.departuresToday : t.departuresOn)(nameOf(getStop(stopId)?.name ?? ''))}
          </Txt>
          <View style={styles.times}>
            {times.map((time, i) => (
              <Txt key={`${time}-${i}`} muted={time < nowSeconds} style={styles.time}>
                {formatClock(time)}
              </Txt>
            ))}
          </View>
        </View>
      ))}
      {gone > 0 && !showPast ? <Button kind="outline" label={t.showPast} onPress={() => setShowPast(true)} /> : null}
      <Txt size="small" muted>
        {t.scheduled}
      </Txt>
      <BusMap
        style={styles.map}
        stops={stops}
        line={{ path, color: route.color }}
        label={t.lineMap(route.shortName)}
        onOpenStop={(stopId) => router.push({ pathname: '/parada/[id]', params: { id: stopId } })}
      />
      <StopLegend />
      <View>
        <Txt size="heading" weight="semibold">
          {t.stops}
        </Txt>
        {direction.hasVariants ? <Txt muted>{t.mainRoute}</Txt> : null}
        {stops.map((s, i) => (
          <Pressable
            key={`${s.id}-${i}`}
            onPress={() => router.push({ pathname: '/parada/[id]', params: { id: s.id } })}
            accessibilityRole="button"
            accessibilityLabel={t.stopNamed(nameOf(s.name))}
            style={({ pressed }) => [styles.stop, { borderBottomColor: theme.border, opacity: pressed ? 0.6 : 1 }]}>
            <Txt>{nameOf(s.name)}</Txt>
            {officialUnder(s.name) ? (
              <Txt size="small" muted>
                {s.name}
              </Txt>
            ) : null}
          </Pressable>
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  fill: { flex: 1 },
  map: { height: 280, borderRadius: 12, overflow: 'hidden' },
  effect: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  section: { gap: Spacing.sm },
  times: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.md, rowGap: Spacing.sm },
  time: { minWidth: 52, fontVariant: ['tabular-nums'] },
  stop: { minHeight: 52, justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
});
