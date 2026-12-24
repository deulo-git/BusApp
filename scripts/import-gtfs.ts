/**
 * Converts the TMG GTFS zip into src/data/network.json.
 *
 * 1. Download the "Transports Municipals del Gironès (TMG)" feed from the
 *    Spanish National Access Point: https://nap.transportes.gob.es
 * 2. Save it as data/gtfs.zip
 * 3. Run: npm run import-gtfs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { strFromU8, unzipSync } from 'fflate';

import { buildNetwork } from './gtfs/build-network';

const input = resolve(process.argv[2] ?? 'data/gtfs.zip');
const output = resolve('src/data/network.json');

const entries = unzipSync(readFileSync(input));
const files: Record<string, string> = {};
for (const [path, bytes] of Object.entries(entries)) {
  const name = path.split('/').pop();
  if (name?.endsWith('.txt')) files[name] = strFromU8(bytes);
}

const network = buildNetwork(files);
writeFileSync(output, JSON.stringify(network));

const tripCount = network.patterns.reduce((sum, p) => sum + p.trips.length, 0);
const withShape = network.patterns.filter((p) => p.shape.length > 0).length;
console.log(`Línies:     ${network.routes.map((r) => r.shortName).join(', ')}`);
console.log(`Parades:    ${network.stops.length}`);
console.log(`Recorreguts: ${network.patterns.length} (${withShape} amb forma al mapa)`);
console.log(`Expedicions: ${tripCount}`);
console.log(`Vàlid fins: ${network.validUntil}`);
console.log(`Desat a ${output}`);
