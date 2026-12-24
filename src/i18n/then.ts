import { clockOf, isAnotherDay } from '@/lib/schedule';

import type { Strings } from './strings';

/** The two buses after the next one. Says when they are not until tomorrow. */
export function thenText(times: Date[], now: Date, t: Strings): string | null {
  const [first, second, third] = times;
  if (!second) return null;
  const tomorrow = isAnotherDay(second, now);
  const rest = third && isAnotherDay(third, now) === tomorrow ? [second, third] : [second];
  // With the next one marked "tomorrow" already, the ones after it need no more explaining.
  const say = tomorrow && !isAnotherDay(first, now) ? t.thenTomorrow : t.thenAt;
  return say(rest.map(clockOf));
}
