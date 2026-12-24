/**
 * Converts the TMG GTFS feed into src/data/network.json.
 *
 * 1. Download the "Transports Municipals del Gironès (TMG)" feed from the
 *    Spanish National Access Point: https://nap.transportes.gob.es
 * 2. Save it as data/gtfs.zip
 * 3. Run: npm run import-gtfs
 *
 * Another zip, or a folder with the unzipped .txt files, can be given instead:
 *    npm run import-gtfs -- path/to/feed
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { strFromU8, unzipSync } from 'fflate';

import { buildNetwork } from './gtfs/build-network';
import { applyHolidays, MISSING_HOLIDAYS } from './gtfs/holidays';

const input = resolve(process.argv[2] ?? 'data/gtfs.zip');
const output = resolve('src/data/network.json');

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

const network = buildNetwork(files);
const holidays = applyHolidays(network, MISSING_HOLIDAYS);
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
