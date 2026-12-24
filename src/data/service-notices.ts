import type { Notice } from '@/lib/notices';
import type { Interruption } from '@/lib/types';

/**
 * Service notices written by hand, in our own words. Facts checked against
 * https://web2.girona.cat/tmg/cat/index.php on 24 December 2026.
 */
export const notices: Notice[] = [
  {
    id: 'nadal-2026',
    from: '20261224',
    to: '20270106',
    lines: [],
    title: { ca: 'Horaris de Nadal i Reis', es: 'Horarios de Navidad y Reyes', en: 'Christmas timetable' },
    body: {
      ca: "El 24 i el 31 de desembre no surt cap bus a partir de les 20.30 h. El 25 de desembre no en surt cap entre les 13.30 h i les 16.30 h. El 26 de desembre i l'1 i el 6 de gener són festius.",
      es: 'El 24 y el 31 de diciembre no sale ningún bus a partir de las 20.30 h. El 25 de diciembre no sale ninguno entre las 13.30 h y las 16.30 h. El 26 de diciembre y el 1 y el 6 de enero son festivos.',
      en: 'On 24 and 31 December no buses leave after 20:30. On 25 December none leave between 13:30 and 16:30. 26 December, 1 January and 6 January run on the holiday timetable.',
    },
  },
];

const at = (hours: number, minutes: number) => (hours * 60 + minutes) * 60;

/** The same facts, applied to the timetable so buses that do not run are not shown. */
export const interruptions: Interruption[] = [
  { date: '20261224', from: at(20, 30), to: at(30, 0) },
  { date: '20261225', from: at(13, 30), to: at(16, 30) },
  { date: '20261231', from: at(20, 30), to: at(30, 0) },
];
