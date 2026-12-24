import { directRides, placesOf, ridePath } from '../journeys';
import { routeKind } from '../route-kind';
import type { Network } from '../types';

const lon = (i: number) => 2.8 + i * 0.01;
const network: Network = {
  isSample: true,
  generatedAt: '',
  validUntil: '20271231',
  stops: ['A', 'B', 'C', 'D'].map((id, i) => ({ id, name: id, lat: 41.98, lon: lon(i) })),
  routes: [{ id: 'L', shortName: 'L', longName: '', color: '000000', textColor: 'FFFFFF' }],
  services: { ALL: { days: [true, true, true, true, true, true, true], start: '20260101', end: '20271231', added: [], removed: [] } },
  patterns: [
    {
      id: 'p',
      routeId: 'L',
      headsign: 'D',
      stopIds: ['A', 'B', 'C', 'D'],
      shape: [0, 0.5, 1, 1.5, 2, 2.5, 3].map((i): [number, number] => [41.98, lon(i)]),
      trips: [{ serviceId: 'ALL', times: [36000, 36060, 36120, 36180] }],
    },
  ],
};
const places = placesOf(network);
const ride = directRides(network, places.get('b')!, places.get('c')!, new Date(2026, 11, 21, 9))[0];

it('marks the first stop, the last one and those on the way', () => {
  expect([0, 1, 2, 3].map((i) => routeKind(i, 4))).toEqual(['start', 'middle', 'middle', 'end']);
});

describe('ridePath', () => {
  it('draws only the part travelled', () => {
    expect(ride.stopIds).toEqual(['B', 'C']);
    expect(ridePath(network, ride).map((p) => p[1])).toEqual([1, 1.5, 2].map(lon));
  });
  it('goes straight from stop to stop without a shape', () => {
    const bare = { ...network, patterns: [{ ...network.patterns[0], shape: [] }] };
    expect(ridePath(bare, ride)).toEqual([
      [41.98, lon(1)],
      [41.98, lon(2)],
    ]);
  });
});
