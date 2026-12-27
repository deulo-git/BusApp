import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_WIDTH, Spacing, useTheme } from '@/constants/theme';
import { network } from '@/data';
import { useI18n } from '@/i18n';
import { distanceMeters, formatDistance, nearestStops } from '@/lib/geo';
import { search } from '@/lib/search';
import type { Route, Stop } from '@/lib/types';
import { useStopNames } from '@/lib/stop-names';
import { useLocation } from '@/lib/use-location';
import { useNow } from '@/lib/use-now';

import { BusMap } from './bus-map';
import { LineBadge } from './line-badge';
import { PressCard } from './press-card';
import { RowIn } from './row-in';
import { SearchField, useTyping } from './search-field';
import { StopRow } from './stop-row';
import { TabSwipe } from './tab-swipe';
import { Txt } from './text';
import { ScreenHeading } from './top-bar';

const byName = [...network.stops].sort((a, b) => a.name.localeCompare(b.name, 'ca'));

type Item = { kind: 'route'; id: string; route: Route } | { kind: 'stop'; id: string; stop: Stop };

/** Stops and lines by name, each stop with how far it is and its next bus. `save`: only stops, to choose the one to keep; next comes its bus. */
export function SearchScreen({ save = false }: { save?: boolean }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { language, t } = useI18n();
  const now = useNow();
  const location = useLocation();
  const { nicknames } = useStopNames();
  const [query, setQuery] = useState('');
  const { typing, onFocus, onBlur } = useTyping(query);

  // Nothing typed yet: offer the stops around the user, on the map and in the list.
  const { routes, stops } = useMemo(() => {
    if (query.trim()) return search(network, query, nicknames);
    const near = location.status === 'ready' ? nearestStops(network.stops, location.lat, location.lon, { limit: 12, maxMeters: 1500 }) : [];
    return near.length > 0 ? { routes: [], stops: near } : { routes: network.routes, stops: save ? byName : [] };
  }, [query, location, nicknames, save]);
  // Why there are no stops around, above the lines shown instead.
  const nothingNear =
    query.trim() || location.status === 'loading' ? null : location.status !== 'ready' ? t.locationOff : routes.length > 0 ? t.noneNearby : null;
  const nearOf = (stop: Stop) =>
    location.status === 'ready'
      ? { distance: formatDistance(distanceMeters(location.lat, location.lon, stop.lat, stop.lon), language === 'en' ? '.' : ','), now }
      : undefined;
  const items: Item[] = [
    ...(save ? [] : routes).map((route) => ({ kind: 'route' as const, id: `r-${route.id}`, route })),
    ...stops.map((stop) => ({ kind: 'stop' as const, id: `s-${stop.id}`, stop })),
  ];

  const list = (
    <FlatList
      alwaysBounceVertical={false}
      // To the edge of the screen, so the scroll bar does not cover the line numbers.
      style={styles.list}
      contentContainerStyle={{ paddingRight: Spacing.lg, paddingBottom: bottom + Spacing.md }}
      data={items}
      keyExtractor={(item) => item.id}
      // The keyboard covers the tabs.
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={nothingNear ? <Txt muted>{nothingNear}</Txt> : undefined}
      ListEmptyComponent={query.trim() ? <Txt muted>{t.noResults(query)}</Txt> : undefined}
      renderItem={({ item, index }) =>
        item.kind === 'stop' ? (
          <StopRow index={index} stop={item.stop} near={nearOf(item.stop)} save={save} />
        ) : (
          <RowIn index={index}>
            <PressCard
              accessibilityRole="button"
              accessibilityLabel={`${t.lineNamed(item.route.shortName)}, ${item.route.longName}`}
              onPress={() => router.push({ pathname: '/linia/[id]', params: { id: item.route.id } })}
              style={[styles.row, { borderBottomColor: theme.border }]}>
              <LineBadge route={item.route} index={index} />
              <Txt style={styles.label}>{item.route.longName}</Txt>
            </PressCard>
          </RowIn>
        )
      }
    />
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      {save ? (
        <>
          <ScreenHeading title={t.addStop} />
          <Txt size="title" weight="semibold" accessibilityRole="header">
            {t.whichStop}
          </Txt>
        </>
      ) : null}
      <SearchField
        label={save ? t.searchStop : t.searchStopOrLine}
        placeholder={save ? t.searchStop : t.searchPlaceholder}
        value={query}
        onChangeText={setQuery}
        onFocus={onFocus}
        onBlur={onBlur}
      />
      {/* Smaller while the keyboard is open, so results stay visible. */}
      <BusMap
        style={[styles.map, { height: typing ? 140 : 260 }]}
        stops={stops.length > 0 || query.trim() ? stops : network.stops}
        label={t.searchMap}
        showUser={location.status === 'ready'}
        onOpenStop={(id) => router.push({ pathname: '/parada/[id]', params: save ? { id, save: '1' } : { id } })}
      />
      {save ? list : <TabSwipe tab="/cerca">{list}</TabSwipe>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, gap: Spacing.md, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  list: { marginRight: -Spacing.lg },
  map: { borderRadius: 12, overflow: 'hidden' },
  row: { minHeight: 64, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  label: { flex: 1 },
});
