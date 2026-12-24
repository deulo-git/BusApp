import { formatClock, formatWait, isDataExpired, nextDepartures, timetableForDay } from '../schedule';
import { fixtureNetwork as network } from './fixture';

// Months are 0-based in JS: new Date(2026, 11, 21) = Monday 21 December 2026.
const monday = (h: number, m: number) => new Date(2026, 11, 21, h, m);

describe('nextDepartures', () => {
  it('returns the next two buses per line and direction, soonest first', () => {
    const deps = nextDepartures(network, 'S2', monday(8, 0));
    const m1ToHospital = deps.filter((d) => d.routeId === 'R1' && d.headsign === 'Hospital');
    expect(m1ToHospital).toHaveLength(2);
    // M1 leaves S1 every 15 min from 06:30 and reaches S2 4 min later: 08:04 and 08:19.
    expect(m1ToHospital.map((d) => formatWait(d.at, monday(8, 0)))).toEqual(['4 min', '19 min']);
    const times = deps.map((d) => d.at.getTime());
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  it('never offers the last stop of a pattern as a departure', () => {
    const deps = nextDepartures(network, 'S4', monday(8, 0));
    expect(deps.every((d) => d.headsign !== 'Hospital')).toBe(true);
  });

  it('uses the holiday service on a removed weekday (Christmas)', () => {
    const christmas = new Date(2026, 11, 25, 9, 0); // Friday, FEINER removed, FESTIU added
    const deps = nextDepartures(network, 'S1', christmas, { perDirection: 1 });
    expect(deps.map((d) => d.routeId)).toEqual(['R1']); // M2 only runs on FEINER
  });

  it('includes trips after midnight from the previous service day', () => {
    // A FEINER trip leaves S2 at 24:30 on Monday = 00:30 on Tuesday.
    const deps = nextDepartures(network, 'S2', new Date(2026, 11, 22, 0, 20), { perDirection: 1 });
    const late = deps.find((d) => d.routeId === 'R2');
    expect(late?.at).toEqual(new Date(2026, 11, 22, 0, 30));
  });

  // Only meaningful where clocks change (Europe/Madrid); passes trivially in UTC.
  it.each([
    ['spring', new Date(2027, 2, 28, 8, 0)],
    ['autumn', new Date(2027, 9, 31, 8, 0)],
  ])('keeps clock times on the %s clock change', (_, morning) => {
    const outbound = network.patterns.find((p) => p.routeId === 'R1' && p.headsign === 'Hospital')!;
    const expected = timetableForDay(network, outbound.id, morning).filter((t) => t >= 8 * 3600)[0];
    const first = nextDepartures(network, 'S1', morning).find((d) => d.headsign === 'Hospital')!;
    expect(formatClock(first.at.getHours() * 3600 + first.at.getMinutes() * 60)).toBe(formatClock(expected));
  });

  it('returns nothing when no bus comes within the horizon', () => {
    expect(nextDepartures(network, 'S1', new Date(2026, 11, 21, 3, 0), { horizonMinutes: 60 })).toEqual([]);
  });
});

describe('timetableForDay', () => {
  it('lists departures from the first stop for that day', () => {
    const outbound = network.patterns.find((p) => p.routeId === 'R1' && p.headsign === 'Hospital')!;
    const times = timetableForDay(network, outbound.id, monday(12, 0)).map(formatClock);
    expect(times[0]).toBe('06:30');
    expect(times.at(-1)).toBe('22:00');
  });
});

describe('formatting', () => {
  it('formats clocks past midnight', () => {
    expect(formatClock(24 * 3600 + 30 * 60)).toBe('00:30');
  });
  it('shows a clock time for waits over an hour', () => {
    expect(formatWait(monday(9, 30), monday(8, 0))).toBe('09:30');
    expect(formatWait(monday(8, 0), monday(8, 0))).toBe('ara');
  });
  it('detects expired data', () => {
    expect(isDataExpired(network, new Date(2028, 0, 1))).toBe(true);
    expect(isDataExpired(network, monday(8, 0))).toBe(false);
  });
});
