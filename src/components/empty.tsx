import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { type LayoutRectangle, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Motion } from '@/constants/motion';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { welcomePhrase } from '@/i18n/welcome';
import { useOpened } from '@/lib/opening';

import { Button } from './button';
import type { IconName } from './icon';
import { setStreet } from './travelling-bus';
import { Typed } from './typed';

/** By scripts/bus-loop/scene.js. */
const STREET = require('../../assets/images/bus-street.webp');
const WIDTH = 420;

/** The street alone: the bus on it is the one that also goes on the top bar. */
function Scene() {
  const still = useReducedMotion();
  const opened = useOpened();
  const [box, setBox] = useState<LayoutRectangle | null>(null);
  useEffect(() => {
    setStreet(box);
    return () => setStreet(null);
  }, [box]);
  return (
    <View style={styles.scene} aria-hidden onLayout={(e) => setBox(e.nativeEvent.layout)}>
      {opened ? (
        <Animated.View entering={Motion.streetIn} style={StyleSheet.absoluteFill}>
          <Image source={STREET} autoplay={!still} contentFit="contain" style={styles.layer} accessible={false} />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** An empty list: the street appears around the bus, a question that changes each time the app starts, and the one thing to do. */
export function Empty({ action }: { action: { label: string; icon: IconName; onPress: () => void } }) {
  const { language } = useI18n();
  const opened = useOpened();
  return (
    <>
      <Scene />
      {opened ? (
        <Animated.View entering={Motion.captionIn} style={styles.caption}>
          <Typed>{welcomePhrase(language)}</Typed>
          <Button {...action} />
        </Animated.View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  scene: { width: '100%', maxWidth: WIDTH, aspectRatio: 620 / 400, alignSelf: 'center' },
  layer: { width: '100%', height: '100%' },
  caption: { gap: Spacing.lg, marginTop: Spacing.sm },
});
