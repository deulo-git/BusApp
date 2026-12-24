/**
 * Builds the bundled demo data (src/data/network.json) from the fictional
 * feed in scripts/__fixtures__/gtfs. Lines M1/M2 are NOT real TMG lines.
 * Replace with real data: npm run import-gtfs
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { buildNetwork } from './gtfs/build-network';

const dir = resolve('scripts/__fixtures__/gtfs');
const files: Record<string, string> = {};
for (const name of readdirSync(dir)) files[name] = readFileSync(join(dir, name), 'utf8');

const network = { ...buildNetwork(files), isSample: true };
writeFileSync(resolve('src/data/network.json'), JSON.stringify(network));
console.log('Dades de mostra desades a src/data/network.json');
