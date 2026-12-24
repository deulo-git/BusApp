import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { getRoute, getStop } from '@/data';
import { useI18n } from '@/i18n';
import { type Alarm, ringsAt, useAlarms } from '@/lib/alarms';
import { minutesUntil } from '@/lib/schedule';
import { useSettings } from '@/lib/settings';
import { useStopNames } from '@/lib/stop-names';

import { Button } from './button';
import { LineBadge } from './line-badge';
import { Txt } from './text';

const SOUND = require('../../assets/sounds/alarm.wav');
const MAX_RING_MS = 60 * 1000;

/** Plays the alarm sound, looping unless `once`. Returns how to stop it. */
export function playAlarm(once = false): () => void {
  setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  const player = createAudioPlayer(SOUND);
  player.loop = !once;
  player.play();
  let released = false;
  const stop = () => {
    if (released) return;
    released = true;
    player.pause();
    player.release();
  };
  setTimeout(stop, once ? 3000 : MAX_RING_MS);
  return stop;
}

/** Rings the alarms while the app is open, over any screen. */
export function AlarmHost() {
  const theme = useTheme();
  const { t } = useI18n();
  const { alarms, remove } = useAlarms();
  const { nameOf } = useStopNames();
  const { settings } = useSettings();
  const [ringing, setRinging] = useState<Alarm | null>(null);

  useEffect(() => {
    if (alarms.length === 0) return;
    const check = () => {
      const now = Date.now();
      for (const alarm of alarms) {
        const late = now - ringsAt(alarm);
        if (late < 0) continue;
        // Older than a minute: the system notification already rang with the app closed.
        if (late < MAX_RING_MS) setRinging(alarm);
        remove(alarm);
      }
    };
    const timer = setInterval(check, 1000);
    return () => clearInterval(timer);
  }, [alarms, remove]);

  useEffect(() => {
    if (!ringing || !settings.alarmSound) return;
    return playAlarm();
  }, [ringing, settings.alarmSound]);

  const route = ringing ? getRoute(ringing.routeId) : undefined;
  if (!ringing || !route) return null;
  const close = () => setRinging(null);
  return (
    <Modal transparent animationType="fade" onRequestClose={close} supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.shade}>
        <View style={[styles.box, { backgroundColor: theme.background }]} accessibilityRole="alert">
          <LineBadge route={route} large />
          <Txt size="title" weight="semibold" style={styles.center}>
            {t.alarmTitle(route.shortName)}
          </Txt>
          <Txt muted style={styles.center}>
            {t.alarmBody(Math.max(0, minutesUntil(new Date(ringing.departs), new Date()) + 1), nameOf(getStop(ringing.stopId)?.name ?? ''))}
          </Txt>
          <Button label={t.stopAlarm} onPress={close} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  box: { width: '100%', maxWidth: 420, borderRadius: 20, padding: Spacing.xl, gap: Spacing.md, alignItems: 'center' },
  center: { textAlign: 'center' },
});
