import { datedTrips, isInterrupted } from './active-trips';
import { DAY_SECONDS, activeServiceIds, startOfDay, toGtfsDate } from './service-day';
import type { Departure, Network } from './types';

export { activeServiceIds, isServiceActive, toGtfsDate } from './service-day';

type Options = {
  /** Maximum departures per line + destination. */
  perDirection?: number;
  /** Only look this far ahead. */
  horizonMinutes?: number;
  /** Also include departures this far in the past. */
  pastMinutes?: number;
  /** Only this line and destination. */
  bus?: { routeId: string; headsign: string };
};

/**
 * Next departures from a stop, sorted by time and limited per line + destination.
 * Path variants with the same destination count as one: the rider sees one row.
 */
export function nextDepartures(
  network: Network,
  stopId: string,
  now: Date,
  { perDirection = 2, horizonMinutes = 180, pastMinutes = 0, bus }: Options = {},
): Departure[] {
  const from = now.getTime() - pastMinutes * 60 * 1000;
  const horizon = now.getTime() + horizonMinutes * 60 * 1000;
  const byDirection = new Map<string, Departure[]>();

  const trips = datedTrips(
    network,
    now,
    (p) => p.stopIds.includes(stopId) && (!bus || (p.routeId === bus.routeId && p.headsign === bus.headsign)),
  );
  for (const { pattern, trip, dayStart } of trips) {
    const direction = `${pattern.routeId}|${pattern.headsign}`;
    const found = byDirection.get(direction) ?? [];
    byDirection.set(direction, found);
    pattern.stopIds.forEach((id, index) => {
      // The last stop of a pattern is an arrival, not a departure.
      if (id !== stopId || index === pattern.stopIds.length - 1) return;
      const at = dayStart + trip.times[index] * 1000;
      if (at < from || at > horizon) return;
      found.push({ routeId: pattern.routeId, patternId: pattern.id, headsign: pattern.headsign, at: new Date(at) });
    });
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
    .filter((trip) => active.has(trip.serviceId) && !isInterrupted(trip, pattern.routeId, toGtfsDate(date), network.interruptions))
    .map((trip) => trip.times[0])
    .sort((a, b) => a - b);
}

/**
 * Minutes between buses when they come at a steady pace ("every 15 min"), or null when
 * the gaps differ by more than two minutes or there are too few to tell.
 */
export function steadyInterval(times: Date[]): number | null {
  const gaps = times.slice(1).map((at, i) => Math.round((at.getTime() - times[i].getTime()) / 60000));
  if (gaps.length < 3 || Math.max(...gaps) - Math.min(...gaps) > 2) return null;
  const average = Math.round(gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length);
  return average > 0 ? average : null;
}

/** "08:05" from seconds of the service day (wraps past midnight). */
export function formatClock(seconds: number): string {
  const s = ((seconds % DAY_SECONDS) + DAY_SECONDS) % DAY_SECONDS;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** "08:05" from an absolute time. */
export function clockOf(at: Date): string {
  return formatClock(at.getHours() * 3600 + at.getMinutes() * 60);
}

export function minutesUntil(at: Date, now: Date): number {
  return Math.floor((at.getTime() - now.getTime()) / 60000);
}

/** Less than this and the bus is about to come. */
const SOON_MINUTES = 5;
export const isSoon = (at: Date, now: Date) => minutesUntil(at, now) < SOON_MINUTES;

/** "ara" (or `nowLabel`), "4 min" or "08:05" for departures more than an hour away. */
export function formatWait(at: Date, now: Date, nowLabel = 'ara'): string {
  const minutes = minutesUntil(at, now);
  if (minutes <= 0) return nowLabel;
  if (minutes < 60) return `${minutes} min`;
  return clockOf(at);
}

/** True when a clock time alone would be misread: the bus is not today. */
export function isAnotherDay(at: Date, now: Date): boolean {
  return minutesUntil(at, now) >= 60 && toGtfsDate(at) !== toGtfsDate(now);
}

/** True when today is after the last date in the data. */
export function isDataExpired(network: Network, now: Date): boolean {
  return toGtfsDate(now) > network.validUntil;
}
