import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { ALARM_MINUTES, useSettings } from '@/lib/settings';

import { IconButton } from './button';
import { Txt } from './text';

/** Minutes of warning before the bus. With `children`, the buttons go around it and it has to say the minutes itself. */
export function AlarmStepper({ children }: { children?: ReactNode }) {
  const theme = useTheme();
  const { t } = useI18n();
  const { settings, update } = useSettings();
  const step = (by: number) => {
    const next = ALARM_MINUTES[ALARM_MINUTES.indexOf(settings.alarmMinutes) + by];
    if (next) update({ alarmMinutes: next });
  };
  if (children) {
    const round = [styles.round, { borderColor: theme.control, backgroundColor: theme.card }];
    return (
      <View style={styles.around}>
        <View style={round}>
          <IconButton name="remove" label={t.less} onPress={() => step(-1)} />
        </View>
        <View style={styles.middle} accessibilityLiveRegion="polite">
          {children}
        </View>
        <View style={round}>
          <IconButton name="add" label={t.more} onPress={() => step(1)} />
        </View>
      </View>
    );
  }
  return (
    <View style={styles.row}>
      <IconButton name="remove" label={t.less} onPress={() => step(-1)} />
      <Txt weight="semibold" style={styles.value} accessibilityLiveRegion="polite">
        {settings.alarmMinutes} {t.minutes}
      </Txt>
      <IconButton name="add" label={t.more} onPress={() => step(1)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  around: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  round: { borderRadius: 23, borderWidth: 1 },
  middle: { flex: 1 },
  value: { minWidth: 64, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
