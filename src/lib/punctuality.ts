import { nextDepartures } from './schedule';
import type { Network } from './types';

/** One bus seen by this phone: how late it was against the timetable. */
export type Observation = { routeId: string; headsign: string; delaySeconds: number; at: number };

export const MIN_SAMPLES = 5;
const LATE_SECONDS = 2 * 60;
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

export type Punctuality = { samples: number; late: number; /** Median delay in whole minutes, negative when early. */ typicalMinutes: number };

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** What the last 90 days say about a line towards a destination. `late` counts delays above 2 minutes. */
export function punctuality(all: Observation[], routeId: string, headsign: string, now: Date): Punctuality {
  const delays = all
    .filter((o) => o.routeId === routeId && o.headsign === headsign && now.getTime() - o.at <= MAX_AGE_MS)
    .map((o) => o.delaySeconds);
  return {
    samples: delays.length,
    late: delays.filter((d) => d > LATE_SECONDS).length,
    typicalMinutes: delays.length ? Math.round(median(delays) / 60) : 0,
  };
}

/** Delay of a bus that is at the stop right now, against the closest scheduled one. Null if none is close. */
export function delayNow(network: Network, stopId: string, bus: { routeId: string; headsign: string }, now: Date): number | null {
  const delays = nextDepartures(network, stopId, now, { bus, perDirection: 50, pastMinutes: 25, horizonMinutes: 4 })
    .map((d) => (now.getTime() - d.at.getTime()) / 1000)
    .sort((a, b) => Math.abs(a) - Math.abs(b));
  return delays.length ? Math.round(delays[0]) : null;
}
