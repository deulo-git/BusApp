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

/** Ways to write the same word: stop names use the short one, people type any. */
const SAME_WORD = [
  ['pl', 'placa', 'plaza'],
  ['c', 'carrer', 'calle'],
  ['av', 'avinguda', 'avenida'],
  ['pg', 'passeig', 'paseo'],
  ['ctra', 'carretera'],
  ['rbla', 'rambla'],
  ['rda', 'ronda'],
  ['st', 'sant', 'san'],
  ['sta', 'santa'],
];
const LINK_WORDS = new Set(['de', 'del', 'd', 'la', 'el', 'les', 'els', 'l', 'las', 'los']);

/** True when every word of the query is in the names, in any order, abbreviated or not. */
export function matches(query: string, ...names: string[]): boolean {
  const words = normalize(names.join(' ')).split(' ');
  const text = words.flatMap((w) => SAME_WORD.find((same) => same.includes(w)) ?? [w]).join(' ');
  const asked = normalize(query).split(' ').filter(Boolean);
  const telling = asked.filter((w) => !LINK_WORDS.has(w));
  return (telling.length > 0 ? telling : asked).every((w) => text.includes(w));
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

  const nicknameOf = (stop: Stop) => nicknames[normalize(stop.name)] ?? '';
  // The user's own name first, then official names that start with the query.
  const rank = (stop: Stop) => (normalize(nicknameOf(stop)).startsWith(q) ? 0 : normalize(stop.name).startsWith(q) ? 1 : 2);
  const stops = network.stops
    .filter((stop) => matches(q, stop.name, nicknameOf(stop)))
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'ca'))
    .slice(0, limit);

  return { routes, stops };
}
