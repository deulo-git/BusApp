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
- En català (castellà o anglès si el dispositiu hi està), clara i accessible

## Funcions
1. Tres pestanyes: Preferits, Trajectes i A prop
2. Preferits: un bus concret (línia, sentit i parada), amb el temps que falta i "cada N min" si passa a intervals regulars
3. Trajectes: es desa un origen i una destinació; l'app mira totes les línies directes i diu quina surt abans i a quina hora arriba (sense transbords)
4. A prop: meitat mapa, meitat llistat (de costat en pantalles amples)
5. Comptador a pantalla completa, amb la pantalla sempre encesa
6. Alarma N minuts abans d'un bus: sona amb l'app oberta i envia un avís del sistema si està tancada
7. Incidències: escrites a mà a `src/data/service-notices.ts`, amb enllaç a la web oficial. Els talls de servei s'apliquen també als horaris
8. Puntualitat: calculada amb els busos vistos en aquest mòbil (botó "Acaba de passar" o detecció del viatge). Només es mostra a partir de 5 busos
9. Detecció del viatge: opcional i amb l'app oberta. La ubicació no es desa ni s'envia
10. Cerca de parades i línies amb mapa; fitxa de parada i de línia
11. Etiqueta "hores previstes segons l'horari"
12. Horaris sense connexió

## Fora d'abast (v1)
Planificador de rutes, comptes, punts, notícies, publicitat, compra de bitllets.

## Versió 2
Giny a la pantalla d'inici, puntualitat compartida entre usuaris (cal un servidor), detecció amb l'app tancada, temps real si TMG cedeix les dades.

## Criteris d'èxit
- Proper bus d'una preferida en menys de 3 segons
- Funciona sense cobertura
- Una persona nova troba una parada sense explicacions

## Estat de les dades
- Horaris: GTFS de TMG al Punt d'Accés Nacional (nap.transportes.gob.es). Importat el desembre de 2026, vàlid fins al 31/07/2027.
- Festius de 2027: el GTFS no els porta; afegits a mà a `scripts/gtfs/holidays.ts`. Pendent de confirmar amb TMG els festius locals de Girona (possible 26/07/2027).
- Temps real: la web municipal en mostra (web2.girona.cat/appbus), però no hi ha dades obertes i l'avís legal de TMG prohibeix reutilitzar els continguts sense autorització. L'app només hi enllaça. Cal demanar permís a TMG, també per als enllaços.
