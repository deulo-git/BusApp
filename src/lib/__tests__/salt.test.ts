import { mergeNetworks } from '../../../scripts/gtfs/teisa';
import { network } from '../../data';
import { activeServiceIds } from '../schedule';
import { isInterrupted } from '../active-trips';
import { toGtfsDate } from '../service-day';
import type { Network } from '../types';
import { fixtureNetwork } from './fixture';

/** First-stop departures of a Salt line on a date, as the app shows them. */
function departures(line: string, headsign: string, date: Date): string[] {
  const active = activeServiceIds(network, date);
  return network.patterns
    .filter((p) => p.routeId === line && p.headsign === headsign)
    .flatMap((p) => p.trips.filter((t) => active.has(t.serviceId) && !isInterrupted(t, p.routeId, toGtfsDate(date), network.interruptions)))
    .map((t) => t.times[0] / 60)
    .sort((a, b) => a - b)
    .map((m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`);
}

describe('Salt lines', () => {
  it('follow the special Christmas timetable of TEISA', () => {
    for (const day of [new Date(2026, 11, 25), new Date(2027, 0, 1), new Date(2027, 0, 6)]) {
      expect(departures('L3', 'Girona', day)).toEqual(
        '8:15 9:00 9:45 10:30 11:15 17:15 17:45 18:15 18:45 19:15 19:45 20:15 20:45 21:15 21:45 22:15'.split(' '),
      );
      expect(departures('L3', 'Salt', day)).toEqual(
        '8:35 9:20 10:05 10:50 11:35 17:05 17:35 18:05 18:35 19:05 19:35 20:05 20:35 21:05 21:35 22:05'.split(' '),
      );
      expect(departures('L4', 'Girona', day)).toEqual([]);
      expect(departures('L9', 'Salt', day)).toEqual([]);
    }
  });

  it('run all three on weekdays and only L3 on Sundays', () => {
    const monday = new Date(2027, 0, 11);
    expect(departures('L3', 'Salt', monday)).toHaveLength(90);
    expect(departures('L4', 'Salt', monday)).toHaveLength(61);
    expect(departures('L9', 'Salt', monday)).toHaveLength(58);
    const sunday = new Date(2027, 0, 10);
    expect(departures('L3', 'Salt', sunday)).toHaveLength(23);
    expect(departures('L4', 'Salt', sunday)).toEqual([]);
  });
});

describe('mergeNetworks', () => {
  it('keeps shared stops once, with the first name, and the shortest validity', () => {
    const other: Network = structuredClone(fixtureNetwork);
    other.stops = [{ ...other.stops[0], name: 'Other' }, { ...other.stops[0], id: 'X' }];
    other.validUntil = '20270601';
    const merged = mergeNetworks(fixtureNetwork, other);
    expect(merged.stops).toEqual([...fixtureNetwork.stops, other.stops[1]]);
    expect(merged.validUntil).toBe('20270601');
  });
});
