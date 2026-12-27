import { type Href, router, usePathname } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_WIDTH, Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { useUnseenNotices } from '@/lib/seen-notices';

import { IconButton } from './button';
import { TABS } from './bottom-bar';
import { OfflineButton } from './offline-button';
import { Txt } from './text';

/** Without the space for the system bar over it. */
export const TOP_HEIGHT = 52;

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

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

/** The same bar over every screen: it stays still while the screens change under it. */
export function TopBar() {
  const theme = useTheme();
  const { t } = useI18n();
  const { top, left, right } = useSafeAreaInsets();
  const path = usePathname();
  const { onTab } = useTab();
  const pending = useUnseenNotices().unseen.length > 0;
  const arrived = TABS.some(({ href }) => href === path);
  useEffect(() => {
    if (arrived) setTabsComing(false);
  }, [arrived]);

  // Opened from a link there is no screen to go back to.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/' as Href));

  return (
    <View style={{ paddingTop: top, paddingLeft: left, paddingRight: right, backgroundColor: theme.background }}>
      <View style={[styles.bar, { paddingLeft: onTab ? Spacing.lg : Spacing.xs }]}>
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
            <IconButton name="back" label={t.back} onPress={goBack} />
            {/* The word is part of the arrow, which already says it to screen readers. The name of the screen is on its page. */}
            <Pressable onPress={goBack} accessible={false} tabIndex={-1} aria-hidden style={styles.backWord}>
              <Txt size="heading" weight="semibold">
                {t.back}
              </Txt>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: TOP_HEIGHT, flexDirection: 'row', alignItems: 'center', paddingRight: Spacing.sm, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  logo: { flex: 1, alignSelf: 'stretch' },
  // Under the bus, and a little wider.
  home: { height: '100%', width: 64, marginLeft: -Spacing.sm },
  backWord: { minHeight: 44, justifyContent: 'center', paddingRight: Spacing.md },
});
