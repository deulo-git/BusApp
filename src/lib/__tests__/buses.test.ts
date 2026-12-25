import { textOn } from '../color';
import { directLines, directRides, nearestPlaces, originsFor, placesOf, reachableFrom, wayBack } from '../journeys';
import { currentNotices, effectsOn, interruptionsOf, isAffected, pastNotices, type Notice } from '../notices';
import { delayNow, punctuality, type Observation } from '../punctuality';
import { currentHeadsign } from '../headsigns';
import { guessRide, type Fix } from '../ride';
import { isAnotherDay, isSoon, nextDepartures, steadyInterval, timetableForDay } from '../schedule';
import type { Network } from '../types';

const allDays: Network['services'][string]['days'] = [true, true, true, true, true, true, true];
const H = 3600;

/** Six stops about 330 m apart on a street, one line each way every 15 minutes, 2 minutes per stop. */
const ids = ['A', 'B', 'C', 'D', 'E', 'F'];
const starts = Array.from({ length: 60 }, (_, i) => 7 * H + i * 900);
const network: Network = {
  isSample: true,
  generatedAt: '',
  validUntil: '20271231',
  stops: ids.map((id, i) => ({ id, name: id === 'F' ? 'Pl. Final' : `Parada ${id}`, lat: 41.98 + i * 0.003, lon: 2.82 })),
  routes: [],
  patterns: [
    { id: 'out', routeId: 'L1', headsign: 'Nord', stopIds: ids, shape: [], trips: starts.map((s) => ({ serviceId: 'S', times: ids.map((_, i) => s + i * 120) })) },
    { id: 'back', routeId: 'L1', headsign: 'Sud', stopIds: [...ids].reverse(), shape: [], trips: starts.map((s) => ({ serviceId: 'S', times: ids.map((_, i) => s + i * 120) })) },
  ],
  services: { S: { days: allDays, start: '20260101', end: '20271231', added: [], removed: [] } },
};
const at = (h: number, m: number, s = 0) => new Date(2026, 11, 24, h, m, s);
const north = { routeId: 'L1', headsign: 'Nord' };

describe('directLines', () => {
  it('names the lines that go there, also when none runs that day', () => {
    const places = placesOf(network);
    const idle = { ...network, routes: [{ id: 'L1', shortName: 'L1', longName: '', color: '', textColor: '' }], services: {} };
    expect(directLines(idle, places.get('parada a')!, places.get('parada c')!)).toEqual(['L1']);
    expect(directLines(idle, places.get('parada a')!, places.get('parada a')!)).toEqual([]);
  });
});

describe('isSoon', () => {
  it('is true with less than 5 minutes left', () => {
    expect(isSoon(at(8, 5), at(8, 0, 1))).toBe(true);
    expect(isSoon(at(8, 5), at(8, 0))).toBe(false);
  });
});

describe('steadyInterval', () => {
  const times = (...minutes: number[]) => minutes.map((m) => at(8, m));
  it('reports a steady pace', () => {
    expect(steadyInterval(times(0, 15, 30, 45))).toBe(15);
    expect(steadyInterval(times(0, 15, 31, 45))).toBe(15);
  });
  it('says nothing when gaps differ or are too few', () => {
    expect(steadyInterval(times(0, 10, 30, 45))).toBeNull();
    expect(steadyInterval(times(0, 15))).toBeNull();
  });
});

describe('isAnotherDay', () => {
  it('warns only when the clock time belongs to tomorrow', () => {
    expect(isAnotherDay(new Date(2026, 11, 25, 10), at(15, 0))).toBe(true);
    expect(isAnotherDay(at(18, 0), at(15, 0))).toBe(false);
    expect(isAnotherDay(new Date(2026, 11, 25, 0, 5), at(23, 50))).toBe(false); // shown as minutes
  });
});

describe('interruptions', () => {
  const cut: Network = { ...network, interruptions: [{ date: '20261224', from: 20.5 * H, to: 30 * H }] };
  it('hides trips that start inside the gap and keeps those under way', () => {
    const next = nextDepartures(cut, 'E', at(20, 20), { bus: north, perDirection: 9 });
    expect(next.map((d) => d.at.getMinutes())).toEqual([23]); // left the first stop at 20:15
    expect(nextDepartures(network, 'E', at(20, 20), { bus: north, perDirection: 9 }).length).toBeGreaterThan(1);
  });
  it('leaves other lines alone', () => {
    const other: Network = { ...network, interruptions: [{ date: '20261224', from: 20.5 * H, to: 30 * H, lines: ['L3'] }] };
    expect(nextDepartures(other, 'E', at(20, 20), { bus: north, perDirection: 9 }).length).toBeGreaterThan(1);
  });
  it('applies to the timetable of that day only', () => {
    expect(Math.max(...timetableForDay(cut, 'out', at(12, 0)))).toBe(20.25 * H);
    expect(Math.max(...timetableForDay(cut, 'out', new Date(2026, 11, 23)))).toBeGreaterThan(20.5 * H);
  });
});

describe('directRides', () => {
  const places = placesOf(network);
  const [b, f] = [places.get('parada b')!, places.get('pl final')!];
  it('gives departure and arrival in the right direction', () => {
    const [ride] = directRides(network, b, f, at(8, 0));
    expect(ride).toMatchObject({ routeId: 'L1', headsign: 'Nord', fromStopId: 'B' });
    expect(ride.departs).toEqual(at(8, 2));
    expect(ride.arrives).toEqual(at(8, 10));
    expect(directRides(network, f, b, at(8, 0))[0].headsign).toBe('Sud');
  });
  it('knows from which places there is a bus, the reverse of what is reachable', () => {
    for (const to of places.values()) {
      const expected = [...places.values()].filter((p) => reachableFrom(network, p).has(to.key)).map((p) => p.key);
      expect([...originsFor(network, to)].sort()).toEqual(expected.sort());
    }
  });
  it('knows which places are reachable', () => {
    expect(reachableFrom(network, b).has('pl final')).toBe(true);
    expect(reachableFrom(network, b).has('parada b')).toBe(false);
  });
});

describe('nearestPlaces', () => {
  it('skips closer stops without a bus to the destination', () => {
    const oneWay: Network = { ...network, patterns: network.patterns.filter((p) => p.headsign === 'Nord') };
    const places = placesOf(oneWay);
    const origins = originsFor(oneWay, places.get('parada b')!);
    const near = nearestPlaces(oneWay, new Map([...places].filter(([key]) => origins.has(key))), 41.99, 2.82, 3);
    expect(near.map((n) => n.place.key)).toEqual(['parada a']);
  });
  it('gives each name once, closest first', () => {
    const twoSides: Network = { ...network, stops: [...network.stops, { id: 'B2', name: 'Parada B', lat: 41.9831, lon: 2.82 }] };
    const near = nearestPlaces(twoSides, placesOf(twoSides), 41.983, 2.82, 3);
    expect(near.map((n) => n.place.key)).toEqual(['parada b', 'parada a', 'parada c']);
    expect(near[0].distance).toBeLessThan(1);
  });
});

describe('punctuality', () => {
  const now = at(12, 0);
  const seen = (delaySeconds: number, daysAgo = 1): Observation => ({ ...north, delaySeconds, at: now.getTime() - daysAgo * 86400000 });
  it('counts late buses and the typical delay of the last 90 days', () => {
    expect(punctuality([seen(0), seen(60), seen(180), seen(240), seen(300), seen(1200, 100)], 'L1', 'Nord', now)).toEqual({
      samples: 5,
      late: 3,
      typicalMinutes: 3,
    });
    expect(punctuality([seen(180)], 'L1', 'Sud', now).samples).toBe(0);
  });
  it('compares a bus at the stop with the closest scheduled one', () => {
    expect(delayNow(network, 'B', north, at(8, 5))).toBe(180);
    expect(delayNow(network, 'B', north, at(8, 1))).toBe(-60);
    expect(delayNow(network, 'B', north, at(3, 0))).toBeNull();
  });
});

describe('guessRide', () => {
  /** Positions every 10 s along the street, `minutesPerStop` between stops. */
  const travel = (start: Date, minutesPerStop: number, reverse = false): Fix[] => {
    const total = 4 * minutesPerStop * 60;
    return Array.from({ length: Math.floor(total / 10) + 1 }, (_, i) => {
      const progress = (i * 10) / (minutesPerStop * 60);
      return { lat: 41.98 + (reverse ? 5 - progress : progress) * 0.003, lon: 2.82, at: start.getTime() + i * 10000 };
    });
  };
  it('recognises the line, direction and delay', () => {
    expect(guessRide(network, travel(at(8, 3), 2))).toMatchObject({ ...north, stops: 5, delaySeconds: 180 });
    expect(guessRide(network, travel(at(8, 0), 2, true))).toMatchObject({ headsign: 'Sud', delaySeconds: 0 });
  });
  it('ignores walking, standing still and other streets', () => {
    expect(guessRide(network, travel(at(8, 0), 5))).toBeNull();
    expect(guessRide(network, travel(at(8, 0), 2).map((f) => ({ ...f, lat: 41.98 })))).toBeNull();
    expect(guessRide(network, travel(at(8, 0), 2).map((f) => ({ ...f, lon: 2.83 })))).toBeNull();
  });
});

describe('currentNotices', () => {
  const text = { ca: '', es: '', en: '' };
  const notice = (id: string, from: string, to: string): Notice => ({ id, from, to, updated: '2026-12-24T10:00', lines: [], title: text, effects: [] });
  it('keeps current and upcoming ones', () => {
    const all = [notice('soon', '20270102', '20270103'), notice('now', '20261220', '20261224'), notice('old', '20261201', '20261223'), notice('far', '20270301', '20270302')];
    expect(currentNotices(all, at(9, 0)).map((n) => n.id)).toEqual(['now', 'soon']);
  });
  it('lists the ones that are over, latest first', () => {
    const all = [notice('older', '20261001', '20261002'), notice('now', '20261220', '20261224'), notice('old', '20261201', '20261223')];
    expect(pastNotices(all, at(9, 0)).map((n) => n.id)).toEqual(['old', 'older']);
  });
  it('warns on the affected day and line only, and cuts the timetable', () => {
    const cut = { from: 20 * H, to: 30 * H };
    const works = { ...notice('works', '20261224', '20261225'), lines: ['L1'], effects: [{ date: '20261224', text, noDepartures: cut }, { date: '20261225', text }] };
    expect(effectsOn([works], '20261224', ['L1'])).toHaveLength(1);
    expect(effectsOn([works], '20261224', ['L2'])).toHaveLength(0);
    expect(effectsOn([works], '20261226', ['L1'])).toHaveLength(0);
    expect(interruptionsOf([works])).toEqual([{ date: '20261224', ...cut, lines: ['L1'] }]);
  });
});

describe('textOn', () => {
  it('uses dark text on light line colours', () => {
    expect(textOn('1E5AFF')).toBe('#FFFFFF');
    expect(textOn('FF2AB1')).toBe('#0B0E0C');
  });
});

describe('wayBack', () => {
  it('swaps the two stops when there is a direct bus', () => {
    const places = placesOf(network);
    const [a, d] = [places.get('parada a')!, places.get('parada d')!];
    expect(wayBack(network, places, a, d)).toEqual({ from: d, to: a });
  });
  it('uses the stop across the street when the same one has no bus back', () => {
    const across: Network = {
      ...network,
      stops: [...network.stops, { id: 'D2', name: 'Davant de D', lat: 41.9891, lon: 2.8202 }],
      patterns: network.patterns.map((p) => (p.id === 'back' ? { ...p, stopIds: p.stopIds.map((id) => (id === 'D' ? 'D2' : id)) } : p)),
    };
    const places = placesOf(across);
    const back = wayBack(across, places, places.get('parada a')!, places.get('parada d')!);
    expect([back.from.name, back.to.name]).toEqual(['Davant de D', 'Parada A']);
  });
});

describe('isAffected', () => {
  const text = { ca: '', es: '', en: '' };
  const one = (effect: object): Notice[] => [{ id: 'x', from: '20261224', to: '20261224', updated: '', lines: ['L1'], title: text, effects: [{ date: '20261224', text, ...effect }] }];
  it('marks the whole day, or only from the time things change', () => {
    expect(isAffected(one({}), at(8, 0), 'L1')).toBe(true);
    expect(isAffected(one({ from: 19.5 * H }), at(8, 0), 'L1')).toBe(false);
    expect(isAffected(one({ from: 19.5 * H }), at(19, 45), 'L1')).toBe(true);
    expect(isAffected(one({}), at(8, 0), 'L3')).toBe(false);
  });
});

describe('currentHeadsign', () => {
  it('gives one name to the L7 that ends at Torre Gironella any day', () => {
    expect(currentHeadsign('L7', 'Campus Barri Vell - Torre Gironella')).toBe('Torre Gironella');
    expect(currentHeadsign('L7', 'Can Gibert del Pla')).toBe('Can Gibert del Pla');
  });
});
