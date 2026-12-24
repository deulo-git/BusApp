import { StyleSheet, View } from 'react-native';

import { useI18n } from '@/i18n';
import { ALARM_MINUTES, useSettings } from '@/lib/settings';

import { IconButton } from './button';
import { Txt } from './text';

/** Minutes of warning before the bus. Shared by the settings and the full screen countdown. */
export function AlarmStepper() {
  const { t } = useI18n();
  const { settings, update } = useSettings();
  const step = (by: number) => {
    const next = ALARM_MINUTES[ALARM_MINUTES.indexOf(settings.alarmMinutes) + by];
    if (next) update({ alarmMinutes: next });
  };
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
  value: { minWidth: 64, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
