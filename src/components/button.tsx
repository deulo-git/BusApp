import { Pressable, StyleSheet } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Spacing, useTheme } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { Txt } from './text';

/** Plain red in every theme: the one for text is pink on dark. */
const RED = '#C2281F';

type ButtonProps = { label: string; icon?: IconName; onPress: () => void; kind?: 'solid' | 'outline' | /** Takes something away. */ 'danger'; selected?: boolean; /** With something at its sides: more room for the words. */ compact?: boolean; /** As wide as its words: for what matters less. */ small?: boolean };

export function Button({ label, icon, onPress, kind = 'solid', selected, compact, small }: ButtonProps) {
  const theme = useTheme();
  const color = kind === 'solid' ? theme.onAccent : kind === 'danger' ? '#FFFFFF' : theme.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={({ pressed }) => [
        styles.button,
        compact ? styles.compact : null,
        small ? styles.small : null,
        kind !== 'outline'
          ? { backgroundColor: kind === 'danger' ? RED : theme.accent }
          : { borderColor: selected ? theme.accent : theme.control, borderWidth: 1, backgroundColor: selected ? theme.tint : theme.card },
        { opacity: pressed ? 0.7 : 1 },
      ]}>
      {icon ? <Icon name={icon} size={20} color={color} /> : null}
      <Txt size={small ? 'small' : undefined} weight="semibold" color={color} style={styles.label}>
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
      // Still when touched: these icons do not move nor fade.
      style={[styles.icon, { backgroundColor: selected ? theme.tint : undefined }]}>
      <Icon name={name} color={color} />
      {badge ? <Animated.View style={[styles.dot, still ? null : BLINK, { backgroundColor: theme.accent, borderColor: theme.background }]} /> : null}
    </Pressable>
  );
}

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
  compact: { paddingHorizontal: Spacing.sm },
  small: { minHeight: 44, paddingHorizontal: Spacing.md, borderRadius: 22 },
  label: { textAlign: 'center', flexShrink: 1 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 7, right: 6, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
});
