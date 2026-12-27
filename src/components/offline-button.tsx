import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Motion } from '@/constants/motion';
import { Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { dayAndTimeOf } from '@/i18n/dates';
import { useOffline } from '@/lib/connection';
import { useLiveNotices } from '@/lib/live-notices';

import { Button, IconButton } from './button';
import { Icon } from './icon';
import { Txt } from './text';

function Part({ title, works, items }: { title: string; works: boolean; items: string[] }) {
  const theme = useTheme();
  return (
    <View style={styles.part}>
      <Txt size="small" weight="semibold" muted accessibilityRole="header">
        {title}
      </Txt>
      {items.map((item) => (
        <View key={item} style={styles.item}>
          <View style={styles.mark}>
            <Icon name={works ? 'check' : 'close'} size={18} color={works ? theme.accent : theme.warning} />
          </View>
          <Txt style={styles.text}>{item}</Txt>
        </View>
      ))}
    </View>
  );
}

/** Only there without a connection. It opens a window with what works and what does not. */
export function OfflineButton() {
  const theme = useTheme();
  const { language, t } = useI18n();
  const offline = useOffline();
  const { checkedAt } = useLiveNotices();
  const [open, setOpen] = useState(false);
  // The connection is back: there is nothing to explain, now or the next time.
  if (open && !offline) setOpen(false);
  const close = () => setOpen(false);
  return (
    <>
      {offline ? (
        <Animated.View entering={Motion.contentIn}>
          <IconButton name="offline" label={t.offline.button} color={theme.warning} onPress={() => setOpen(true)} />
        </Animated.View>
      ) : null}
      <Modal visible={open} transparent animationType="fade" onRequestClose={close} supportedOrientations={['portrait', 'landscape']}>
        <View style={styles.screen}>
          <Pressable style={styles.shade} onPress={close} accessibilityRole="button" accessibilityLabel={t.close} />
          <View style={[styles.card, { backgroundColor: theme.background }]}>
            <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.content}>
              <View style={styles.heading}>
                <Icon name="offline" color={theme.warning} />
                <Txt size="heading" weight="semibold" accessibilityRole="header" style={styles.text}>
                  {t.offline.title}
                </Txt>
              </View>
              <Part title={t.offline.works} works items={t.offline.working} />
              <Part
                title={t.offline.limited}
                works={false}
                items={[checkedAt ? t.offline.noticesSince(...dayAndTimeOf(checkedAt, language)) : t.offline.noNotices, ...t.offline.missing]}
              />
              <Txt size="small" muted>
                {t.offline.back}
              </Txt>
              <Button label={t.offline.ok} onPress={close} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: Spacing.lg },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.6)' },
  card: { width: '100%', maxWidth: 420, maxHeight: '100%', alignSelf: 'center', borderRadius: 20, overflow: 'hidden' },
  content: { padding: Spacing.lg, gap: Spacing.md },
  heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  part: { gap: Spacing.sm },
  item: { flexDirection: 'row', gap: Spacing.sm },
  mark: { height: 22, justifyContent: 'center' },
  text: { flex: 1 },
});
