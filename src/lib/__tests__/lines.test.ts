import { directionsForDay, linesFromStop } from '../lines';
import { nextDepartures } from '../schedule';
import type { Network, Pattern } from '../types';

const H = 3600;
const pattern = (id: string, headsign: string, stopIds: string[], serviceId: string, starts: number[]): Pattern => ({
  id,
  routeId: 'L',
  headsign,
  stopIds,
  shape: [],
  trips: starts.map((start) => ({ serviceId, times: stopIds.map((_, i) => start + i * 60) })),
});

const network: Network = {
  isSample: true,
  generatedAt: '',
  validUntil: '20271231',
  stops: ['A', 'B', 'C', 'D', 'E'].map((id) => ({ id, name: id, lat: 0, lon: 0 })),
  routes: [{ id: 'L', shortName: 'L', longName: '', color: '000000', textColor: 'FFFFFF' }],
  services: {
    WEEK: { days: [true, true, true, true, true, false, false], start: '20260101', end: '20271231', added: [], removed: [] },
    SUN: { days: [false, false, false, false, false, false, true], start: '20260101', end: '20271231', added: [], removed: [] },
  },
  patterns: [
    pattern('short', 'Hospital', ['B', 'C', 'D'], 'WEEK', [9 * H]),
    pattern('long', 'Hospital', ['A', 'B', 'C', 'D'], 'WEEK', [8 * H, 10 * H]),
    pattern('back', 'Centre', ['D', 'C', 'A'], 'WEEK', [8 * H]),
    pattern('sunday', 'Platja', ['A', 'E'], 'SUN', [9 * H, 9.25 * H, 9.5 * H]),
  ],
};
const monday = new Date(2026, 11, 21);

describe('directionsForDay', () => {
  it('merges path variants with the same destination', () => {
    const [hospital, centre, ...rest] = directionsForDay(network, 'L', monday);
    expect(rest).toEqual([]); // Platja only runs on Sunday
    expect(hospital.main.id).toBe('long');
    expect(hospital.hasVariants).toBe(true);
    expect(hospital.origins).toEqual([
      { stopId: 'A', times: [8 * H, 10 * H] },
      { stopId: 'B', times: [9 * H] },
    ]);
    expect(centre.hasVariants).toBe(false);
  });

  it('still shows the line on a day without service', () => {
    const saturday = directionsForDay(network, 'L', new Date(2026, 11, 26));
    expect(saturday).toHaveLength(3);
    expect(saturday.every((d) => d.origins.length === 0)).toBe(true);
  });
});

describe('linesFromStop', () => {
  it('lists each destination once and ignores arrivals', () => {
    expect(linesFromStop(network, 'C')).toEqual([{ route: network.routes[0], headsigns: ['Hospital', 'Centre'] }]);
    expect(linesFromStop(network, 'E')).toEqual([]);
  });
});

describe('nextDepartures with path variants', () => {
  it('limits per destination, not per variant', () => {
    const deps = nextDepartures(network, 'C', new Date(2026, 11, 21, 7, 0), { horizonMinutes: 300 });
    expect(deps.filter((d) => d.headsign === 'Hospital').map((d) => d.patternId)).toEqual(['long', 'short']);
  });
});
