import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildNetwork } from '../../../scripts/gtfs/build-network';

const dir = join(__dirname, '../../../scripts/__fixtures__/gtfs');

export function loadFixtureFiles(): Record<string, string> {
  const files: Record<string, string> = {};
  for (const name of readdirSync(dir)) files[name] = readFileSync(join(dir, name), 'utf8');
  return files;
}

export const fixtureNetwork = buildNetwork(loadFixtureFiles(), '2026-12-24T00:00:00.000Z');
