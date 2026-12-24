# Bus Girona

App mobil minimalista per saber quan passa el bus urba de Girona (TMG).
Objectiu: obrir l'app i, en menys de 3 segons, veure el proper bus de les parades preferides.
Abast complet de la versio 1: docs/producte.md

@AGENTS.md

## Stack
- React Native + Expo SDK 58, TypeScript estricte, Expo Router (rutes a `src/app/`)
- Mapes: `react-native-maps` (Apple Maps a iOS, Google Maps a Android)
- Preferides: AsyncStorage, nomes al dispositiu (sense comptes ni servidor)
- Dades: GTFS de TMG convertit a `src/data/network.json` i inclos a l'app (funciona sense connexio)

## Ordres
- Arrencar: `npm start` (provar amb Expo Go al mobil)
- Tests: `npm test`
- Tipus: `npm run typecheck`
- Lint: `npm run lint`
- Importar GTFS real: desar el zip com `data/gtfs.zip` i `npm run import-gtfs` (o `npm run import-gtfs -- <zip o carpeta>`)
- Tornar a les dades de mostra: `npm run sample-data`

## Estructura
- `src/app/`: pantalles; `(tabs)/` son les tres pestanyes (index, trajectes, aprop)
- `src/components/`: components de la interficie
- `src/lib/`: logica pura (horaris, cerca, distancies) amb tests a `src/lib/__tests__/`
- `src/data/`: dades de la xarxa i funcions d'acces
- `scripts/`: importacio GTFS; `scripts/__fixtures__/gtfs` es una xarxa FICTICIA (linies M1, M2) per a tests i demo

## Normes
- Codi, noms i comentaris en angles; textos de la interficie a `src/i18n/strings.ts` (catala per defecte; castella i angles segons el dispositiu)
- Minimalisme: cap funcio nova sense que serveixi per saber quan passa el bus. Si dubtes, pregunta.
- La logica d'horaris va a `src/lib/` com a funcions pures, sempre amb tests
- Hores en temps real NO disponibles: l'app ha de dir sempre que son "hores previstes segons l'horari"
- Mai presentar dades de mostra com a reals: `network.isSample` mostra un avis a l'inici
- Accessibilitat: etiquetes `accessibilityLabel` a tot element tactil, mides de text >= 14
- Abans de donar una tasca per acabada: `npm run typecheck && npm run lint && npm test`

## Particularitats GTFS
- Les hores poden passar de 24:00:00 (expedicions despres de mitjanit del dia de servei anterior)
- `calendar_dates.txt` afegeix o treu serveis en dates concretes (festius)
- El feed de TMG no porta tots els festius: revisar `scripts/gtfs/holidays.ts` a cada importacio
- Una linia te moltes variants de recorregut per destinacio: agrupar sempre per linia + `headsign`, no per `pattern`
- Si el feed no te `shapes.txt`, el mapa uneix les parades amb linies rectes

<!-- ASTRYX:START -->
Astryx v0.7.34 · 90+ components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";
  reset.css makes the page follow the OS light/dark setting. Existing app whose own colors don't follow it (no light-dark() or prefers-color-scheme): add :where(html:not([data-theme])) { color-scheme: light } after the imports, plus .dark { color-scheme: dark } if it puts .dark on <html>. A <Theme> doesn't change the app's own colors.

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.
When asked to share a page as one file, run `astryx experimental export <page.tsx>`: the file opens anywhere and its controls work; `--reverse` gets the source back.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then tokens (var(--color-*|--spacing-*|--radius-*)). No raw hex/px. No StyleX/Tailwind compiler here — don't use xstyle/utility classes directly. Some templates use StyleX and need a compiler plugin; see `astryx docs styling-overview`.
- Palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app, never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page. Run `astryx theme add <slug>` to import; in code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any raw <div>/<span>, imported .css/@apply, or hardcoded #hex/px with the component or a token.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
