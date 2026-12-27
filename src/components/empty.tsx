import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { type LayoutRectangle, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Motion } from '@/constants/motion';
import { Spacing } from '@/constants/theme';

import { Button } from './button';
import type { IconName } from './icon';
import { Txt } from './text';
import { setStreet } from './travelling-bus';

/** By scripts/bus-loop/scene.js. */
const STREET = require('../../assets/images/bus-street.webp');
const WIDTH = 420;

/** The street alone: the bus on it is the one that also goes on the top bar. */
function Scene() {
  const still = useReducedMotion();
  const [box, setBox] = useState<LayoutRectangle | null>(null);
  useEffect(() => {
    setStreet(box);
    return () => setStreet(null);
  }, [box]);
  return (
    <View style={styles.scene} aria-hidden onLayout={(e) => setBox(e.nativeEvent.layout)}>
      <Animated.View entering={Motion.streetIn} style={StyleSheet.absoluteFill}>
        <Image source={STREET} autoplay={!still} contentFit="contain" style={styles.layer} accessible={false} />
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
