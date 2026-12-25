import { Image } from 'expo-image';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Motion } from '@/constants/motion';
import { Spacing } from '@/constants/theme';

import { Button } from './button';
import type { IconName } from './icon';
import { Txt } from './text';

/** Two layers of the same drawing, by scripts/bus-loop/scene.js. */
const STREET = require('../../assets/images/bus-street.webp');
const BUS = require('../../assets/images/bus-drive.webp');
const WIDTH = 420;

function Scene() {
  const still = useReducedMotion();
  const width = Math.min(useWindowDimensions().width - Spacing.lg * 2, WIDTH);
  return (
    <View style={styles.scene} aria-hidden>
      <Animated.View entering={Motion.streetIn} style={StyleSheet.absoluteFill}>
        <Image source={STREET} autoplay={!still} contentFit="contain" style={styles.layer} accessible={false} />
      </Animated.View>
      <Animated.View entering={still ? undefined : Motion.driveIn(width)} style={StyleSheet.absoluteFill}>
        <Image source={BUS} autoplay={!still} contentFit="contain" style={styles.layer} accessible={false} />
      </Animated.View>
    </View>
  );
}

/** An empty list: a bus drives in, then its street appears, and the one thing to do. */
export function Empty({ title, action }: { title: string; action: { label: string; icon: IconName; onPress: () => void } }) {
  return (
    <>
      <Scene />
      <Animated.View entering={Motion.captionIn} style={styles.caption}>
        <Txt size="title" weight="semibold" style={styles.title}>
          {title}
        </Txt>
        <Button {...action} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  scene: { width: '100%', maxWidth: WIDTH, aspectRatio: 620 / 400, alignSelf: 'center' },
  layer: { width: '100%', height: '100%' },
  caption: { gap: Spacing.lg, marginTop: Spacing.sm },
  title: { textAlign: 'center' },
});
