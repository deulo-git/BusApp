import { buildNetwork, parseCsv, parseGtfsTime } from '../../../scripts/gtfs/build-network';
import { fixtureNetwork as network, loadFixtureFiles } from './fixture';

describe('parseCsv', () => {
  it('handles quotes, escaped quotes, commas, CRLF and BOM', () => {
    const rows = parseCsv('\uFEFFa,b\r\n"x, ""y""",2\r\n');
    expect(rows).toEqual([{ a: 'x, "y"', b: '2' }]);
  });
});

describe('parseGtfsTime', () => {
  it('accepts times past midnight', () => {
    expect(parseGtfsTime('25:10:00')).toBe(25 * 3600 + 600);
  });
});

describe('buildNetwork', () => {
  it('keeps only boarding stops that some trip uses', () => {
    expect(network.stops.map((s) => s.id).sort()).toEqual(['S1', 'S2', 'S3', 'S4', 'S5']);
    expect(network.stops.find((s) => s.id === 'S3')?.name).toBe('Pont de l\'Aigua, Parada "Nord"');
  });

  it('groups trips into patterns per direction', () => {
    const m1 = network.patterns.filter((p) => p.routeId === 'R1');
    expect(m1.map((p) => p.headsign).sort()).toEqual(["Estació d'Autobusos", 'Hospital']);
    const outbound = m1.find((p) => p.headsign === 'Hospital')!;
    expect(outbound.stopIds).toEqual(['S1', 'S2', 'S3', 'S4']);
    expect(outbound.shape.length).toBe(6);
  });

  it('reads calendar exceptions and the last valid date', () => {
    expect(network.services.FEINER.removed).toContain('20261225');
    expect(network.services.FESTIU.added).toContain('20261225');
    expect(network.validUntil).toBe('20271231');
  });

  it('fails clearly when a required file is missing', () => {
    const files = loadFixtureFiles();
    delete files['stops.txt'];
    expect(() => buildNetwork(files)).toThrow('Falta stops.txt');
  });
});
