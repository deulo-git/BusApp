import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_WIDTH, Spacing, useTheme } from '@/constants/theme';
import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { useLiveNotices } from '@/lib/live-notices';
import { currentNotices } from '@/lib/notices';

import { IconButton } from './button';
import { Txt } from './text';

/** Top of the three tabs: name, notices, search and settings. */
export function TabHeader() {
  const theme = useTheme();
  const { t } = useI18n();
  const { top } = useSafeAreaInsets();
  const { fresh } = useLiveNotices();
  const pending = fresh.length > 0 || currentNotices(notices, new Date()).length > 0;
  return (
    <View style={{ paddingTop: top + Spacing.sm, backgroundColor: theme.background }}>
      <View style={styles.header}>
      <Txt size="title" weight="semibold" style={styles.name} accessibilityRole="header">
        Bus Girona
      </Txt>
      <IconButton name="notice" label={pending ? t.noticesPending : t.notices} badge={pending} onPress={() => router.push('/incidencies')} />
      <IconButton name="search" label={t.searchStopOrLine} onPress={() => router.push('/cerca')} />
      <IconButton name="settings" label={t.settings} onPress={() => router.push('/configuracio')} />
      </View>
    </View>
  );
}

/** Scrolling content with the app margins, centred on tablets. */
export function Page({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      // It only moves when there is more to see.
      alwaysBounceVertical={false}
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.page, { paddingBottom: bottom + Spacing.md }]}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: Spacing.lg, paddingRight: Spacing.sm, paddingBottom: Spacing.sm, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  name: { flex: 1 },
  page: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, gap: Spacing.md, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
