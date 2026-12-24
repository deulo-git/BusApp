import type { Language } from './strings';

/** "24/12" from YYYYMMDD. */
export const shortDate = (date: string) => `${Number(date.slice(6))}/${Number(date.slice(4, 6))}`;

const WEEKDAYS: Record<Language, string[]> = {
  ca: ['Dg.', 'Dl.', 'Dt.', 'Dc.', 'Dj.', 'Dv.', 'Ds.'],
  es: ['Dom.', 'Lun.', 'Mar.', 'Mié.', 'Jue.', 'Vie.', 'Sáb.'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};
/** "Dv. 25/12" */
export const weekdayAndDate = (date: Date, language: Language) => `${WEEKDAYS[language][date.getDay()]} ${date.getDate()}/${date.getMonth() + 1}`;

/** ["24/12/2026", "16:30"] from YYYY-MM-DDTHH:MM. */
export function dayAndTime(moment: string): [string, string] {
  const [date, time] = moment.split('T');
  const [year, month, day] = date.split('-').map(Number);
  return [`${day}/${month}/${year}`, time];
}
