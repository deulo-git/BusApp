import { buildNetwork } from '../../../scripts/gtfs/build-network';
import { applyHolidays } from '../../../scripts/gtfs/holidays';
import { activeServiceIds } from '../schedule';
import type { Network } from '../types';
import { fixtureNetwork, loadFixtureFiles } from './fixture';

describe('applyHolidays', () => {
  it('replaces the weekday service with the holiday one', () => {
    const network: Network = structuredClone(fixtureNetwork);
    const newYear = new Date(2027, 0, 1); // Friday
    expect([...activeServiceIds(network, newYear)]).toEqual(['FEINER']);
    expect(applyHolidays(network, ['20270101'])).toEqual(['20270101']);
    expect([...activeServiceIds(network, newYear)]).toEqual(['FESTIU']);
  });

  it('respects dates the feed handles and dates outside its validity', () => {
    const network: Network = structuredClone(fixtureNetwork);
    expect(applyHolidays(network, ['20261225', '20300101'])).toEqual([]);
    expect(network).toEqual(fixtureNetwork);
  });
});

describe('buildNetwork clean-up', () => {
  it('drops services that already ended, with their trips', () => {
    const files = loadFixtureFiles();
    files['calendar.txt'] = files['calendar.txt'].replace(/(FESTIU,.*),20271231/, '$1,20260201');
    files['calendar_dates.txt'] = 'service_id,date,exception_type\n';
    const network = buildNetwork(files, '2026-12-24T00:00:00.000Z');
    expect(Object.keys(network.services)).toEqual(['FEINER']);
    expect(network.patterns.flatMap((p) => p.trips).every((t) => t.serviceId === 'FEINER')).toBe(true);
  });

  it('unifies headsigns that only differ in accents and collapses spaces in names', () => {
    const files = loadFixtureFiles();
    files['trips.txt'] = files['trips.txt'].replace("Estació d'Autobusos", "Estacio d'Autobusos");
    files['stops.txt'] = files['stops.txt'].replace('Plaça de', 'Plaça  de');
    const network = buildNetwork(files, '2026-12-24T00:00:00.000Z');
    const m1 = network.patterns.filter((p) => p.routeId === 'R1');
    expect(m1.map((p) => p.headsign).sort()).toEqual(["Estació d'Autobusos", 'Hospital']);
    expect(network.stops.find((s) => s.id === 'S2')?.name).toBe('Plaça de Catalunya');
  });
});
