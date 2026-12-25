import { type Effect, type Notice, interruptionsOf } from '@/lib/notices';

/** Last time the TMG and TEISA websites were checked for notices, local time. Change it on every review. */
export const reviewedAt = '2026-12-24T16:50';

/** The TMG incidents already told below, as they were written on that review (`versionOf`). Any other one is shown as TMG has it. */
export const reviewedIncidents = ['23360-aeuxb9', '23356-14i6wk6'];

const at = (hours: number, minutes: number) => (hours * 60 + minutes) * 60;

const TMG_LINES = ['L1', 'L2', 'L5', 'L7', 'L8', 'L10', 'L11', 'L12'];

const lastBuses: Omit<Effect, 'date'> = {
  text: {
    ca: 'No surt cap bus a partir de les 20.30 h. Els que ja han sortit acaben el recorregut.',
    es: 'No sale ningún bus a partir de las 20.30 h. Los que ya han salido terminan el recorrido.',
    en: 'No buses leave after 20:30. Those already on the way finish their route.',
  },
  // The last hour before the cut, when missing one can mean missing the last.
  from: at(19, 30),
  noDepartures: { from: at(20, 30), to: at(30, 0) },
};
/** Only L3 runs on holidays, and at Christmas not at midday either. */
const saltHoliday: Omit<Effect, 'date'> = {
  holiday: true,
  text: {
    ca: 'Només circula la L3. No surt cap bus entre les 11.35 h i les 17.05 h.',
    es: 'Solo circula la L3. No sale ningún bus entre las 11.35 h y las 17.05 h.',
    en: 'Only L3 runs. No buses leave between 11:35 and 17:05.',
  },
  noDepartures: { from: at(11, 36), to: at(17, 5) },
};
const holiday: Omit<Effect, 'date'> = {
  holiday: true,
  text: { ca: 'Horari de festiu.', es: 'Horario de festivo.', en: 'Holiday timetable.' },
};

/**
 * Service notices written by hand, in our own words. Facts from
 * https://web2.girona.cat/tmg/cat/index.php, which does not say when it was updated, and
 * https://www.teisa-bus.com/ca/actualitat for the Salt lines.
 * Never delete old ones: the app lists them as past notices.
 */
export const notices: Notice[] = [
  {
    id: 'nadal-2026',
    from: '20261224',
    to: '20270106',
    updated: '2026-12-24T16:30',
    lines: TMG_LINES,
    title: { ca: 'Nadal i Reis (TMG)', es: 'Navidad y Reyes (TMG)', en: 'Christmas and New Year (TMG)' },
    effects: [
      { date: '20261224', ...lastBuses },
      {
        date: '20261225',
        holiday: true,
        text: {
          ca: 'Horari de festiu. No surt cap bus entre les 13.30 h i les 16.30 h.',
          es: 'Horario de festivo. No sale ningún bus entre las 13.30 h y las 16.30 h.',
          en: 'Holiday timetable. No buses leave between 13:30 and 16:30.',
        },
        noDepartures: { from: at(13, 30), to: at(16, 30) },
      },
      { date: '20261226', ...holiday },
      { date: '20261231', ...lastBuses },
      { date: '20270101', ...holiday },
      { date: '20270106', ...holiday },
    ],
  },
  {
    id: 'nadal-salt-2026',
    from: '20261225',
    to: '20270106',
    updated: '2026-12-24T16:50',
    lines: ['L3', 'L4', 'L9'],
    title: { ca: 'Nadal i Reis (Salt)', es: 'Navidad y Reyes (Salt)', en: 'Christmas and New Year (Salt)' },
    effects: [
      { date: '20261225', ...saltHoliday },
      {
        date: '20261226',
        holiday: true,
        text: {
          ca: "Mostrem l'horari de festiu, només amb la L3. TEISA no ha detallat aquest dia: comprova-ho abans de sortir.",
          es: 'Mostramos el horario de festivo, solo con la L3. TEISA no ha detallado este día: compruébalo antes de salir.',
          en: 'We show the holiday timetable, with L3 only. TEISA has not given details for this day: check before you leave.',
        },
      },
      { date: '20270101', ...saltHoliday },
      { date: '20270106', ...saltHoliday },
    ],
  },
  {
    id: 'pompeu-fabra-2026',
    from: '20261221',
    to: '20261221',
    updated: '2026-12-24T16:30',
    lines: ['L1', 'L7', 'L11'],
    title: {
      ca: 'Tornen a passar per la pl. Pompeu Fabra',
      es: 'Vuelven a pasar por la pl. Pompeu Fabra',
      en: 'Back to pl. Pompeu Fabra',
    },
    body: {
      ca: 'Des del 21 de desembre fan el recorregut habitual. La parada provisional de Jaume I, 74 ja no funciona.',
      es: 'Desde el 21 de diciembre hacen el recorrido habitual. La parada provisional de Jaume I, 74 ya no funciona.',
      en: 'Since 21 December they follow their usual route. The temporary stop at Jaume I, 74 is no longer in use.',
    },
    effects: [],
  },
];

/** The same facts, applied to the timetable so buses that do not run are not shown. */
export const interruptions = interruptionsOf(notices);
