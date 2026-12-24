import { Platform } from 'react-native';
import { FadeIn, FadeInDown, FadeInUp, FadeOut, FadeOutUp } from 'react-native-reanimated';

/**
 * The few movements of the app: short, and only to show where something comes from.
 * Reanimated skips them when the phone asks for less motion.
 */
export const Motion = {
  shadeIn: FadeIn.duration(180),
  shadeOut: FadeOut.duration(150),
  /** A window rises a little as it appears. Not on the web, where it would play again on closing. */
  windowIn: Platform.OS === 'web' ? undefined : FadeInDown.duration(240),
  /** A message comes down from the top edge and goes back. */
  bannerIn: FadeInUp.duration(240),
  bannerOut: FadeOutUp.duration(180),
  contentIn: FadeIn.duration(200),
};
