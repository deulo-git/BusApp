/**
 * Destinations as the app names them. TMG writes the same one differently depending on the
 * day (L7 goes to "Torre Gironella" on Sundays and to "Campus Barri Vell - Torre Gironella"
 * the rest of the week), and a favourite would lose its buses. Only for buses that end at
 * the same stop. The others are spelling.
 */
const NAMES: Record<string, string> = {
  'L7|Campus Barri Vell - Torre Gironella': 'Torre Gironella',
  'L7|Marques Camps': 'Marquès de Camps',
  'L7|Marques Camps - Can Gibert': 'Marquès de Camps - Can Gibert',
  'L5|Plaça De Salt': 'Plaça de Salt',
  'L8|Estacio Autobusos/RENFE': "Estació d'Autobusos / RENFE",
  'L10|Estacio Autobusos/RENFE': "Estació d'Autobusos / RENFE",
  'L10|Fornells De La Selva': 'Fornells de la Selva',
};

/** Used on importing and on what older versions of the app saved. */
export const currentHeadsign = (routeId: string, headsign: string): string => NAMES[`${routeId}|${headsign}`] ?? headsign;

/** The same for keys made from stop names, which used to end in "(TMG)". */
export const currentStopKey = (key: string): string => key.replace(/ tmg$/, '');
