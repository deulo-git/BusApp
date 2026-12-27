import { datedTrips } from './active-trips';
import { distanceMeters } from './geo';
import { median } from './punctuality';
import type { Network, Stop } from './types';

export type Fix = { lat: number; lon: number; /** Epoch ms. */ at: number };
export type RideGuess = { routeId: string; headsign: string; delaySeconds: number; stops: number };

const NEAR_STOP_M = 45;
export const MIN_STOPS = 4;
const MIN_KMH = 9;
const MAX_EARLY_S = 3 * 60;
const MAX_LATE_S = 25 * 60;

/** When the phone was closest to each stop it passed. */
function passedStops(stops: Stop[], fixes: Fix[]): Map<string, number> {
  const passed = new Map<string, number>();
  for (const stop of stops) {
    let best = NEAR_STOP_M;
    for (const fix of fixes) {
      const d = distanceMeters(stop.lat, stop.lon, fix.lat, fix.lon);
      if (d <= best) {
        best = d;
        passed.set(stop.id, fix.at);
      }
    }
  }
  return passed;
}

/**
 * Guesses which bus the phone is on from its recent positions: it must have passed at
 * least four stops of a line in order, few skipped, faster than walking and close to a
 * scheduled trip. A car on the same streets looks the same, so the rider has to confirm.
 */
export function guessRide(network: Network, fixes: Fix[]): RideGuess | null {
  if (fixes.length < MIN_STOPS) return null;
  const passed = passedStops(network.stops, fixes);
  if (passed.size < MIN_STOPS) return null;
  const stopsById = new Map(network.stops.map((s) => [s.id, s]));
  const last = new Date(fixes[fixes.length - 1].at);

  const runs = new Map<string, number[]>();
  for (const pattern of network.patterns) {
    const run: number[] = [];
    pattern.stopIds.forEach((id, i) => {
      const at = passed.get(id);
      if (at !== undefined && (run.length === 0 || at > passed.get(pattern.stopIds[run[run.length - 1]])!)) run.push(i);
    });
    if (run.length < MIN_STOPS) continue;
    const [first, final] = [run[0], run[run.length - 1]];
    if (run.length / (final - first + 1) < 0.7) continue;
    let meters = 0;
    for (let i = first; i < final; i++) {
      const [a, b] = [stopsById.get(pattern.stopIds[i])!, stopsById.get(pattern.stopIds[i + 1])!];
      meters += distanceMeters(a.lat, a.lon, b.lat, b.lon);
    }
    const hours = (passed.get(pattern.stopIds[final])! - passed.get(pattern.stopIds[first])!) / 3600000;
    if (meters / 1000 / hours < MIN_KMH) continue;
    runs.set(pattern.id, run);
  }

  let best: RideGuess | null = null;
  for (const { pattern, trip, dayStart } of datedTrips(network, last, (p) => runs.has(p.id))) {
    const run = runs.get(pattern.id)!;
    const delaySeconds = Math.round(
      median(run.map((i) => (passed.get(pattern.stopIds[i])! - dayStart) / 1000 - trip.times[i])),
    );
    if (delaySeconds < -MAX_EARLY_S || delaySeconds > MAX_LATE_S) continue;
    const better =
      !best ||
      run.length > best.stops ||
      (run.length === best.stops && Math.abs(delaySeconds) < Math.abs(best.delaySeconds));
    if (better) best = { routeId: pattern.routeId, headsign: pattern.headsign, delaySeconds, stops: run.length };
  }
  return best;
}
