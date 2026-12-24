import { activeServiceIds, addDays, serviceDayStart, startOfDay, toGtfsDate } from './service-day';
import type { Interruption, Network, Pattern, Trip } from './types';

export type DatedTrip = { pattern: Pattern; trip: Trip; /** Epoch ms that the trip's times count from. */ dayStart: number };

/** On days with an interruption only trips already under way finish; the rest do not run. */
export function isInterrupted(trip: Trip, routeId: string, serviceDate: string, interruptions: Interruption[] = []): boolean {
  return interruptions.some(
    (i) => i.date === serviceDate && trip.times[0] >= i.from && trip.times[0] < i.to && (!i.lines?.length || i.lines.includes(routeId)),
  );
}

/**
 * Trips of yesterday's, today's and tomorrow's service days. Yesterday counts because
 * GTFS trips after midnight belong to the previous day (times above 24:00:00).
 */
export function datedTrips(network: Network, now: Date, accept: (pattern: Pattern) => boolean): DatedTrip[] {
  const patterns = network.patterns.filter(accept);
  if (patterns.length === 0) return [];
  return [-1, 0, 1].flatMap((offset) => {
    const day = addDays(startOfDay(now), offset);
    const date = toGtfsDate(day);
    const dayStart = serviceDayStart(day);
    const active = activeServiceIds(network, day);
    return patterns.flatMap((pattern) =>
      pattern.trips
        .filter((trip) => active.has(trip.serviceId) && !isInterrupted(trip, pattern.routeId, date, network.interruptions))
        .map((trip) => ({ pattern, trip, dayStart })),
    );
  });
}
