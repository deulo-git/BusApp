import { formatDistance, walkMinutes } from '@/lib/geo';

import type { Language, Strings } from './strings';

/** Longer than this nobody walks to a bus. */
export const MAX_WALK_MINUTES = 45;

/** "230 m, 4 min a peu", or only "5,1 km" when it is too far to walk. */
export function farText(meters: number, language: Language, t: Strings): string {
  const distance = formatDistance(meters, language === 'en' ? '.' : ',');
  const minutes = walkMinutes(meters);
  return minutes > MAX_WALK_MINUTES ? distance : `${distance}, ${t.walk(minutes)}`;
}
