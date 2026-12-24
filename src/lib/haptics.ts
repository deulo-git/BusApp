import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const { AndroidHaptics } = Haptics;

/** Android has its own set, which follows the system setting for touch vibration. */
function vibrate(android: Haptics.AndroidHaptics, ios: () => Promise<void>) {
  if (Platform.OS === 'web') return;
  // Not every phone can: it is only an extra.
  (Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(android) : ios()).catch(() => {});
}

/** Something was saved, set or put back. */
export const feelDone = () => vibrate(AndroidHaptics.Confirm, () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
/** Something was taken away. */
export const feelRemoved = () => vibrate(AndroidHaptics.Context_Click, () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
/** A menu opened by holding. iOS does its own. */
export const feelMenu = () => vibrate(AndroidHaptics.Long_Press, () => Promise.resolve());
