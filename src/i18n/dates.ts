import type { Language } from './strings';

/** Months are always in words: 1/6 can be read as June or as January. */
const MONTHS: Record<Language, string[]> = {
  ca: ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** "24 de desembre", "1 d'abril", "24 December". `month` from 0. */
function dayOfMonth(day: number, month: number, language: Language): string {
  const name = MONTHS[language][month];
  if (language === 'en') return `${day} ${name}`;
  return language === 'ca' && /^[ao]/.test(name) ? `${day} d'${name}` : `${day} de ${name}`;
}
const withYear = (day: string, year: string | number, language: Language) => (language === 'en' ? `${day} ${year}` : `${day} de ${year}`);

/** "24 de desembre" from YYYYMMDD. */
export const shortDate = (date: string, language: Language) => dayOfMonth(Number(date.slice(6)), Number(date.slice(4, 6)) - 1, language);

/** "24 de desembre de 2026" from YYYYMMDD. */
export const fullDate = (date: string, language: Language) => withYear(shortDate(date, language), date.slice(0, 4), language);

const WEEKDAYS: Record<Language, string[]> = {
  ca: ['Dg.', 'Dl.', 'Dt.', 'Dc.', 'Dj.', 'Dv.', 'Ds.'],
  es: ['Dom.', 'Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};
/** "Dv. 25 de desembre" */
export const weekdayAndDate = (date: Date, language: Language) => `${WEEKDAYS[language][date.getDay()]} ${dayOfMonth(date.getDate(), date.getMonth(), language)}`;

/** ["24 de desembre de 2026", "16:30"] from YYYY-MM-DDTHH:MM. */
export function dayAndTime(moment: string, language: Language): [string, string] {
  const [date, time] = moment.split('T');
  return [fullDate(date.replaceAll('-', ''), language), time];
}

const two = (n: number) => String(n).padStart(2, '0');
/** The same from a time in milliseconds. */
export function dayAndTimeOf(ms: number, language: Language): [string, string] {
  const at = new Date(ms);
  return [withYear(dayOfMonth(at.getDate(), at.getMonth(), language), at.getFullYear(), language), `${two(at.getHours())}:${two(at.getMinutes())}`];
}
