import { type Href, router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_WIDTH, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { Icon } from './icon';
import { Txt } from './text';

/** Without the space for the system bar under it. */
export const BAR_HEIGHT = 64;

export const TABS = [
  { href: '/', icon: 'star', label: 'favourites' },
  { href: '/trajectes', icon: 'route', label: 'journeys' },
  { href: '/aprop', icon: 'pin', label: 'nearby' },
] as const;

/** Android lifts the bar over the keyboard, where it would only cover the results. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subs = [Keyboard.addListener('keyboardDidShow', () => setOpen(true)), Keyboard.addListener('keyboardDidHide', () => setOpen(false))];
    return () => subs.forEach((s) => s.remove());
  }, []);
  return open;
}

/** The three tabs, under every screen and not only their own. The one the rider came from stays lit. */
export function BottomBar() {
  const theme = useTheme();
  const { t } = useI18n();
  const { bottom } = useSafeAreaInsets();
  const still = useReducedMotion();
  const path = usePathname();
  const typing = useKeyboardOpen();
  const [last, setLast] = useState<string>('/');
  const here = TABS.find((tab) => tab.href === path)?.href ?? (path.startsWith('/trajecte/') ? '/trajectes' : last);
  if (here !== last) setLast(here);
  if (typing) return null;

  return (
    <View style={[styles.bar, { height: BAR_HEIGHT + bottom, paddingBottom: bottom, backgroundColor: theme.background, borderTopColor: theme.border }]} accessibilityRole="tablist">
      <View style={styles.tabs}>
        {TABS.map(({ href, icon, label }) => {
          const on = href === here;
          const color = on ? theme.accent : theme.textSecondary;
          return (
            <Pressable
              key={href}
              accessibilityRole="tab"
              accessibilityLabel={t[label]}
              accessibilityState={{ selected: on }}
              aria-selected={on}
              onPress={() => {
                // Also closes whatever was open on top of the tabs.
                if (path !== href) router.dismissTo(href as Href);
              }}
              style={styles.tab}>
              {({ pressed }) => (
                <>
                  <Animated.View
                    style={[
                      styles.pill,
                      still ? null : MOVE,
                      { backgroundColor: on ? theme.tint : theme.background, transform: [{ scale: still ? 1 : pressed ? 0.88 : on ? 1.06 : 1 }] },
                    ]}>
                    <Icon name={icon} color={color} />
                  </Animated.View>
                  <Txt size="small" weight="medium" color={color} numberOfLines={1}>
                    {t[label]}
                  </Txt>
                </>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const MOVE = { transitionProperty: ['transform', 'backgroundColor'] as ('transform' | 'backgroundColor')[], transitionDuration: '200ms' as const };

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth },
  tabs: { flex: 1, flexDirection: 'row', width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pill: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
