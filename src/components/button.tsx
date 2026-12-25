import { Pressable, StyleSheet } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Motion } from '@/constants/motion';
import { Spacing, useTheme } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { Txt } from './text';

type ButtonProps = { label: string; icon?: IconName; onPress: () => void; kind?: 'solid' | 'outline'; selected?: boolean };

export function Button({ label, icon, onPress, kind = 'solid', selected }: ButtonProps) {
  const theme = useTheme();
  const solid = kind === 'solid';
  const color = solid ? theme.onAccent : theme.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={({ pressed }) => [
        styles.button,
        solid
          ? { backgroundColor: theme.accent }
          : { borderColor: selected ? theme.accent : theme.control, borderWidth: 1, backgroundColor: selected ? theme.tint : theme.card },
        { opacity: pressed ? 0.7 : 1 },
      ]}>
      {icon ? <Icon name={icon} size={20} color={color} /> : null}
      <Txt weight="semibold" color={color} style={styles.label}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function IconButton({
  name,
  label,
  onPress,
  color,
  badge,
  selected,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  /** A dot that blinks. */ badge?: boolean;
  selected?: boolean;
}) {
  const theme = useTheme();
  const still = useReducedMotion();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={[styles.icon, { backgroundColor: selected ? theme.tint : undefined }]}>
      {({ pressed }) => (
        <>
          <Animated.View style={[still ? null : PRESS, { opacity: pressed ? 0.6 : 1, transform: [{ scale: pressed && !still ? 0.8 : 1 }] }]}>
            {/* Another icon is another view, so it pops in. */}
            <Animated.View key={name} entering={Motion.pop}>
              <Icon name={name} color={color} />
            </Animated.View>
          </Animated.View>
          {badge ? <Animated.View style={[styles.dot, still ? null : BLINK, { backgroundColor: theme.accent, borderColor: theme.background }]} /> : null}
        </>
      )}
    </Pressable>
  );
}

const PRESS = { transitionProperty: ['transform', 'opacity'] as ('transform' | 'opacity')[], transitionDuration: '140ms' as const };
/** Outside the style sheet, which does not know it on the web. */
const BLINK = {
  animationName: { from: { opacity: 1 }, to: { opacity: 0.1 } },
  animationDuration: '700ms',
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
} as const;

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 12,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  label: { textAlign: 'center', flexShrink: 1 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 7, right: 6, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
});
