import { toGtfsDate } from '../../src/lib/schedule';
import { normalize } from '../../src/lib/search';
import type { Network, Pattern, Route, Service, Stop, Trip } from '../../src/lib/types';

/** Minimal RFC 4180 CSV parser: quotes, escaped quotes, CRLF and a UTF-8 BOM. */
export function parseCsv(text: string): Record<string, string>[] {
  const input = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let field = '';
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const [header, ...body] = rows.filter((r) => r.length > 1 || r[0] !== '');
  if (!header) return [];
  const keys = header.map((h) => h.trim());
  return body.map((values) => {
    const record: Record<string, string> = {};
    keys.forEach((key, index) => {
      record[key] = (values[index] ?? '').trim();
    });
    return record;
  });
}

/** "25:10:00" -> seconds since start of service day. */
export function parseGtfsTime(value: string): number {
  const [h, m, s] = value.split(':').map(Number);
  return h * 3600 + m * 60 + (s || 0);
}

export type GtfsFiles = Record<string, string>;

function required(files: GtfsFiles, name: string): Record<string, string>[] {
  const content = files[name];
  if (content === undefined) throw new Error(`Falta ${name} al GTFS`);
  return parseCsv(content);
}

function optional(files: GtfsFiles, name: string): Record<string, string>[] {
  return files[name] === undefined ? [] : parseCsv(files[name]);
}

/**
 * Turns raw GTFS text files into the compact Network the app ships.
 * Trips with the same route, direction, headsign and stop sequence are grouped into one pattern.
 * Services that ended before `generatedAt` are dropped, with their trips.
 */
export function buildNetwork(files: GtfsFiles, generatedAt = new Date().toISOString()): Network {
  const stopsRaw = required(files, 'stops.txt');
  const routesRaw = required(files, 'routes.txt');
  const tripsRaw = required(files, 'trips.txt');
  const stopTimesRaw = required(files, 'stop_times.txt');
  const calendarRaw = optional(files, 'calendar.txt');
  const calendarDatesRaw = optional(files, 'calendar_dates.txt');
  const shapesRaw = optional(files, 'shapes.txt');

  // Stops: keep boarding points only (location_type 0 or empty), not stations or entrances.
  const stops: Stop[] = stopsRaw
    .filter((s) => !s.location_type || s.location_type === '0')
    .map((s) => ({
      id: s.stop_id,
      name: s.stop_name.replace(/\s+/g, ' '),
      lat: Number(s.stop_lat),
      lon: Number(s.stop_lon),
    }));

  const routes: Route[] = routesRaw.map((r) => ({
    id: r.route_id,
    shortName: r.route_short_name || r.route_long_name,
    longName: r.route_long_name || '',
    color: (r.route_color || '1F6FEB').toUpperCase(),
    textColor: (r.route_text_color || 'FFFFFF').toUpperCase(),
  }));

  // Services from calendar.txt + exceptions from calendar_dates.txt.
  const services: Record<string, Service> = {};
  for (const c of calendarRaw) {
    services[c.service_id] = {
      days: [c.monday, c.tuesday, c.wednesday, c.thursday, c.friday, c.saturday, c.sunday].map(
        (d) => d === '1',
      ) as Service['days'],
      start: c.start_date,
      end: c.end_date,
      added: [],
      removed: [],
    };
  }
  for (const cd of calendarDatesRaw) {
    const service =
      services[cd.service_id] ??
      (services[cd.service_id] = {
        days: [false, false, false, false, false, false, false],
        start: '99999999',
        end: '00000000',
        added: [],
        removed: [],
      });
    if (cd.exception_type === '1') service.added.push(cd.date);
    if (cd.exception_type === '2') service.removed.push(cd.date);
  }

  const today = toGtfsDate(new Date(generatedAt));
  for (const [id, service] of Object.entries(services)) {
    if (lastServiceDate(service) < today) delete services[id];
  }

  // Shapes.
  const shapePoints = new Map<string, { seq: number; lat: number; lon: number }[]>();
  for (const p of shapesRaw) {
    const list = shapePoints.get(p.shape_id) ?? [];
    list.push({ seq: Number(p.shape_pt_sequence), lat: Number(p.shape_pt_lat), lon: Number(p.shape_pt_lon) });
    shapePoints.set(p.shape_id, list);
  }
  const shapes = new Map<string, [number, number][]>();
  for (const [id, points] of shapePoints) {
    points.sort((a, b) => a.seq - b.seq);
    shapes.set(id, points.map((p) => [round(p.lat), round(p.lon)]));
  }

  // Stop times grouped by trip.
  const timesByTrip = new Map<string, { seq: number; stopId: string; time: number }[]>();
  for (const st of stopTimesRaw) {
    const time = st.departure_time || st.arrival_time;
    if (!time) continue;
    const list = timesByTrip.get(st.trip_id) ?? [];
    list.push({ seq: Number(st.stop_sequence), stopId: st.stop_id, time: parseGtfsTime(time) });
    timesByTrip.set(st.trip_id, list);
  }

  // Patterns.
  const patterns = new Map<string, Pattern>();
  const routeById = new Map(routes.map((r) => [r.id, r]));
  const spelling = headsignSpelling(tripsRaw);
  for (const t of tripsRaw) {
    if (!services[t.service_id]) continue;
    const stopTimes = timesByTrip.get(t.trip_id);
    if (!stopTimes || stopTimes.length < 2 || !routeById.has(t.route_id)) continue;
    stopTimes.sort((a, b) => a.seq - b.seq);
    const stopIds = stopTimes.map((s) => s.stopId);
    const headsign =
      spelling.get(headsignKey(t.route_id, t.trip_headsign)) || lastStopName(stops, stopIds);
    const key = [t.route_id, t.direction_id ?? '', headsign, stopIds.join('>')].join('|');

    let pattern = patterns.get(key);
    if (!pattern) {
      pattern = {
        id: `${t.route_id}-${patterns.size + 1}`,
        routeId: t.route_id,
        headsign,
        stopIds,
        shape: (t.shape_id && shapes.get(t.shape_id)) || [],
        trips: [],
      };
      patterns.set(key, pattern);
    }
    const trip: Trip = { serviceId: t.service_id, times: stopTimes.map((s) => s.time) };
    pattern.trips.push(trip);
  }

  for (const pattern of patterns.values()) {
    pattern.trips.sort((a, b) => a.times[0] - b.times[0]);
  }

  const usedStopIds = new Set([...patterns.values()].flatMap((p) => p.stopIds));
  const validUntil = Object.values(services)
    .map(lastServiceDate)
    .sort()
    .at(-1) ?? '00000000';

  return {
    isSample: false,
    generatedAt,
    validUntil,
    stops: stops.filter((s) => usedStopIds.has(s.id)),
    routes: routes.sort((a, b) =>
      a.shortName.localeCompare(b.shortName, 'ca', { numeric: true }),
    ),
    patterns: [...patterns.values()],
    services,
  };
}

/** Last date a service can run, or '00000000' if it never does. */
function lastServiceDate(service: Service): string {
  const dates = service.days.some(Boolean) ? [service.end, ...service.added] : service.added;
  return dates.reduce((last, date) => (date > last ? date : last), '00000000');
}

function headsignKey(routeId: string, headsign = ''): string {
  return `${routeId}|${normalize(headsign)}`;
}

/** The feed mixes "Montjuic" and "Montjuïc": keep the spelling with most accents. */
function headsignSpelling(trips: Record<string, string>[]): Map<string, string> {
  const accents = (text: string) => text.normalize('NFD').length - text.length;
  const best = new Map<string, string>();
  for (const { route_id, trip_headsign = '' } of trips) {
    const key = headsignKey(route_id, trip_headsign);
    const current = best.get(key);
    if (current === undefined || accents(trip_headsign) > accents(current)) best.set(key, trip_headsign);
  }
  return best;
}

function lastStopName(stops: Stop[], stopIds: string[]): string {
  const last = stopIds[stopIds.length - 1];
  return stops.find((s) => s.id === last)?.name ?? '';
}

function round(value: number): number {
  return Math.round(value * 1e5) / 1e5;
}
