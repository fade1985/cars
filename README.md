# Rutas de Sanabria

Juego de coches 3D en el navegador por las carreteras reales del Lago de Sanabria, visto como una maqueta. Tú llevas el volante, el gas y el freno: si entras pasado en una curva, te sales. En el menú se eligen el coche, su color y el tiempo que hace, despejado o con nieve: solo cambia lo que se ve, no el agarre. Contrarreloj, por ahora en una ruta; las otras tres salen en el menú como «Próximamente», sin acceso:

| Ruta | Carretera | Longitud |
| --- | --- | --- |
| El Puente a San Miguel | ZA-P-2667, de El Puente de Sanabria a San Miguel de Lomba | 4,5 km |
| La orilla | ZA-104, del cruce de Galende a Ribadelago (próximamente) | 5,2 km |
| Subida a San Martín | ZA-103, del lago a San Martín de Castañeda (próximamente) | 6,1 km |
| Horquillas de los Peces | ZA-103, de San Martín hacia la Laguna de los Peces (próximamente) | 5,0 km |

Para abrirlas, quita `pronto` de su zona en `src/zonas.js`.

## Arrancar

```bash
npm install
npm run dev
```

`npm test` recorre todas las rutas, también las que aún no se pueden elegir, con un piloto automático. `npm run build` deja la versión publicable en `dist/`. La primera vez tarda unos 20 segundos, porque comprime los coches y las fotos; después solo repite lo que haya cambiado.

## Elegir coche

El menú enseña el coche elegido sobre el perfil de la ruta. Debajo están los modelos y los colores, y arrastrar el coche lo gira. Pulsar sobre él, o en «Ver de cerca», abre el garaje: el coche de cerca, con cuatro modelos (Ford Orion Ghia Si, Honda Civic, Suzuki Samurai y Orion antiguo) y seis colores. El color vale para todos menos para el Suzuki, que sale en su rojo y guarda el suyo aparte. Arrastrar lo rodea y la rueda del ratón (o pellizcar) acerca. La elección se guarda. Los modelos están en `MODELOS`, en `src/modelos.js`, y los colores en `COCHES`, en `src/garaje.js`.

## Correr con amigos

En el menú, «Correr con amigos» crea una sala con un código de cuatro letras o entra en una. Caben cuatro. La carrera empieza cuando todos pulsan «Listo», con la misma cuenta atrás para todos; la ruta y el tiempo son los de la sala y cualquiera puede cambiar el tiempo. Los rivales se ven pero no chocan: se atraviesan. Cuando llega el primero, los demás tienen dos minutos para terminar. La carrera no se para con Esc ni al cambiar de ventana.

Para jugar en casa, `npm run movil` en un ordenador y los demás abren el enlace que sale en la sala, en la misma wifi. Con `npm run dev` solo se puede entrar desde el propio ordenador. Las salas van en el mismo servidor que la página (Vite), también con `npm run preview`. Si se publica solo la carpeta `dist/` en un alojamiento estático, el resto del juego funciona pero las salas no: hace falta un servidor en marcha que atienda `/salas`.

## Modo dev: ver la ruta volando

Con `npm run dev`, el botón «Ver la ruta volando» del menú (o F en cualquier momento, también conduciendo) suelta la cámara: WASD para moverse, Q y E para bajar y subir, flechas para girar, Mayús para ir rápido y C para ir despacio. Con el ratón, arrastrar mira, con el botón derecho rodea lo que se señala, con el central mueve el mapa, la rueda acerca a lo que hay bajo el cursor y doble clic vuela hasta ese punto. El panel salta a cada zona o a cualquier punto de la ruta, T la pone desde arriba con el norte arriba y espacio la recorre sola. Un clic mide un punto y da su `s` y su `lat`, los mismos números que usan los archivos de detalle. «Conducir desde aquí» deja el coche en ese punto, sin contar para los tiempos.

La dirección guarda dónde estás, así que al recargar se vuelve al mismo sitio. También se puede ir directo con `?volar=lomba,3400` (ruta y metros), que además activa el modo en la versión publicada. Está en `src/dev.js`.

## Controles

Flechas o WASD, espacio (freno de mano), C (vista; siempre se empieza con «Desde atrás»), arrastrar (girar la vista), R (volver a la carretera), M (sonido), Esc (pausa). También mando.

## En el móvil

`npm run movil` arranca el juego visible en la red local: se abre en el teléfono la dirección «Network» que aparece, con los dos en la misma wifi.

El pulgar izquierdo gira deslizándose por la banda, más cuanto más lejos del centro, y el derecho lleva gas, freno y freno de mano; se puede pasar de un pedal a otro sin levantar el dedo. Arriba están volver a la carretera, la vista y la pausa, y el sonido se quita desde la pausa. Funciona de pie y apaisado.

Al conducir se pone a pantalla completa. El iPhone no lo permite desde el navegador: allí hay que añadir el juego a la pantalla de inicio. En Android, instalarlo como aplicación pide que esté publicado con https.

En pantalla táctil hay menos hierba y árboles, sombras a la mitad de resolución y ningún efecto de imagen, salvo el suavizado de bordes. Si aun así va justo, baja la resolución y, si no basta, se queda en 30 fps fijos.

## Cómo está hecho

Three.js y Vite, sin framework ni motor de física externo.

- `src/mundo.js`: relieve, trazado de carreteras y consultas de altura.
- `src/elpuente.js`, `afueras.js`, `barrio.js`, `riego.js`, `sanmiguel.js`, `monte.js`: qué hay y dónde a lo largo de la ruta de San Miguel de Lomba (El Puente, su salida y las fincas del llano, Barrio, Riego, San Miguel y los tramos de campo y monte entre ellos), anotado a mano. `src/asentar.js` lo coloca en el mundo y `src/calle.js` lo modela.
- `src/zonas.js`: zonas del mapa. Cada una es un cuadrado de 8 km con sus datos, y se carga al conducir en ella.
- `src/fisica.js`: modelo de conducción. Los ajustes del coche están en `COCHE`.
- `src/piloto.js`: el cálculo de la próxima frenada, para la señal, y el giro con el que el coche se para solo al salirse y tras la meta. Las pruebas lo usan para recorrer las rutas.
- `servidor/salas.js`: las salas: quién está listo, la salida, el orden de llegada y el reparto de posiciones. `servidor/enchufar.js` las cuelga de un servidor web por WebSocket, y `tools/publicar.mjs` las pone en Vite.
- `src/red.js`: la conexión con las salas. Cada jugador calcula su coche y envía su posición 20 veces por segundo (`CAMPOS`); los rivales se dibujan una décima de segundo en el pasado, entre dos posiciones recibidas, con un reloj común.
- `src/carrera.js`: la carrera con amigos: parrilla, rivales en pantalla, puesto y clasificación. `src/sala.js`: la sala en el menú.
- `src/maqueta.js`: cámara de teleobjetivo, desenfoque suave de miniatura y ajuste final de color.
- `src/suave.js`: suavizado de bordes, también en el móvil. La cámara tiembla menos de un píxel en cada fotograma y el resultado se promedia con los anteriores, buscando dónde estaba cada punto. En los cortes de cámara empieza de cero (`olvidar`), y lo que solo está un fotograma en cada sitio, como la nieve que levantan las ruedas, se marca con `fugaz` para que no se borre.
- `src/ramas.js`: árboles con ramas de verdad para lo que pasa cerca (hasta 52 m; en el móvil, 22). Crecen hacia los mismos racimos de hojas que el árbol sencillo, así que la silueta no cambia, y cada nivel se funde con el siguiente. En un bosque cerrado la distancia se acorta sola para no pasar de 120 árboles.
- `src/rastro.js`: humo, polvo, piedrecillas, chispas y huellas. `src/estela.js`: desenfoque de movimiento de las vistas «Desde atrás» y «Desde dentro»; no se aplica en el móvil ni si el sistema pide menos movimiento.
- `src/nieve.js`: capa de nieve sobre cualquier material, rodadas, hielo y sombras con penumbra. Todo depende de un uniforme compartido, `nieve`: a 0, el escenario queda como si no existiera. La luz de cada estación está en `LUZ`, en `src/cielo.js`, y el cambio lo hace `ponerEstacion`, en `main.js`.
- `src/guardada.js`: la sombra de cerca, guardada. Lo quieto se vuelve a dibujar en el mapa solo al avanzar unos 4 m (en la vista de maqueta, unos 6); en cada fotograma se copia y encima van los coches. En el móvil y volando se rehace siempre.
- `src/lejanas.js`: la sombra del sol más allá de la de cerca (600 m) y la luz del cielo que tapan árboles y casas. Son dos mapas que solo se rehacen cada 40 m, porque ni el sol ni los árboles se mueven. En el móvil, solo el segundo, y más pequeño.
- `src/reflejo.js`: lo que refleja el coche, el paisaje en un cubo pequeño del que se redibuja una cara cada tres fotogramas. En el garaje y en el móvil no se usa.
- `src/exposicion.js`: la exposición automática. Mide el brillo de la imagen y la aclara bajo los árboles o la oscurece a pleno sol, poco a poco; en los cortes de cámara, de golpe. El color de cine está en `src/maqueta.js` (`CINE`).
- `src/rayos.js`: los rayos de sol del atardecer. A media resolución, pregunta a los mapas de sombra (el de cerca y el lejano) por dónde pasa el sol en el aire que hay delante de la cámara. En el móvil no hay rayos.
- `src/efectos.js`: lo que solo se ve con nieve: haces de los faros, reflejo del lago helado y nieve que levantan las ruedas. En el móvil no hay haces ni reflejo.
- `src/muros.js`: manchas, chorretones y humedad de las paredes. El tramo de El Puente a la salida del pueblo está anotado mirando Street View (sep. 2024) solo como referencia: ninguna imagen suya va en el juego.
- `src/piedras.js`: los muros de piedra seca, piedra a piedra, con musgo y tierra al pie. Salen de los mismos cierres que `src/calle.js`, que solo levanta el núcleo con la foto; a partir de 75 m (38 en el móvil) se ve solo el núcleo.
- `src/suelo.js`: el mapa del suelo. Cada 10 m pinta desde arriba lo que rodea al coche: dónde se apoyan muros, rocas y troncos, y de qué color y a qué altura está el terreno. Con eso el suelo junta tierra, grava y hojas al pie de las cosas, y ellas se manchan del color del suelo.
- `src/terreno.js`, `vegetacion.js`, `texturas.js`, `via.js`, `cielo.js`: escenario. La forma de los árboles y las señales se generan por código; las hojas, las cortezas, el suelo del campo, las paredes y los tejados salen de fotos (`src/firmes.js`).
- `src/firmes.js`: asfalto, cemento, gravilla, piedra, revoco, pizarra, pasto, hojarasca, roca, cortezas y follaje a partir de fotos escaneadas (`public/datos/firmes/`; en el móvil, las de 512 px). Los firmes se leen en metros del mundo, así que casan entre carreteras, cruces y arcenes; las paredes y los tejados los coloca `deFoto`, en `src/muros.js`: cada casa empieza en otro punto de la foto, y en los sillares y la pizarra se corre además cada hilada para que no se repitan.
- `src/medidos.js`: árboles medidos. En toda la ruta de El Puente a San Miguel, cada árbol está donde lo midió el IGN y con su altura; en las demás rutas se siembran con la máscara de bosque.
- `src/modelos.js`: lista de coches, todos generados con Tripo. El principal es el Orion Ghia Si. Si el elegido no se puede bajar, sale otro.
- `src/coche.js`: lo común a todos los coches: ruedas, sombra de contacto y manejo.
- `src/orion.js`: el Ford Orion Ghia Si, el coche principal (`public/datos/orion.glb`): malla y texturas de Tripo, casi sin tocar. Las lunas son transparentes y el interior se hace por código. Aquí está también cómo se pintan todos los coches, y el Orion antiguo (`public/datos/orion-antiguo.glb`), el que hubo antes: se conserva para poder elegirlo, pero ya no se trabaja en él. Su original y el script que lo repintaba están en el historial, en el commit `e499b9f`.
- `src/civic.js`: el Honda Civic 1.8 i-VTEC de 2008 (`public/datos/civic.glb`), también de Tripo. Se monta como el Orion, con sus medidas y su interior. Tiene su propia física: `CIVIC`, en `src/fisica.js`; al elegir coche se cambian los datos de `COCHE`.
- `src/suzuki.js`: el Suzuki Samurai 1.3 largo con techo duro (`public/datos/suzuki.glb`), también de Tripo, con sus medidas, su interior y su física (`SAMURAI`, con tracción a las cuatro ruedas). Solo se tiñe la chapa: el techo, las franjas y las llantas no cambian.
- `tools/suzuki.py`: `python3 tools/suzuki.py` rehace `public/datos/suzuki.glb` desde el original, `modelos/suzuki_samurai.glb`, con las funciones de `tools/orion.py`: separa las ruedas, cambia las lunas pintadas por cristales, pasa la chapa roja a plata para poder teñirla y lo aligera de 1.540.000 a unos 90.000 triángulos. No se retoca a mano.
- `tools/civic.py`: `python3 tools/civic.py` rehace `public/datos/civic.glb` desde el original, `modelos/civic_tripo.glb`: quita la forma de cuña, recorta ruedas, lunas, faros y pilotos, lo aligera de 487.000 a unos 83.000 triángulos, guarda en una textura el relieve que se pierde al aligerar y lo repinta sin los reflejos ni la matrícula de las fotos (tapada ya en el original). Al final cambia la chapa por la de `tools/civic_chapa/`. Tarda unos tres minutos. No se retoca a mano.
- `tools/civic_chapa/`: la carrocería lisa del Civic. Lo que hace Tripo se usa solo de molde: `vistas.py` lo mide desde siete lados, `trazos.py` tiene las juntas y las aristas (cada una se ajusta sola al surco o al canto más cercano), `paneles1.py`, `paneles2.py` y `paneles3.py` sacan de ahí cada panel (con `red.py` y `superficie.py`) y `montar.py` los junta con las lunas, los faros, las parrillas y las ruedas. Para mover una línea se cambia en `trazos.py`. Lo intermedio queda en `tools/cache/civic/`, también el relieve de cada vista con su cuadrícula (`g_*.png`), para medir encima.
- `tools/firmes.py`: prepara esas texturas desde los JPG de 2K de Poly Haven: iguala el tono al que tienen la calzada y el arcén en la ortofoto, quita las manchas grandes para que no se note la repetición y las comprime. A los sillares les da además un tono por piedra y les rehace las juntas de mortero. Con un nombre detrás de la carpeta hace solo ese material.
- `tools/hojas.py`: compone el follaje (roble, pino, matorral y helecho) con hojas y ramillas de modelos de Poly Haven. La hoja del melojo es una hoja fotografiada de arbusto recortada en lóbulos, porque allí no hay roble.
- `tools/matas.py`: pinta brizna a brizna las cuatro matas de hierba de `public/datos/firmes/matas.webp`, con variaciones de tono sacadas de la foto del prado (Withered Grass). El viento y cómo las aparta el coche están en `src/vegetacion.js`.
- `tools/escobas.py`: pinta vara a vara los dos ramos de `public/datos/firmes/escobas.webp`, con los que se montan las escobas del borde.
- `tools/orion.py`: `python3 tools/orion.py` rehace `public/datos/orion.glb` desde el original, `modelos/orion_ghia.glb`: lo lleva a las medidas reales, separa las ruedas para que giren, les pone los tapacubos de `modelos/orion_tapacubos.glb` (recortados de otro modelo de Tripo), quita el techo solar y los limpiaparabrisas de atrás, cambia las lunas pintadas por cristales, marca qué se tiñe con el color del coche y lo aligera de 710.000 a unos 90.000 triángulos (con `tools/orion_lejos.mjs`). No se retoca a mano.
- `src/retrato.js`: el coche del menú. Se dibuja con la escena del garaje, a ras de suelo, y se copia a un lienzo transparente que sigue la línea del perfil.
- `crearMenu`, en `src/interfaz.js`: menú con el mapa y el perfil de la ruta elegida, que hace de suelo para los mandos. El fondo del mapa es la foto de `fondo`, en `src/zonas.js`; en las zonas que no tienen, `src/mapa.js` sombrea el relieve a partir de `relieve.bin`. La letra es Archivo; Overpass queda para señales y carteles.
- `crearCuadro`, en `src/interfaz.js`: cuadro de instrumentos del Orion, dibujado en SVG con las medidas de una foto. El cuentakilómetros total se guarda entre partidas; gasolina y temperatura son solo decorativas.
- `src/samurai.js`: cuadro del Suzuki Samurai, calcado de una foto del original, con sus rodillos y la luz del freno de mano. Cada coche elige el suyo con `cuadro`, en `src/modelos.js`; sin él lleva el del Orion.
- `src/pantallas.js`: cuadro del Honda Civic, calcado de una foto del cinco puertas y en dos piezas: la velocidad en cifras arriba y el cuentarrevoluciones debajo, con una pantalla de consumo, parcial y total. El consumo sale del pedal y de las vueltas y es solo orientativo.
- `src/interfaz.js`, `controles.js`, `sonido.js`, `main.js`: menú, entrada, audio y bucle.
- `src/ligero.js`: menos hojas en la sombra de los árboles, y todavía menos en el móvil; copas sencillas para los árboles y setos de las calles que están lejos (a partir de 240 m; en el móvil, 90); y la sombra del coche en el móvil, que la da la carrocería sencilla.
- `src/ritmo.js`: cada cuántos refrescos de la pantalla se dibuja. En el móvil, si llega tarde más del 12 % de los fotogramas, baja la resolución y luego los fps, siempre a intervalos iguales.
- El terreno, el bosque y la hierba que van apareciendo se levantan a ratos de unos 2 ms por fotograma, para que no haya tirones.
- `src/recorte.js`: lo que no se ve no se dibuja. Los árboles, coches y setos se eligen uno a uno en cada fotograma, por separado para la vista y para la sombra; las piezas pequeñas dejan de dibujarse de lejos (`userData.hasta`, en metros).
- `src/hechas.js`, `tools/calles.mjs`: las casas, suelos y vallas de los pueblos se levantan una vez, con el mismo código de `src/calle.js`, y el juego las lee ya hechas de `calles.bin`. Ese archivo no está en el repositorio: lo hace `tools/publicar.mjs` al arrancar `npm run dev` o al compilar, y lo rehace solo si cambian los datos o el código. Si falta, las calles se levantan al cargar, como antes: tarda más y sale lo mismo.
- `tools/publicar.mjs`, `tools/comprimir.mjs`: al compilar, añaden a `dist/` los coches con la malla comprimida (meshopt) y las fotos en AVIF. Los originales de `public/datos/` no se tocan: son los que se usan jugando en local y en los navegadores que no leen AVIF (`src/comprimidos.js`).
- `src/tactil.js`: banda de giro y pedales en pantalla. `src/movil.js`: pantalla completa y que no se apague al conducir. `public/manifest.webmanifest` y `public/iconos/` (de `tools/iconos.py`) son para instalarlo.
- `tools/`: generación de `public/datos/` a partir de datos abiertos. Solo hace falta para cambiar las zonas (`lago` y `lomba`) o sus rutas:

```bash
pip install -r tools/requirements.txt && python3 tools/extraer_overture.py lomba && python3 tools/preparar.py lomba && python3 tools/arboles.py lomba && python3 tools/medir/medir.py lomba
```

## Datos y licencias

- Carreteras, lago y edificios: © colaboradores de OpenStreetMap (ODbL), vía Overture Maps.
- Color del suelo y bosque: contiene datos modificados de Copernicus Sentinel 2026.
- Relieve de la zona de San Miguel (`lomba`): modelos digitales del terreno MDT02 y MDT05 del Instituto Geográfico Nacional (LiDAR-PNOA), CC-BY 4.0 scne.es, los mismos que consulta Iberpix. La altitud de las demás carreteras sale del de 2 m.
- Trazado, anchura, altitud, peralte, cunetas, taludes y vegetación de los márgenes de la ZA-P-2667 (El Puente a San Miguel): obra derivada de LiDAR-PNOA-cob3 2022-2025 CC-BY 4.0 scne.es y de la ortofoto PNOA del Instituto Geográfico Nacional, CC-BY 4.0 scne.es. Los mide `tools/medir/medir.py`; el método, para esta y las siguientes rutas, está en [docs/medir-una-ruta.md](docs/medir-una-ruta.md).
- Foto del mapa del menú: ortofoto PNOA del Instituto Geográfico Nacional, CC-BY 4.0 scne.es, retocada con el sombreado del relieve. La genera `python3 tools/fondo.py`.
- Árboles de El Puente a San Miguel: altura de la vegetación MDSnV025 (LiDAR-PNOA) y ortofoto PNOA del Instituto Geográfico Nacional, CC-BY 4.0 scne.es.
- Asfalto, gravilla, paredes, tejados, campo, cortezas y follaje: Asphalt Pit Lane, Asphalt 02, Gravel Ground 01, Large Sandstone Blocks 01, Castle Wall Variation, Rustic Stone Wall 02, Stone Wall, Roof Slates 03, White Stucco 02, Withered Grass, Forest Leaves 04, Rock Face 03, Bark Willow 02, Pine Bark, Shrub 04, Pine Tree 01 y Jacaranda Tree de [Poly Haven](https://polyhaven.com), CC0.
- Relieve de la zona del lago y horizontes: Terrain Tiles de Mapzen en AWS (EU-DEM, SRTM y otras fuentes).

La altura de la calzada en las rutas del lago, los ríos y puentes, los quitamiedos, las señales y las fachadas son aproximaciones, no datos medidos.

## Referencia

- [Análisis técnico de Cañonball](docs/canonball.md)
- [Plan de las carreras con amigos](docs/carreras-con-amigos.md)
- [Lo que falta del Honda Civic y cómo está hecho](docs/plan-civic.md)
