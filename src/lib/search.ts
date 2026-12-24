import type { Network, Route, Stop } from './types';

/** Lowercase, strip accents and punctuation so "Plaça" matches "placa". */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/·/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export type SearchResults = {
  routes: Route[];
  stops: Stop[];
};

/** Lines match by number ("5", "l5"); stops by every word of the query, in the official name or the user's own (by normalized official name). */
export function search(network: Network, query: string, nicknames: Record<string, string> = {}, limit = 20): SearchResults {
  const q = normalize(query);
  if (!q) return { routes: [], stops: [] };

  const lineQuery = q.replace(/^l\s?/, '');
  const routes = network.routes.filter(
    (route) =>
      normalize(route.shortName) === q ||
      normalize(route.shortName).replace(/^l\s?/, '') === lineQuery ||
      normalize(route.longName).includes(q),
  );

  const words = q.split(' ');
  const stops = network.stops
    .filter((stop) => {
      const official = normalize(stop.name);
      const name = `${official} ${normalize(nicknames[official] ?? '')}`;
      return words.every((word) => name.includes(word));
    })
    .sort((a, b) => {
      // Names that start with the query first.
      const aStarts = normalize(a.name).startsWith(q) ? 0 : 1;
      const bStarts = normalize(b.name).startsWith(q) ? 0 : 1;
      return aStarts - bStarts || a.name.localeCompare(b.name, 'ca');
    })
    .slice(0, limit);

  return { routes, stops };
}
