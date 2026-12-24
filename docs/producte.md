# Bus Girona: abast de la versió 1

## Objectiu
Obrir l'app i saber en menys de 3 segons quan passa el teu bus.

## Usuari
Gent que es mou cada dia amb el bus urbà de Girona. Les preferides són el centre; la cerca hi és sempre.

## Principis
- Zero passos per a l'ús habitual
- Sense compte d'usuari
- Honesta: diu quan l'hora és prevista i no real
- Funciona sense connexió
- En català, clara i accessible

## Funcions
1. Inici amb preferides (propers 2 busos per línia i sentit)
2. Parades a prop, amb mapa
3. Cerca de parades i línies
4. Fitxa de parada: busos, estrella, mapa petit
5. Fitxa de línia: recorregut al mapa i en llista, horaris del dia
6. Avisos de servei (pendent; s'introduiran a mà)
7. Etiqueta "hora prevista segons horari"
8. Sense connexió

## Fora d'abast (v1)
Planificador de rutes, comptes, punts, notícies, publicitat, compra de bitllets.

## Versió 2
Giny a la pantalla d'inici, avís abans que passi el bus, temps real si TMG cedeix les dades.

## Criteris d'èxit
- Proper bus d'una preferida en menys de 3 segons
- Funciona sense cobertura
- Una persona nova troba una parada sense explicacions

## Estat de les dades
- Horaris: GTFS de TMG al Punt d'Accés Nacional (nap.transportes.gob.es). Importat el desembre de 2026, vàlid fins al 31/07/2027.
- Festius de 2027: el GTFS no els porta; afegits a mà a `scripts/gtfs/holidays.ts`. Pendent de confirmar amb TMG els festius locals de Girona (possible 26/07/2027).
- Temps real: no publicat. Pendent de resposta de TMG.
