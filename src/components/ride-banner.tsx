import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Motion } from '@/constants/motion';
import { Spacing, useTheme } from '@/constants/theme';
import { getRoute } from '@/data';
import { useI18n } from '@/i18n';
import { useObservations } from '@/lib/observations';
import { useSettings } from '@/lib/settings';
import { useRideDetection } from '@/lib/use-ride-detection';

import { Button } from './button';
import { Txt } from './text';

/** Asks "are you on this bus?" when the phone moves like one. Only a yes is noted. */
export function RideBanner() {
  const theme = useTheme();
  const { t } = useI18n();
  const { top } = useSafeAreaInsets();
  const { settings } = useSettings();
  const { add } = useObservations();
  const { guess, done } = useRideDetection(settings.rideDetection);
  const route = guess ? getRoute(guess.routeId) : undefined;
  if (!guess || !route) return null;

  const confirm = () => {
    add({ routeId: guess.routeId, headsign: guess.headsign, delaySeconds: guess.delaySeconds, at: Date.now() });
    done();
  };
  return (
    <Animated.View
      entering={Motion.bannerIn}
      exiting={Motion.bannerOut}
      style={[styles.box, { top: top + Spacing.sm, backgroundColor: theme.card, borderColor: theme.border }]}
      accessibilityRole="alert">
      <Txt weight="semibold">{t.rideQuestion(route.shortName, guess.headsign)}</Txt>
      <Txt muted>{t.rideDelay(Math.round(guess.delaySeconds / 60))}</Txt>
      <View style={styles.buttons}>
        <View style={styles.button}>
          <Button label={t.no} kind="outline" onPress={done} />
        </View>
        <View style={styles.button}>
          <Button label={t.yes} onPress={confirm} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', left: Spacing.md, right: Spacing.md, maxWidth: 520, alignSelf: 'center', borderRadius: 16, borderWidth: 1, padding: Spacing.md, gap: Spacing.xs },
  buttons: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  button: { flex: 1 },
});
