import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

/** A row or card that sinks a little under the finger. `style` goes to what is inside. */
export function PressCard({ style, grow = false, children, ...rest }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; /** Takes the room left in its row. */ grow?: boolean; children: ReactNode }) {
  const still = useReducedMotion();
  return (
    <Pressable {...rest} style={grow ? { flex: 1 } : undefined}>
      {({ pressed }) => (
        <Animated.View style={[style, still ? null : SINK, { opacity: pressed ? 0.6 : 1, transform: [{ scale: pressed && !still ? 0.97 : 1 }] }]}>{children}</Animated.View>
      )}
    </Pressable>
  );
}

/** Eased, with no bounce. */
const SINK = { transitionProperty: ['transform', 'opacity'] as ('transform' | 'opacity')[], transitionDuration: '160ms' as const, transitionTimingFunction: 'ease-out' as const };
