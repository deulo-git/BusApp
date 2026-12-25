import type { Language } from './strings';

/** Months are always in words: 1/6 can be read as June or as January. */
const MONTHS: Record<Language, string[]> = {
  ca: ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'],
  es: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** "24 Desembre" from YYYYMMDD. */
export const shortDate = (date: string, language: Language) => `${Number(date.slice(6))} ${MONTHS[language][Number(date.slice(4, 6)) - 1]}`;

/** "24 Desembre 2026" from YYYYMMDD. */
export const fullDate = (date: string, language: Language) => `${shortDate(date, language)} ${date.slice(0, 4)}`;

const WEEKDAYS: Record<Language, string[]> = {
  ca: ['Dg.', 'Dl.', 'Dt.', 'Dc.', 'Dj.', 'Dv.', 'Ds.'],
  es: ['Dom.', 'Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};
/** "Dv. 25 Desembre" */
export const weekdayAndDate = (date: Date, language: Language) => `${WEEKDAYS[language][date.getDay()]} ${date.getDate()} ${MONTHS[language][date.getMonth()]}`;

/** ["24 Desembre 2026", "16:30"] from YYYY-MM-DDTHH:MM. */
export function dayAndTime(moment: string, language: Language): [string, string] {
  const [date, time] = moment.split('T');
  return [fullDate(date.replaceAll('-', ''), language), time];
}

const two = (n: number) => String(n).padStart(2, '0');
/** The same from a time in milliseconds. */
export function dayAndTimeOf(ms: number, language: Language): [string, string] {
  const at = new Date(ms);
  return [`${at.getDate()} ${MONTHS[language][at.getMonth()]} ${at.getFullYear()}`, `${two(at.getHours())}:${two(at.getMinutes())}`];
}
