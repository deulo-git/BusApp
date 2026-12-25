/** An incident as TMG publishes it, in Catalan and in its own words. */
export type Incident = { id: string; title: string; body: string; lines: string[] };

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', laquo: '«', raquo: '»', euro: '€', ndash: '–', mdash: '—' };
const decode = (text: string) =>
  text.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) => {
    if (name) return NAMED[name.toLowerCase()] ?? all;
    const code = dec ? Number(dec) : parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });

const plain = (html: string) =>
  decode(
    html
      .replace(/\s*\n\s*/g, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      // Line numbers come in boxes, one against the other.
      .replace(/<\/span>/gi, ' ')
      .replace(/<[^>]*>/g, ''),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/**
 * Reads the incidents out of the front page of TMG. Null when the page is not the one we
 * know: then nothing can be said, which is not the same as having no incidents.
 */
export function parseIncidents(html: string): Incident[] | null {
  const start = html.search(/<h1[^>]*class="[^"]*h1-incidencies/);
  if (start < 0) return null;
  const blocks = html.slice(start).split(/<div class="incid">/).slice(1);
  const incidents = blocks.flatMap((block) => {
    const title = /<p class="incTitol">([\s\S]*?)<\/p>/.exec(block);
    const body = /<p id="idTxt(\d+)"[^>]*>([\s\S]*?)<\/p>/.exec(block);
    if (!title) return [];
    const text = plain(title[1]);
    const lines = [...block.matchAll(/class="boxlinia[^"]*">([^<]+)</g)].map((m) => m[1].trim());
    return [{ id: body?.[1] ?? text, title: text, body: body ? plain(body[2]) : '', lines: [...new Set(lines)] }];
  });
  return blocks.length > 0 && incidents.length === 0 ? null : incidents;
}

/** Changes when TMG rewrites the incident. */
export function versionOf({ id, title, body }: Incident): string {
  let hash = 5381;
  for (const char of `${title}\n${body}`) hash = (hash * 33 + char.codePointAt(0)!) % 4294967296;
  return `${id}-${hash.toString(36)}`;
}

/** What the app does not tell yet with its own notices. */
export const freshIncidents = (incidents: Incident[], reviewed: string[]) => incidents.filter((i) => !reviewed.includes(versionOf(i)));
