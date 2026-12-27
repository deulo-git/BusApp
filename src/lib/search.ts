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
