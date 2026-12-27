import { type Favourite, alarmsOnlyOf } from '../favourite-alarms';
import { type Place, placesOf } from '../journeys';
import { fixtureNetwork as network } from './fixture';

const places = placesOf(network);
const pattern = network.patterns[0];
const placeAt = (i: number): Place => [...places.values()].find((p) => p.stopIds.includes(pattern.stopIds[i]))!;
const last = pattern.stopIds.length - 1;
const alarm = { stopId: pattern.stopIds[0], routeId: pattern.routeId, headsign: pattern.headsign };
const whole: Favourite = { journey: { from: placeAt(0).key, to: placeAt(last).key } };
const part: Favourite = { journey: { from: placeAt(0).key, to: placeAt(1).key } };

describe('alarmsOnlyOf', () => {
  it('takes the alarms of the trip removed', () => {
    expect(alarmsOnlyOf(network, places, [alarm], whole, [])).toEqual([alarm]);
  });

  it('leaves those that another favourite still shows', () => {
    expect(alarmsOnlyOf(network, places, [alarm], whole, [part])).toEqual([]);
    expect(alarmsOnlyOf(network, places, [alarm], whole, [{ bus: alarm }])).toEqual([]);
  });

  it('leaves the alarms of other buses', () => {
    expect(alarmsOnlyOf(network, places, [{ ...alarm, headsign: 'Elsewhere' }, { ...alarm, stopId: pattern.stopIds[last] }], whole, [])).toEqual([]);
  });
});
