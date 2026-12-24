import { router } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { effectsOn } from '@/lib/notices';
import { useSeenNotices } from '@/lib/seen-notices';
import { toGtfsDate } from '@/lib/service-day';
import { useNow } from '@/lib/use-now';

import { Button } from './button';
import { Icon } from './icon';
import { Txt } from './text';

/**
 * Once a day, says what changes today. A plain view and not a Modal: on iOS the
 * alarm could not open over one.
 */
export function NoticePopup() {
  const theme = useTheme();
  const { language, t } = useI18n();
  const now = useNow();
  const { seen, loaded, markSeen } = useSeenNotices();
  const today = toGtfsDate(now);
  const effects = effectsOn(notices, today);
  const keys = effects.map(({ notice }) => `${notice.id}|${today}`);
  const open = loaded && keys.some((key) => !seen.includes(key));

  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      markSeen(keys);
      return true;
    });
    return () => back.remove();
  });

  if (!open) return null;
  const close = () => markSeen(keys);
  return (
    <View style={styles.shade} accessibilityViewIsModal>
      <View style={[styles.box, { backgroundColor: theme.background }]} accessibilityRole="alert">
        <Icon name="notice" size={36} color={theme.warning} />
        {effects.map(({ notice, effect }) => (
          <View key={notice.id} style={styles.texts}>
            <Txt size="title" weight="semibold">
              {t.mayAffect(notice.title[language])}
            </Txt>
            <Txt>{`${t.today}: ${effect.text[language]}`}</Txt>
          </View>
        ))}
        <Button label={t.understood} onPress={close} />
        <Button
          label={t.seeNotices}
          kind="outline"
          onPress={() => {
            close();
            router.push('/incidencies');
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  box: { width: '100%', maxWidth: 420, borderRadius: 20, padding: Spacing.lg, gap: Spacing.md },
  texts: { gap: Spacing.sm },
});
