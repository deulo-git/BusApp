import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Motion } from '@/constants/motion';
import { Spacing, useTheme } from '@/constants/theme';
import { getRoute, getStop } from '@/data';
import { useI18n } from '@/i18n';
import { type Alarm, ringsAt, useAlarms } from '@/lib/alarms';
import { clockOf } from '@/lib/schedule';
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
  // Apart from `ringing`, so that the window keeps its text while it fades out.
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (alarms.length === 0) return;
    const check = () => {
      const now = Date.now();
      for (const alarm of alarms) {
        const late = now - ringsAt(alarm);
        if (late < 0) continue;
        // Older than a minute: the system notification already rang with the app closed.
        if (late < MAX_RING_MS) {
          setRinging(alarm);
          setOpen(true);
        }
        remove(alarm);
      }
    };
    const timer = setInterval(check, 1000);
    return () => clearInterval(timer);
  }, [alarms, remove]);

  useEffect(() => {
    if (!open || !ringing || !settings.alarmSound) return;
    return playAlarm();
  }, [open, ringing, settings.alarmSound]);

  const route = ringing ? getRoute(ringing.routeId) : undefined;
  if (!ringing || !route) return null;
  const close = () => setOpen(false);
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close} supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.shade}>
        <Animated.View entering={Motion.windowIn} style={[styles.box, { backgroundColor: theme.background }]} accessibilityRole="alert">
          <LineBadge route={route} large />
          <Txt size="title" weight="semibold" style={styles.center}>
            {t.alarmTitle(route.shortName, ringing.headsign)}
          </Txt>
          <Txt muted style={styles.center}>
            {t.alarmBody(clockOf(new Date(ringing.departs)), nameOf(getStop(ringing.stopId)?.name ?? ''))}
          </Txt>
          <View style={styles.stop}>
            <Button label={t.stopAlarm} onPress={close} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  box: { width: '100%', maxWidth: 420, borderRadius: 20, padding: Spacing.xl, gap: Spacing.md, alignItems: 'center' },
  stop: { alignSelf: 'stretch' },
  center: { textAlign: 'center' },
});
