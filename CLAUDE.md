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
