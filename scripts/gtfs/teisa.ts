import type { Network } from '../../src/lib/types';
import { type GtfsFiles, buildNetwork, parseCsv } from './build-network';
import { MISSING_HOLIDAYS, applyHolidays } from './holidays';

/**
 * Lines L3, L4 and L9 (Salt - Girona), run by TEISA. They are not in the TMG feed but in the
 * Generalitat's one for intercity buses, where December 2026 has three problems:
 *
 * - Lines and stops carry internal codes and names. Fixed with the tables below.
 * - Its calendar runs weekday buses on holidays such as 12 October or 25 December and has days
 *   without any bus, such as 26 December. Replaced by the three day types TEISA publishes.
 * - L3 is an old timetable: other Saturday departures, missing stops and up to 6 minutes of
 *   difference on the way. Rebuilt from TEISA's current one, valid from 01/01/2026.
 *
 * L4 and L9 were checked against TEISA's timetables of 01/09/2026 and match. On every import,
 * compare again with teisa-bus.com (pdf_linies4, pdf_linies91 and pdf_linies92).
 */

const LINES: Record<string, { id: string; name: string; color: string; /** By direction_id. */ headsigns: [string, string] }> = {
  '0968': { id: 'L3', name: 'Salt - Girona pel carrer Major', color: 'CE1B4B', headsigns: ['Salt', 'Girona'] },
  '1383': { id: 'L4', name: "Salt - Girona per l'Hospital de Santa Caterina", color: '36904A', headsigns: ['Salt', 'Girona'] },
  '1800': { id: 'L9', name: 'Salt - Girona - UdG Montilivi', color: '575756', headsigns: ['Salt', 'UdG Montilivi'] },
};

const DAYS = { weekday: '1,1,1,1,1,0,0', saturday: '0,0,0,0,0,1,0', holiday: '0,0,0,0,0,0,1' } as const;
type Day = keyof typeof DAYS;
/** The feed's name for each service. L9 has one more for weekdays that skips August, after this data ends. */
const DAY_OF_SERVICE: [RegExp, Day][] = [
  [/^De dilluns a divendres/, 'weekday'],
  [/^Dissabtes/, 'saturday'],
  [/^Festius/, 'holiday'],
];

/** The same pole as a TMG stop: kept as one stop, with the TMG name. Second group: repeated inside the feed. */
const SAME_STOP: Record<string, string> = {
  PF17079093: '15226',
  PF17079550: '15029',
  PF17079547: '15325',
  PF17079548: '15328',
  PF17079549: '15027',
  PF17079087: '15159',
  PF17079122: '15365',
  PF17079114: '15070',
  PF17079018: '15073',
  PF17079123: '15068',

  PF17079566: 'PF17079541',
  PF17079248: 'PF17079086',
  PF17155025: 'PF17155000',
};

/** Names as TEISA writes them at the stops. Both sides of a street share one. */
const STOP_NAMES: Record<string, string> = {
  PF17079092: 'Pl. Joan Brossa',
  PF17079033: 'Pl. la Rodona',
  PF17079034: 'Pl. la Rodona',
  PF17079035: 'C. Rovira i Virgili',
  PF17079032: 'C. Rovira i Virgili',
  PF17079036: 'C. Monar',
  PF17079031: 'C. Monar',
  PF17079030: 'Pl. del Barco',
  PF17079037: 'Pl. del Barco',
  PF17079573: 'C. del Turó',
  PF17079572: 'C. del Turó',
  PF17079096: "Pg. d'Olot - c. Colom",
  PF17079540: 'Riu Güell',
  PF17079541: 'Riu Güell',
  PF17079097: 'Pavelló Santa Eugènia',
  PF17079086: 'Pavelló Santa Eugènia',
  PF17079538: "C. Barcelona - pg. d'Olot",
  PF17079539: "C. Barcelona - pg. d'Olot",
  PF17079542: 'Av. Lluís Pericot (UdG)',
  PF17079543: 'Av. Lluís Pericot (UdG)',
  PF17079544: 'Av. Montilivi',
  PF17079545: 'Av. Montilivi',
  PF17079372: 'Institut Montilivi',
  PF17079546: 'Institut Montilivi',
  PF17079115: 'UdG Ciències',
  PF17155004: 'Salt Terminal Bus',
  PF17155005: 'Salt c. Dr. Ferran',
  PF17155006: 'Salt Ajuntament',
  PF17155007: 'Salt c. Cervantes',
  PF17155030: 'Salt pl. del Veïnat',
  PF17155037: 'Salt c. Joaquim Ruyra',
  PF17155038: 'Salt pl. Verdaguer',
  PF17155008: 'Salt pl. Catalunya',
  PF17155133: 'Salt pl. Catalunya',
  PF17155073: 'Salt Estació Jove',
  PF17155000: 'Salt Estació Jove',
  PF17155351: 'Salt c. Sambola',
  PF17155017: 'Salt c. Sambola',
  PF17155349: 'Salt Mercat Municipal',
  PF17155016: 'Salt Mercat Municipal',
  PF17155011: 'Salt pg. Marquès de Camps',
  PF17155353: 'Salt pg. Marquès de Camps',
  PF17155047: 'Salt Pavelló',
  PF17155015: 'Salt Pavelló',
  PF17155013: 'Salt Espai Gironès',
  PF17155040: 'Salt c. Alfons Moré',
  PF17155018: 'Salt Hospital Santa Caterina',
  PF17155028: 'Salt Hospital Santa Caterina',
  PF17155020: 'Salt EUSES',
  PF17155023: 'Salt Escoles / Comissaries',
  PF17155355: 'Salt Mirona 1',
  PF17020025: 'Salt Mirona 2',
};

/** Minutes of the day, both ends included. */
const every = (minutes: number, from: string, to: string): number[] => {
  const parse = (clock: string) => Number(clock.split(':')[0]) * 60 + Number(clock.split(':')[1]);
  const [start, end] = [parse(from), parse(to)];
  return Array.from({ length: (end - start) / minutes + 1 }, (_, i) => start + i * minutes);
};

type L3Table = { day: Day; direction: 0 | 1; shape: string; /** Stop and minutes since the first one. */ stops: [string, number][]; departures: number[] };

const toSalt = (offsets: (number | null)[]) => stopsAt(
  ['PF17079092', 'PF17079093', 'PF17079033', 'PF17079035', 'PF17079036', 'PF17079030', 'PF17079573', 'PF17155018', 'PF17155008', 'PF17155073', 'PF17155351', 'PF17155349', 'PF17155011', 'PF17155047', 'PF17155004', 'PF17155013'],
  offsets,
);
const toGirona = (offsets: (number | null)[]) => stopsAt(
  ['PF17155013', 'PF17155004', 'PF17155037', 'PF17155038', 'PF17155005', 'PF17155006', 'PF17155007', 'PF17155030', 'PF17079037', 'PF17079031', 'PF17079032', 'PF17079034', 'PF17079092'],
  offsets,
);
function stopsAt(ids: string[], offsets: (number | null)[]): [string, number][] {
  if (ids.length !== offsets.length) throw new Error('L3: cada parada necessita un temps');
  return ids.flatMap((id, i): [string, number][] => (offsets[i] === null ? [] : [[id, offsets[i]!]]));
}

/** TEISA's L3 timetable valid from 01/01/2026. Null: the bus does not call there. */
export const L3: L3Table[] = [
  { day: 'weekday', direction: 0, shape: '22640', stops: toSalt([0, 2, 4, 5, 7, 8, 10, null, 13, 15, 17, 18, 21, 23, 24, null]), departures: every(10, '7:10', '22:00') },
  { day: 'saturday', direction: 0, shape: '22641', stops: toSalt([0, 2, 4, 5, 7, 8, 10, null, 13, 15, 17, 18, 21, 23, 25, 26]), departures: every(20, '7:25', '21:45') },
  { day: 'holiday', direction: 0, shape: '22641', stops: toSalt([0, 2, 3, 4, 6, 8, 9, 10, null, 12, 13, 14, 15, 17, 19, 20]), departures: [...every(45, '8:35', '14:35'), ...every(30, '15:35', '22:05')] },
  { day: 'weekday', direction: 1, shape: '23625', stops: toGirona([null, 0, 1, 2, 4, 6, 8, 10, 12, 14, 17, 20, 22]), departures: every(10, '6:35', '6:35') },
  { day: 'weekday', direction: 1, shape: '23625', stops: toGirona([null, 0, 1, 2, 4, 6, 8, 10, 12, 13, 15, 17, 19]), departures: every(10, '7:05', '22:05') },
  { day: 'weekday', direction: 1, shape: '18152', stops: toGirona([0, 1, 2, 3, 5, 7, 9, 11, 13, 14, 16, 18, 20]), departures: every(10, '22:15', '22:15') },
  { day: 'saturday', direction: 1, shape: '18152', stops: toGirona([0, 1, 2, 3, 5, 7, 9, 11, 13, 14, 16, 18, 20]), departures: [...every(20, '6:35', '6:35'), ...every(20, '7:00', '22:20')] },
  { day: 'holiday', direction: 1, shape: '18152', stops: toGirona([0, 1, 2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 16]), departures: [...every(45, '8:15', '14:15'), ...every(30, '15:15', '22:15')] },
];

const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}:00`;

/** Keeps the header and the lines whose given column is wanted: the feed is too big to parse whole. */
function pick(text: string, column: number, wanted: Set<string>): string {
  return text
    .split('\n')
    .filter((line, i) => i === 0 || wanted.has(line.split(',', column + 1)[column]?.replace(/"/g, '').trim()))
    .join('\n');
}

const csv = (header: string, rows: (string | number)[][]) => [header, ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');

/** The three Salt lines as a network of their own, ready to merge with the TMG one. */
export function buildTeisa(feed: GtfsFiles, generatedAt?: string): Network {
  const serviceDay = new Map(
    parseCsv(feed['calendar.txt']).map((c) => [c.service_id, DAY_OF_SERVICE.find(([name]) => name.test(c.name))?.[1]]),
  );
  const feedTrips = parseCsv(pick(feed['trips.txt'], 0, new Set(Object.keys(LINES))));
  const used = parseCsv(feed['calendar.txt']).filter((c) => feedTrips.some((t) => t.service_id === c.service_id));
  const start = used.map((c) => c.start_date).sort().at(-1)!;
  const end = used.map((c) => c.end_date).sort()[0];

  const trips: (string | number)[][] = [];
  const times: (string | number)[][] = [];
  const kept = feedTrips.filter((t) => LINES[t.route_id].id !== 'L3');
  for (const t of kept) {
    const day = serviceDay.get(t.service_id);
    if (!day) throw new Error(`TEISA: calendari desconegut ${t.service_id}`);
    const line = LINES[t.route_id];
    trips.push([line.id, day, t.trip_id, line.headsigns[Number(t.direction_id)], t.direction_id, t.shape_id]);
  }
  const column = parseCsv(`${feed['stop_times.txt'].split('\n', 1)[0]}\n`.repeat(2))[0];
  if (Object.keys(column)[0] !== 'trip_id') throw new Error('TEISA: stop_times.txt ha canviat de format');
  for (const s of parseCsv(pick(feed['stop_times.txt'], 0, new Set(kept.map((t) => t.trip_id))))) {
    // The feed adds made-up seconds to whole minutes.
    times.push([s.trip_id, `${s.departure_time.slice(0, 5)}:00`, SAME_STOP[s.stop_id] ?? s.stop_id, s.stop_sequence]);
  }
  for (const { day, direction, shape, stops, departures } of L3) {
    for (const departure of departures) {
      const id = `L3-${day}-${direction}-${departure}`;
      trips.push(['L3', day, id, LINES['0968'].headsigns[direction], direction, shape]);
      stops.forEach(([stopId, offset], i) => times.push([id, clock(departure + offset), SAME_STOP[stopId] ?? stopId, i + 1]));
    }
  }

  const network = buildNetwork(
    {
      'routes.txt': csv('route_id,route_short_name,route_long_name,route_color,route_text_color', Object.values(LINES).map((l) => [l.id, l.id, l.name, l.color, 'FFFFFF'])),
      'calendar.txt': [
        'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date',
        ...Object.entries(DAYS).map(([day, week]) => `${day},${week},${start},${end}`),
      ].join('\n'),
      'trips.txt': csv('route_id,service_id,trip_id,trip_headsign,direction_id,shape_id', trips),
      'stop_times.txt': csv('trip_id,departure_time,stop_id,stop_sequence', times),
      'stops.txt': csv(
        'stop_id,stop_name,stop_lat,stop_lon',
        parseCsv(pick(feed['stops.txt'], 0, new Set([...Object.keys(STOP_NAMES), ...Object.keys(SAME_STOP)]))).map((s) => [
          SAME_STOP[s.stop_id] ?? s.stop_id,
          STOP_NAMES[SAME_STOP[s.stop_id] ?? s.stop_id] ?? s.stop_name,
          s.stop_lat,
          s.stop_lon,
        ]),
      ),
      'shapes.txt': pick(feed['shapes.txt'], 0, new Set(trips.map((t) => String(t[5])))),
    },
    generatedAt,
  );
  // 25 and 26 December are in the TMG feed, so they are not in the shared list.
  applyHolidays(network, ['20261225', '20261226', ...MISSING_HOLIDAYS]);

  const known = new Set(network.stops.map((s) => s.id));
  const missing = network.patterns.flatMap((p) => p.stopIds).find((id) => !known.has(id));
  if (missing) throw new Error(`TEISA: falta la parada ${missing} a scripts/gtfs/teisa.ts`);
  return network;
}

/** One network with both. Stops they share keep the first one's name; the data lasts as long as the shortest. */
export function mergeNetworks(first: Network, second: Network): Network {
  const known = new Set(first.stops.map((s) => s.id));
  return {
    ...first,
    validUntil: [first.validUntil, second.validUntil].sort()[0],
    stops: [...first.stops, ...second.stops.filter((s, i, all) => !known.has(s.id) && all.findIndex((o) => o.id === s.id) === i)],
    routes: [...first.routes, ...second.routes].sort((a, b) => a.shortName.localeCompare(b.shortName, 'ca', { numeric: true })),
    patterns: [...first.patterns, ...second.patterns],
    services: { ...first.services, ...second.services },
  };
}
