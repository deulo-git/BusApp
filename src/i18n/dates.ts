/** "24/12" from YYYYMMDD. */
export const shortDate = (date: string) => `${Number(date.slice(6))}/${Number(date.slice(4, 6))}`;

/** ["24/12/2026", "16:30"] from YYYY-MM-DDTHH:MM. */
export function dayAndTime(moment: string): [string, string] {
  const [date, time] = moment.split('T');
  const [year, month, day] = date.split('-').map(Number);
  return [`${day}/${month}/${year}`, time];
}
