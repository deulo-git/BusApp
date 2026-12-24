# Bus Girona

App mòbil minimalista per saber quan passa el bus urbà de Girona.

> **Estat:** prototip amb els horaris reals de TMG (GTFS de desembre de 2026), i els de les línies de Salt (TEISA), vàlids fins a l'1 de juny de 2027.

## Començar

```bash
npm install
npm start
```

Escaneja el codi QR amb l'app **Expo Go** (Android o iPhone) per obrir l'app al mòbil. No cal Mac.

## Importar els horaris reals

1. Descarrega el feed GTFS de "Transports Municipals del Gironès (TMG)" del [Punt d'Accés Nacional](https://nap.transportes.gob.es).
2. Desa'l com a `data/gtfs.zip`.
3. Per a Salt (L3, L4 i L9), descarrega el GTFS d'autobusos interurbans de la Generalitat ([conjunt bca2-b4i3](https://analisi.transparenciacatalunya.cat/d/bca2-b4i3)) i desa'l com a `data/busos-interurbans.zip`. Abans d'importar-ne un de nou, llegeix `scripts/gtfs/teisa.ts`.
4. Executa:

```bash
npm run import-gtfs
```

També accepta carpetes amb els fitxers `.txt` descomprimits:

```bash
npm run import-gtfs -- ruta/tmg ruta/interurbans
```

L'script mostra quantes línies, parades i expedicions ha trobat, fins quan són vàlids els horaris i quins festius ha afegit.

**Festius:** el GTFS de TMG no els inclou tots. Els que falten són a `scripts/gtfs/holidays.ts`; cal revisar-los a cada importació.

## Comprovacions

```bash
npm run typecheck
npm run lint
npm test
```

## Estructura

| Carpeta | Contingut |
| --- | --- |
| `src/app/` | Pantalles (Expo Router) |
| `src/components/` | Components de la interfície |
| `src/lib/` | Lògica d'horaris, cerca i distàncies, amb tests |
| `src/data/` | Dades de la xarxa incloses a l'app |
| `scripts/` | Importació del GTFS |
| `docs/` | Abast del producte |

## Dades

Horaris: Transports Municipals del Gironès (TMG), via el Punt d'Accés Nacional del Ministeri de Transports; línies de Salt, dades obertes de la Generalitat de Catalunya corregides amb els horaris de TEISA. Les hores són les previstes segons l'horari, no en temps real.
