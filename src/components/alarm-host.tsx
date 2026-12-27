import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { type ReactNode, useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { TONES, type Tone } from '@/constants/tones';
import { getRoute, getStop } from '@/data';
import { useI18n } from '@/i18n';
import { type Alarm, ringsAt, useAlarms } from '@/lib/alarms';
import { clockOf } from '@/lib/schedule';
import { useSettings } from '@/lib/settings';
import { useStopNames } from '@/lib/stop-names';
import { showToast } from '@/lib/toast';

/** Later than this it no longer rings. */
const MAX_LATE_MS = 60 * 1000;
/** A little longer than a tone. */
const SAMPLE_MS = 3000;

/** Only one sound at a time. */
let stopLast: () => void = () => {};

/** Plays a tone over and over for that long, or once to hear how it is. Returns how to stop it. */
export function playAlarm(tone: Tone, seconds?: number): () => void {
  stopLast();
  setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  const player = createAudioPlayer(TONES[tone].source);
  player.loop = seconds !== undefined;
  player.play();
  let released = false;
  const stop = () => {
    if (released) return;
    released = true;
    player.pause();
    player.release();
  };
  setTimeout(stop, seconds === undefined ? SAMPLE_MS : seconds * 1000);
  stopLast = stop;
  return stop;
}

/**
 * Rings the alarms while the app is open, with nothing in the way: touching the screen
 * anywhere stops the sound, and so does the time set for it. It goes around the whole app to notice the touch.
 */
export function AlarmHost({ children }: { children: ReactNode }) {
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
        remove(alarm);
        // Older than a minute: the system notification already rang with the app closed.
        if (late >= MAX_LATE_MS) continue;
        const text = `${t.alarmTitle(getRoute(alarm.routeId)?.shortName ?? '', alarm.headsign)}. ${t.alarmBody(clockOf(new Date(alarm.departs)), nameOf(getStop(alarm.stopId)?.name ?? ''))}`;
        if (settings.alarmSound) {
          setRinging(alarm);
          AccessibilityInfo.announceForAccessibility(text);
        } else showToast({ text, icon: 'bellOn' }); // Without sound, nothing else would tell.
      }
    };
    const timer = setInterval(check, 1000);
    return () => clearInterval(timer);
  }, [alarms, remove, settings.alarmSound, nameOf, t]);

  const { alarmTone, alarmSeconds } = settings;
  useEffect(() => {
    if (!ringing) return;
    const stop = playAlarm(alarmTone, alarmSeconds);
    const timer = setTimeout(() => setRinging(null), alarmSeconds * 1000);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [ringing, alarmTone, alarmSeconds]);

  return (
    <View
      style={styles.fill}
      // Only listens: the touch still does what it was meant to.
      onStartShouldSetResponderCapture={() => {
        if (ringing) setRinging(null);
        return false;
      }}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
