import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Spacing } from '@/constants/theme';

import { Button } from './button';
import type { IconName } from './icon';
import { Txt } from './text';

/** Drawn by scripts/bus-loop/scene.js. */
const BUS = require('../../assets/images/bus-loop.webp');

/** A list with nothing in it yet: a bus on its way and the one thing to do. */
export function Empty({ title, action }: { title: string; action: { label: string; icon: IconName; onPress: () => void } }) {
  const still = useReducedMotion();
  return (
    <View style={styles.box}>
      <Image source={BUS} autoplay={!still} contentFit="contain" style={styles.bus} accessible={false} aria-hidden />
      <Txt size="title" weight="semibold" style={styles.title}>
        {title}
      </Txt>
      <Button {...action} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { paddingVertical: Spacing.md, gap: Spacing.lg },
  bus: { width: '100%', maxWidth: 420, aspectRatio: 620 / 400, alignSelf: 'center' },
  title: { textAlign: 'center' },
});
