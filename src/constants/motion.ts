import { Platform } from 'react-native';
import { Easing, FadeIn, FadeInDown, FadeInUp, FadeOut, FadeOutUp, Keyframe, LinearTransition, ZoomIn } from 'react-native-reanimated';

/** How much the road goes down for what it goes right: see scripts/bus-loop/scene.js. */
const ROAD_SLOPE = 0.267;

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
  /** From the bottom bar up. */
  toastIn: FadeInDown.duration(200),
  /** The rest of a list closes the gap, or changes places. */
  move: LinearTransition.duration(200),
  contentIn: FadeIn.duration(200),
  /** Rows come in one after the other; those further down, out of sight, all at once. */
  rowIn: (index: number) => FadeInDown.duration(260).delay(Math.min(index, 8) * 45),
  /** The number of a line grows into its place, just after its row. */
  badgeIn: (index: number) => ZoomIn.duration(260).easing(Easing.out(Easing.cubic)).delay(120 + Math.min(index, 8) * 45),
  /** The bus drives in from the left, along the slope of the road. `width` of the picture. */
  driveIn: (width: number) =>
    new Keyframe({
      0: { opacity: 0, transform: [{ translateX: -width * 0.75 }, { translateY: -width * 0.75 * ROAD_SLOPE }] },
      25: { opacity: 1, transform: [{ translateX: -width * 0.42 }, { translateY: -width * 0.42 * ROAD_SLOPE }], easing: Easing.linear },
      100: { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }], easing: Easing.out(Easing.cubic) },
    })
      .duration(1400)
      .delay(150),
  /** Once the bus is there, the street appears around it. */
  streetIn: FadeIn.duration(900).delay(1100),
  /** What goes with the drawing, without a jump from what was there before. */
  captionIn: FadeIn.duration(350).delay(100),
};
