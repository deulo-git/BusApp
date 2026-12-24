import { distanceMeters, formatDistance, nearestStops } from '../geo';
import { matches, normalize, search } from '../search';
import { fixtureNetwork as network } from './fixture';

describe('search', () => {
  it('ignores accents and case', () => {
    expect(normalize('Plaça de Catalunya')).toBe('placa de catalunya');
    expect(search(network, 'placa cat').stops.map((s) => s.id)).toEqual(['S2']);
  });

  it('finds lines by number with or without the letter', () => {
    expect(search(network, 'M1').routes.map((r) => r.id)).toEqual(['R1']);
    expect(search(network, 'm2').routes.map((r) => r.id)).toEqual(['R2']);
  });

  it('finds stops by the name the user gave them', () => {
    const [stop] = network.stops;
    expect(search(network, 'casa meva', { [normalize(stop.name)]: 'Casa meva' }).stops.map((s) => s.name)).toContain(stop.name);
  });

  it('understands abbreviations both ways and skips link words', () => {
    for (const query of ['plaça de salt', 'pl salt', 'plaza salt', 'salt']) expect(matches(query, 'Pl. de Salt')).toBe(true);
    expect(matches('avinguda sant narcis', 'av. St. Narcís 5')).toBe(true);
    expect(matches('st narcis', 'av. Sant Narcís - c. Bilbao')).toBe(true);
    expect(matches('carrer de barcelona', 'c. Barcelona 41')).toBe(true);
    expect(matches('carrer salt', 'Pl. de Salt')).toBe(false);
  });

  it('returns nothing for an empty query', () => {
    expect(search(network, '   ')).toEqual({ routes: [], stops: [] });
  });
});

describe('geo', () => {
  it('measures short distances', () => {
    const d = distanceMeters(41.9792, 2.8171, 41.984, 2.8234);
    expect(d).toBeGreaterThan(700);
    expect(d).toBeLessThan(800);
  });

  it('returns the nearest stops within range', () => {
    const near = nearestStops(network.stops, 41.9793, 2.8172, { limit: 2, maxMeters: 1000 });
    expect(near[0].id).toBe('S1');
    expect(near).toHaveLength(2);
  });

  it('formats distances in Catalan', () => {
    expect(formatDistance(123)).toBe('120 m');
    expect(formatDistance(1234)).toBe('1,2 km');
  });
});
