import type { Language } from '@/i18n/strings';

/** Many stops at once are only dots. */
export const MANY = 15;

export type StopKind = 'start' | 'middle' | 'end';
/** `tip`: from the middle of the picture down to the point that is on the stop. */
type Mark = { image: number; width: number; height: number; tip: number };

const START: Record<Language, number> = {
  ca: require('../../assets/images/map-start-ca.png'),
  es: require('../../assets/images/map-start-es.png'),
  en: require('../../assets/images/map-start-en.png'),
};
const END: Record<Language, number> = {
  ca: require('../../assets/images/map-end-ca.png'),
  es: require('../../assets/images/map-end-ca.png'),
  en: require('../../assets/images/map-end-en.png'),
};
const PIN: Mark = { image: require('../../assets/images/map-stop.png'), width: 38, height: 46, tip: 19 };
const DOT: Mark = { image: require('../../assets/images/map-dot.png'), width: 18, height: 18, tip: 0 };
const MIDDLE: Mark = { image: require('../../assets/images/map-middle.png'), width: 12, height: 12, tip: 0 };

/** The picture of a stop. The ends of a trip say so on them, in the language of the app. */
export function markOf(kind: StopKind | undefined, many: boolean, language: Language): Mark {
  if (kind === 'middle') return MIDDLE;
  if (kind) return { image: (kind === 'start' ? START : END)[language], width: 60, height: 78, tip: 35 };
  return many ? DOT : PIN;
}

/** The same two pins without words, beside the names of the stops. */
export const SMALL_PIN = { start: require('../../assets/images/pin-start.png'), end: require('../../assets/images/pin-end.png') };

/** The colours of those pins. */
export const PIN_COLOR = { start: '#238A50', end: '#E95D0C' };

/** All of them, to have them ready before the first map. */
export const MAP_IMAGES: number[] = [...new Set([...Object.values(START), ...Object.values(END), PIN.image, DOT.image, MIDDLE.image, SMALL_PIN.start, SMALL_PIN.end])];
