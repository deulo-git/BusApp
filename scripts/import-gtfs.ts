/**
 * Converts the TMG GTFS feed into src/data/network.json.
 *
 * 1. Download the "Transports Municipals del Gironès (TMG)" feed from the
 *    Spanish National Access Point: https://nap.transportes.gob.es
 * 2. Save it as data/gtfs.zip
 * 3. Run: npm run import-gtfs
 *
 * The Salt lines (L3, L4, L9) come from the Generalitat's feed of intercity buses. Save it as
 * data/busos-interurbans.zip (dataset bca2-b4i3 of https://analisi.transparenciacatalunya.cat).
 * Read scripts/gtfs/teisa.ts before importing a newer one.
 *
 * Other zips, or folders with the unzipped .txt files, can be given instead:
 *    npm run import-gtfs -- path/to/tmg path/to/intercity
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { strFromU8, unzipSync } from 'fflate';

import { buildNetwork } from './gtfs/build-network';
import { applyHolidays, MISSING_HOLIDAYS } from './gtfs/holidays';
import { currentHeadsign } from '../src/lib/headsigns';
import { buildTeisa, mergeNetworks } from './gtfs/teisa';

const output = resolve('src/data/network.json');

function readFeed(input: string): Record<string, string> {
  const files: Record<string, string> = {};
  if (statSync(input).isDirectory()) {
    for (const name of readdirSync(input)) {
      if (name.endsWith('.txt')) files[name] = readFileSync(join(input, name), 'utf8');
    }
  } else {
    for (const [path, bytes] of Object.entries(unzipSync(readFileSync(input)))) {
      const name = path.split('/').pop();
      if (name?.endsWith('.txt')) files[name] = strFromU8(bytes);
    }
  }
  return files;
}

const tmg = buildNetwork(readFeed(resolve(process.argv[2] ?? 'data/gtfs.zip')));
for (const pattern of tmg.patterns) pattern.headsign = currentHeadsign(pattern.routeId, pattern.headsign);
const holidays = applyHolidays(tmg, MISSING_HOLIDAYS);
const teisa = buildTeisa(readFeed(resolve(process.argv[3] ?? 'data/busos-interurbans.zip')));
const network = mergeNetworks(tmg, teisa);
writeFileSync(output, JSON.stringify(network));

const tripCount = network.patterns.reduce((sum, p) => sum + p.trips.length, 0);
const withShape = network.patterns.filter((p) => p.shape.length > 0).length;
console.log(`Línies:     ${network.routes.map((r) => r.shortName).join(', ')}`);
console.log(`Parades:    ${network.stops.length}`);
console.log(`Recorreguts: ${network.patterns.length} (${withShape} amb forma al mapa)`);
console.log(`Expedicions: ${tripCount}`);
console.log(`Vàlid fins: ${network.validUntil}`);
console.log(`Festius afegits a mà: ${holidays.join(', ') || 'cap'}`);
console.log(`Desat a ${output}`);
