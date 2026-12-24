import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Affected } from '@/components/affected';
import { BusMap } from '@/components/bus-map';
import { Button } from '@/components/button';
import { LineBadge } from '@/components/line-badge';
import { NotFound } from '@/components/not-found';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { getRoute, getStop, network } from '@/data';
import { useI18n } from '@/i18n';
import { directionsForDay } from '@/lib/lines';
import { formatClock } from '@/lib/schedule';
import { useStopNames } from '@/lib/stop-names';
import { useNow } from '@/lib/use-now';

export default function LineScreen() {
  const { id, headsign } = useLocalSearchParams<{ id: string; headsign?: string }>();
  const theme = useTheme();
  const { t } = useI18n();
  const now = useNow();
  const { nameOf, officialUnder } = useStopNames();
  const route = getRoute(id);
  const directions = directionsForDay(network, id, now);
  const [selected, setSelected] = useState(headsign);
  const [showPast, setShowPast] = useState(false);

  if (!route || directions.length === 0) {
    return <NotFound text={t.lineNotFound} />;
  }

  const direction = directions.find((d) => d.headsign === selected) ?? directions[0];
  const pattern = direction.main;
  const stops = pattern.stopIds.map(getStop).filter((s) => s !== undefined);
  const path = pattern.shape.length > 1 ? pattern.shape : stops.map((s): [number, number] => [s.lat, s.lon]);
  const nowSeconds = now.getHours() * 3600 + now.getMinutes() * 60;
  const all = direction.origins.flatMap((o) => o.times);
  const upcoming = all.filter((time) => time >= nowSeconds).length;
  const gone = all.length - upcoming;
  const shown = direction.origins
    .map((o) => (showPast ? o : { ...o, times: o.times.filter((time) => time >= nowSeconds) }))
    .filter((o) => o.times.length > 0);

  return (
    <Page>
      <Stack.Screen options={{ title: t.lineNamed(route.shortName) }} />
      <View style={styles.header}>
        <LineBadge route={route} large />
        <Txt size="heading" weight="semibold" style={styles.fill}>
          {route.longName}
        </Txt>
      </View>
      {directions.length > 1 ? (
        <View style={styles.section}>
          {directions.map((d) => (
            <Button key={d.headsign} kind="outline" label={t.towards(d.headsign)} selected={d === direction} onPress={() => setSelected(d.headsign)} />
          ))}
        </View>
      ) : null}
      <Affected days={[now]} lines={[route.shortName]} />
      {direction.origins.length === 0 ? <Txt muted>{t.noServiceToday}</Txt> : null}
      {upcoming === 0 && gone > 0 ? <Txt muted>{t.noMoreToday}</Txt> : null}
      {shown.map(({ stopId, times }) => (
        <View key={stopId} style={styles.section}>
          <Txt size="heading" weight="semibold">
            {t.departuresToday(nameOf(getStop(stopId)?.name ?? ''))}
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
  section: { gap: Spacing.sm },
  times: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.md, rowGap: Spacing.sm },
  time: { minWidth: 52, fontVariant: ['tabular-nums'] },
  stop: { minHeight: 52, justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
});
