import type { ReactNode } from 'react';
import Animated from 'react-native-reanimated';

import { Motion } from '@/constants/motion';

/** A row of a list, that comes in after the ones above it. */
export function RowIn({ index, children }: { index: number; children: ReactNode }) {
  return <Animated.View entering={Motion.rowIn(index)}>{children}</Animated.View>;
}
