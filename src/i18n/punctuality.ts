import type { Strings } from '@/i18n/strings';
import { MIN_SAMPLES, type Punctuality } from '@/lib/punctuality';

/** Null until enough buses have been seen to say something. */
export function punctualityText(p: Punctuality, t: Strings): string | null {
  if (p.samples < MIN_SAMPLES) return null;
  return p.late === 0 ? t.punctual(p.samples) : t.late(p.late, p.samples, p.typicalMinutes);
}
