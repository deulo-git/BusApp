import { Platform } from 'react-native';
import { Easing, FadeIn, FadeInDown, FadeInUp, FadeOut, FadeOutDown, FadeOutUp, LinearTransition, ZoomIn } from 'react-native-reanimated';

/** How much the road goes down for what it goes right: see scripts/bus-loop/scene.js. */
export const ROAD_SLOPE = 0.267;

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
  /** From the bottom bar up, and away the same way back. */
  toastIn: FadeInDown.duration(200),
  toastOut: FadeOutDown.duration(200),
  /** The rest of a list closes the gap, or changes places. */
  move: LinearTransition.duration(200),
  contentIn: FadeIn.duration(200),
  /** Rows come in one after the other; those further down, out of sight, all at once. */
  rowIn: (index: number) => FadeInDown.duration(260).delay(Math.min(index, 8) * 45),
  /** The number of a line grows into its place, just after its row. */
  badgeIn: (index: number) => ZoomIn.duration(260).easing(Easing.out(Easing.cubic)).delay(120 + Math.min(index, 8) * 45),
  /** Once the bus is there, the street appears around it. */
  streetIn: FadeIn.duration(700).delay(300),
  /** What goes with the drawing, without a jump from what was there before. */
  captionIn: FadeIn.duration(350).delay(100),
};
