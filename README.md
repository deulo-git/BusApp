# Bus Girona

App mòbil minimalista per saber quan passa el bus urbà de Girona.

> **Estat:** prototip amb els horaris reals de TMG (GTFS de desembre de 2026), vàlids fins al 31 de juliol de 2027.

## Començar

```bash
npm install
npm start
```

Escaneja el codi QR amb l'app **Expo Go** (Android o iPhone) per obrir l'app al mòbil. No cal Mac.

## Importar els horaris reals de TMG

1. Descarrega el feed GTFS de "Transports Municipals del Gironès (TMG)" del [Punt d'Accés Nacional](https://nap.transportes.gob.es).
2. Desa'l com a `data/gtfs.zip`.
3. Executa:

```bash
npm run import-gtfs
```

També accepta una carpeta amb els fitxers `.txt` descomprimits:

```bash
npm run import-gtfs -- ruta/a/la/carpeta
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

Horaris: Transports Municipals del Gironès (TMG), via el Punt d'Accés Nacional del Ministeri de Transports. Les hores són les previstes segons l'horari, no en temps real.
