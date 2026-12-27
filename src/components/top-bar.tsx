import { type Href, router, useFocusEffect, useGlobalSearchParams, useIsPreview, usePathname } from 'expo-router';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_WIDTH, Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';
import type { Strings } from '@/i18n/strings';
import { useUnseenNotices } from '@/lib/seen-notices';

import { IconButton } from './button';
import { TABS } from './bottom-bar';
import type { IconName } from './icon';
import { OfflineButton } from './offline-button';
import { Txt } from './text';

/** Without the space for the system bar over it. */
export const TOP_HEIGHT = 52;

type Heading = { title: string; action?: { icon: IconName; label: string; onPress: () => void } };

/** What the screen in front says of itself. */
let current: Heading | null = null;
const listeners = new Set<() => void>();
const change = (next: Heading | null) => {
  current = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const get = () => current;

/**
 * Whether the tabs are already coming back into sight. Dragging a screen away tells the
 * path only once it is all gone: waiting for that, the title would come late.
 */
let tabsComing = false;
export const setTabsComing = (coming: boolean) => {
  tabsComing = coming;
  listeners.forEach((listener) => listener());
};
const getTabsComing = () => tabsComing;

/** Whether a tab is in sight, or about to be, and which one was the last. */
export function useTab() {
  const path = usePathname();
  const coming = useSyncExternalStore(subscribe, getTabsComing, getTabsComing);
  const here = TABS.find(({ href }) => href === path)?.href;
  const [tab, setTab] = useState(here ?? '/');
  if (here && here !== tab) setTab(here);
  return { onTab: here !== undefined || coming, tab: here ?? tab };
}

/** Puts a title, and maybe a button, on the bar while the screen is in front. */
export function ScreenHeading({ title, icon, label, onPress }: { title: string; icon?: IconName; label?: string; onPress?: () => void }) {
  const preview = useIsPreview();
  useFocusEffect(
    useCallback(() => {
      if (preview) return;
      const mine: Heading = { title, action: icon && label && onPress ? { icon, label, onPress } : undefined };
      change(mine);
      return () => {
        // The next screen may have put its own already.
        if (current === mine) change(null);
      };
    }, [preview, title, icon, label, onPress]),
  );
  return null;
}

const TITLES: [string, keyof Strings][] = [
  ['/parada/', 'stop'],
  ['/linia/', 'line'],
  ['/trajecte/', 'journey'],
  ['/configuracio', 'settings'],
  ['/incidencies', 'back'],
];

/** The same bar over every screen: it stays still while the screens change under it. */
export function TopBar() {
  const theme = useTheme();
  const { t } = useI18n();
  const { top, left, right } = useSafeAreaInsets();
  const path = usePathname();
  // The counter of a favourite leads nowhere else: the tab, just below, is the way back.
  const { favourite } = useGlobalSearchParams<{ favourite?: string }>();
  const heading = useSyncExternalStore(subscribe, get, get);
  const { onTab } = useTab();
  const pending = useUnseenNotices().unseen.length > 0;
  const arrived = TABS.some(({ href }) => href === path);
  useEffect(() => {
    if (arrived) setTabsComing(false);
  }, [arrived]);
  const name = TITLES.find(([start]) => path.startsWith(start))?.[1];
  const title = heading?.title ?? (name ? (t[name] as string) : 'Bus Girona');

  // Opened from a link there is no screen to go back to.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/' as Href));

  return (
    <View style={{ paddingTop: top, paddingLeft: left, paddingRight: right, backgroundColor: theme.background }}>
      <View style={[styles.bar, { paddingLeft: onTab || favourite ? Spacing.lg : Spacing.xs }]}>
        {onTab ? (
          <>
            {/* The place of the bus (`TravellingBus`), which is the title for whoever sees it. */}
            <View style={styles.logo}>
              {path === '/' ? (
                <View style={styles.home} accessible accessibilityRole="header" accessibilityLabel="Bus Girona" />
              ) : (
                <Pressable style={styles.home} onPress={() => router.dismissTo('/' as Href)} accessibilityRole="button" accessibilityLabel={`Bus Girona. ${t.favourites}`} />
              )}
            </View>
            <OfflineButton />
            <IconButton name="notice" label={pending ? t.noticesPending : t.notices} badge={pending} onPress={() => router.push('/incidencies')} />
            <IconButton name="settings" label={t.settings} onPress={() => router.push('/configuracio')} />
          </>
        ) : (
          <>
            {favourite ? null : <IconButton name="back" label={t.back} onPress={goBack} />}
            {title === t.back ? (
              // The word is part of the arrow, which already says it to screen readers.
              <Pressable onPress={goBack} accessible={false} tabIndex={-1} aria-hidden style={styles.backWord}>
                <Txt size="heading" weight="semibold">
                  {title}
                </Txt>
              </Pressable>
            ) : (
              <Txt size="heading" weight="semibold" numberOfLines={1} style={styles.title} accessibilityRole="header">
                {title}
              </Txt>
            )}
            {heading?.action ? <IconButton name={heading.action.icon} label={heading.action.label} onPress={heading.action.onPress} /> : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: TOP_HEIGHT, flexDirection: 'row', alignItems: 'center', paddingRight: Spacing.sm, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  title: { flex: 1 },
  logo: { flex: 1, alignSelf: 'stretch' },
  // Under the bus, and a little wider.
  home: { height: '100%', width: 64, marginLeft: -Spacing.sm },
  backWord: { minHeight: 44, justifyContent: 'center', paddingRight: Spacing.md },
});
