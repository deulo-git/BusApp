import type { Departure, Network, Service } from './types';

const DAY_SECONDS = 24 * 60 * 60;

/** Formats a local date as YYYYMMDD, the GTFS date format. */
export function toGtfsDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/** Local midnight of the given date. */
function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * GTFS times count from noon minus 12 hours, which is midnight except on the two
 * days a year the clocks change.
 */
function serviceDayStart(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTime() - (DAY_SECONDS / 2) * 1000;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function isServiceActive(service: Service, date: Date): boolean {
  const key = toGtfsDate(date);
  if (service.removed.includes(key)) return false;
  if (service.added.includes(key)) return true;
  if (key < service.start || key > service.end) return false;
  // JS: 0 = Sunday. GTFS order: Monday first.
  const weekday = (date.getDay() + 6) % 7;
  return service.days[weekday];
}

export function activeServiceIds(network: Network, date: Date): Set<string> {
  const ids = new Set<string>();
  for (const [id, service] of Object.entries(network.services)) {
    if (isServiceActive(service, date)) ids.add(id);
  }
  return ids;
}

type Options = {
  /** Maximum departures per line + destination. */
  perDirection?: number;
  /** Only look this far ahead. */
  horizonMinutes?: number;
};

/**
 * Next departures from a stop, sorted by time and limited per line + destination.
 * Path variants with the same destination count as one: the rider sees one row.
 * Considers yesterday's service day too, because GTFS trips after midnight
 * belong to the previous day (times above 24:00:00).
 */
export function nextDepartures(
  network: Network,
  stopId: string,
  now: Date,
  { perDirection = 2, horizonMinutes = 180 }: Options = {},
): Departure[] {
  const horizon = now.getTime() + horizonMinutes * 60 * 1000;
  const byDirection = new Map<string, Departure[]>();

  for (const pattern of network.patterns) {
    const stopIndexes = pattern.stopIds
      .map((id, index) => (id === stopId ? index : -1))
      .filter((index) => index >= 0);
    if (stopIndexes.length === 0) continue;

    const direction = `${pattern.routeId}|${pattern.headsign}`;
    const found = byDirection.get(direction) ?? [];
    byDirection.set(direction, found);
    for (const dayOffset of [-1, 0, 1]) {
      const serviceDay = addDays(startOfDay(now), dayOffset);
      const dayStart = serviceDayStart(serviceDay);
      const active = activeServiceIds(network, serviceDay);
      for (const trip of pattern.trips) {
        if (!active.has(trip.serviceId)) continue;
        for (const index of stopIndexes) {
          // The last stop of a pattern is an arrival, not a departure.
          if (index === pattern.stopIds.length - 1) continue;
          const seconds = trip.times[index];
          const at = new Date(dayStart + seconds * 1000);
          if (at.getTime() >= now.getTime() && at.getTime() <= horizon) {
            found.push({
              routeId: pattern.routeId,
              patternId: pattern.id,
              headsign: pattern.headsign,
              at,
            });
          }
        }
      }
    }
  }

  const byTime = (a: Departure, b: Departure) => a.at.getTime() - b.at.getTime();
  return [...byDirection.values()]
    .flatMap((found) => found.sort(byTime).slice(0, perDirection))
    .sort(byTime);
}

/** All departures of a pattern from its first stop on a given day, as seconds of the service day. */
export function timetableForDay(network: Network, patternId: string, date: Date): number[] {
  const pattern = network.patterns.find((p) => p.id === patternId);
  if (!pattern) return [];
  const active = activeServiceIds(network, startOfDay(date));
  return pattern.trips
    .filter((trip) => active.has(trip.serviceId))
    .map((trip) => trip.times[0])
    .sort((a, b) => a - b);
}

/** "08:05" from seconds of the service day (wraps past midnight). */
export function formatClock(seconds: number): string {
  const s = ((seconds % DAY_SECONDS) + DAY_SECONDS) % DAY_SECONDS;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** "ara", "4 min" or "08:05" for departures more than an hour away. */
export function formatWait(at: Date, now: Date): string {
  const minutes = Math.floor((at.getTime() - now.getTime()) / 60000);
  if (minutes <= 0) return 'ara';
  if (minutes < 60) return `${minutes} min`;
  return formatClock(at.getHours() * 3600 + at.getMinutes() * 60);
}

/** True when today is after the last date in the data. */
export function isDataExpired(network: Network, now: Date): boolean {
  return toGtfsDate(now) > network.validUntil;
}
