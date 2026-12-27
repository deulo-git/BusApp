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
1. En obrir, el bus entra conduint sobre una barra fina que diu què s'està preparant i quant n'hi ha de fet de debò: el que hi ha desat, les parades i els horaris, les imatges i les incidències. Cap pas fa esperar més de 2,5 segons: amb mala connexió l'app s'obre igualment i les incidències arriben després (tocar la pantalla ho salta). Després vola al seu lloc mentre els preferits entren un a un. Dues pestanyes: Preferits i Cercar. Sense preferits, una pregunta s'escriu lletra a lletra i és diferent cada cop que s'obre l'app (més de 500, a `src/i18n/welcome.ts`). A dalt, en comptes del nom de l'app hi ha el bus vist de cara, quiet, sobre un cercle blanc; sense preferits, el bus circula per l'escena de l'inici i, en canviar de pestanya, vola a dalt mentre gira. La barra és sempre visible, també dins d'una parada, una línia o el comptador. Fora de les pestanyes, la barra de dalt diu sempre «Enrere» i el nom de la pantalla és a la mateixa pàgina. Una adreça que no existeix obre una pantalla d'error pròpia
2. Preferits: just sobre les pestanyes, un rètol en moviment recorda que les hores són les previstes segons l'horari. Una sola llista amb tot el que es desa, primer el bus que passa abans. Només es desen trajectes, amb origen i destinació; les parades soltes desades abans hi continuen fins que l'usuari les treu. Cada targeta diu només la línia, on vas, d'on surts i el temps que falta. En tocar un trajecte surten les dues parades (inici i final), el mapa i a sota els propers busos; en tocar una parada, la parada, el mapa i les seves línies. En desar un trajecte, l'app torna a Preferits i s'hi veu entrar. «Afegir un trajecte» porta a Cercar, on es tria i es desa amb «Guardar trajecte»
3. Preferits amb destinació: es desa un origen i una destinació; l'app mira totes les línies directes i diu quina surt abans i a quina hora arriba (sense transbords). Primer es tria on vas; després, d'on surts, al mapa o al llistat, amb les parades que hi tenen bus directe, les més properes primer, i quin bus hi passa abans
4. Cercar: primer «On vas?» i, un cop triat, «D'on surts?», per veure els busos i, si es vol, desar el trajecte a preferits. Amb ubicació, cada parada diu a quina distància és, i a «On vas?» surten primer les més llunyanes. Amb les dues triades, el cercador deixa pas a les dues parades, una sobre l'altra; «Triar altres parades» (o enrere, a Android) hi torna. En tornar-hi des de l'altra pestanya, el mapa torna on és l'usuari
5. Comptador gran, d'una parada o d'un trajecte (el proper bus de qualsevol línia que hi va), amb la pantalla sempre encesa. Sota l'alarma només hi ha el bus següent (i si sol ser puntual, quan ja se sap); que les hores són previstes ho diu l'inici
6. Alarma N minuts abans d'un bus (un de sol: no es repeteix, i se'n va si s'elimina el trajecte): sona amb l'app oberta, sense cap finestra, fins que es toca la pantalla o passa la durada triada, d'un minut com a molt (cinc tons per triar; sense so, surt un avís curt), i envia un avís del sistema si està tancada
7. Incidències: en obrir l'app es llegeixen les de la portada de TMG i es mostren tal com les escriu; no canvien els horaris. Les revisades, i les de TEISA, són a mà a `src/data/service-notices.ts` (cal posar-ne la versió a `reviewedIncidents` perquè no surtin dues vegades). Els talls de servei s'apliquen també als horaris. Les hores afectades porten un símbol d'avís (i només elles); tocar-lo obre les incidències. A la capçalera, un punt pampallugueja només mentre hi ha avisos vigents que l'usuari encara no ha vist
8. Puntualitat: calculada amb els busos vistos en aquest mòbil (botó "Acaba de passar" o detecció del viatge). Només es mostra a partir de 5 busos
9. Detecció del viatge: opcional i amb l'app oberta. La ubicació no es desa ni s'envia. A Configuració, «Com funciona i per a què serveix» ho explica
10. Fitxa de parada i de línia, des dels busos de cada trajecte. La fitxa de parada diu a quina distància és, quines línies en surten i, a «Com arribar-hi», des de quines parades properes s'hi va directe
11. Etiqueta "hores previstes segons l'horari"
12. Horaris sense connexió. Quan el mòbil no en té, surt una icona al costat de la d'incidències; en tocar-la, una finestra diu què funciona igual i què no. En tornar la connexió, la icona marxa i es tornen a buscar les incidències
13. Àlies: cada usuari pot posar el seu nom a una parada o a un trajecte. Es desa només al mòbil. El de les parades es canvia amb el llapis que tenen al costat, a Cercar i als trajectes desats
14. Gestos als preferits: lliscar només ensenya els botons, i cal tocar-los perquè facin res: a l'esquerra, eliminar (amb «Desfer»); a la dreta, l'alarma i «Àlies», que obre una finestra petita amb el teclat a punt i es desa amb la tecla de retorn. A les pestanyes (sobre la llista, no sobre el mapa), lliscar fora d'una fila passa a la del costat. Mantenir premut obre totes les opcions. Són dreceres: tot es pot fer també amb botons
15. Configuració, per blocs: tema (el del mòbil, clar, fosc, blau o lila), idioma (el del mòbil, català, castellà o anglès), què obre tocar un preferit (la informació o el comptador; l'altra queda al botó del costat), alarma, puntualitat i dades
16. Horari de cada línia per dies, per a les dues setmanes següents (festius inclosos)
17. Mapes de recorregut amb dues xinxetes, «Inici» (verda) i «Final» (taronja), i punts petits a les parades intermèdies

## Fora d'abast (v1)
Planificador de rutes, comptes, punts, notícies, publicitat, compra de bitllets.

## Versió 2
Giny a la pantalla d'inici, puntualitat compartida entre usuaris (cal un servidor), detecció amb l'app tancada, temps real si TMG cedeix les dades.

## Criteris d'èxit
- Proper bus d'una preferida en menys de 3 segons
- Funciona sense cobertura
- Una persona nova troba una parada sense explicacions

## Estat de les dades
- Horaris: GTFS de TMG al Punt d'Accés Nacional (nap.transportes.gob.es). Importat el desembre de 2026, vàlid fins al 31/07/2027. L'app mostra la data que caduca abans, la de Salt (1/06/2027).
- Salt (L3, L4 i L9, de TEISA): GTFS d'autobusos interurbans de la Generalitat (analisi.transparenciacatalunya.cat, conjunt bca2-b4i3), vàlid fins a l'1/06/2027. El calendari i la L3 hi són malament i es corregeixen a `scripts/gtfs/teisa.ts` amb els horaris publicats per TEISA. L'avís legal de TEISA reserva els seus continguts: demanar-los permís, com a TMG.
- Incidències: a cada revisió, canviar `reviewedAt` i `updated` a `src/data/service-notices.ts` i no esborrar les antigues.
- Festius de 2027: el GTFS no els porta; afegits a mà a `scripts/gtfs/holidays.ts`. Pendent de confirmar amb TMG els festius locals de Girona (possible 26/07/2027).
- Temps real: la web municipal en mostra (web2.girona.cat/appbus), però no hi ha dades obertes i l'avís legal de TMG prohibeix reutilitzar els continguts sense autorització. L'app només hi enllaça. Cal demanar permís a TMG, també per als enllaços.
