# Rutas de Sanabria

Juego de coches 3D en el navegador por las carreteras reales del Lago de Sanabria, visto como una maqueta. Puedes girar tú o dejar el volante al piloto y poner solo la velocidad: si entras pasado en una curva, te sales. Se elige en el menú y cada modo guarda sus tiempos. También se elige la carretera, sin nieve o con nieve: solo cambia lo que se ve, no el agarre. Contrarreloj, un coche y cuatro rutas:

| Ruta | Carretera | Longitud |
| --- | --- | --- |
| La orilla | ZA-104, del cruce de Galende a Ribadelago | 5,2 km |
| Subida a San Martín | ZA-103, del lago a San Martín de Castañeda | 6,1 km |
| Horquillas de los Peces | ZA-103, de San Martín hacia la Laguna de los Peces | 5,0 km |
| El Puente a San Miguel | ZA-P-2667, de El Puente de Sanabria a San Miguel de Lomba | 4,5 km |

## Arrancar

```bash
npm install
npm run dev
```

`npm test` recorre todas las rutas con un piloto automático. `npm run build` deja la versión publicable en `dist/`.

## Elegir coche

En el menú, «Ver y elegir» abre el garaje: el coche de cerca, con cuatro modelos (Orion de las fotos, Honda Civic, Ford Orion Ghia y Ford Orion) y seis colores. Arrastrar lo rodea y la rueda del ratón (o pellizcar) acerca. La elección se guarda. Los modelos están en `MODELOS`, en `src/modelos.js`, y los colores en `COCHES`, en `src/garaje.js`.

## Modo dev: ver la ruta volando

Con `npm run dev`, el botón «Ver la ruta volando» del menú (o F en cualquier momento, también conduciendo) suelta la cámara: WASD para moverse, Q y E para bajar y subir, Mayús para ir rápido, arrastrar para mirar y rueda para acercar. El panel salta a cada zona o a cualquier punto de la ruta, T la pone desde arriba con el norte arriba y espacio la recorre sola. Un clic mide un punto y da su `s` y su `lat`, los mismos números que usan los archivos de detalle. «Conducir desde aquí» deja el coche en ese punto, sin contar para los tiempos.

La dirección guarda dónde estás, así que al recargar se vuelve al mismo sitio. También se puede ir directo con `?volar=lomba,3400` (ruta y metros), que además activa el modo en la versión publicada. Está en `src/dev.js`.

## Controles

Flechas o WASD, espacio (freno de mano; con piloto, freno), C (vista; también se elige en el menú y se recuerda), arrastrar (girar la vista), R (volver a la carretera), M (sonido), Esc (pausa). También mando.

## En el móvil

`npm run movil` arranca el juego visible en la red local: se abre en el teléfono la dirección «Network» que aparece, con los dos en la misma wifi.

El pulgar izquierdo gira deslizándose por la banda, más cuanto más lejos del centro, y el derecho lleva gas, freno y freno de mano; se puede pasar de un pedal a otro sin levantar el dedo. Arriba están volver a la carretera, la vista y la pausa, y el sonido se quita desde la pausa. Funciona de pie y apaisado.

Al conducir se pone a pantalla completa. El iPhone no lo permite desde el navegador: allí hay que añadir el juego a la pantalla de inicio. En Android, instalarlo como aplicación pide que esté publicado con https.

En pantalla táctil hay menos hierba y árboles, sombras a la mitad de resolución y ningún efecto de imagen. Si aun así va justo, baja la resolución y, si no basta, se queda en 30 fps fijos.

## Cómo está hecho

Three.js y Vite, sin framework ni motor de física externo.

- `src/mundo.js`: relieve, trazado de carreteras y consultas de altura.
- `src/elpuente.js`, `afueras.js`, `barrio.js`, `riego.js`, `sanmiguel.js`, `monte.js`: qué hay y dónde a lo largo de la ruta de San Miguel de Lomba (El Puente, su salida y las fincas del llano, Barrio, Riego, San Miguel y los tramos de campo y monte entre ellos), anotado a mano. `src/asentar.js` lo coloca en el mundo y `src/calle.js` lo modela.
- `src/zonas.js`: zonas del mapa. Cada una es un cuadrado de 8 km con sus datos, y se carga al conducir en ella.
- `src/fisica.js`: modelo de conducción. Los ajustes del coche están en `COCHE`.
- `src/piloto.js`: el piloto que gira solo y el cálculo de la próxima frenada.
- `src/maqueta.js`: cámara de teleobjetivo, desenfoque suave de miniatura y ajuste final de color.
- `src/rastro.js`: humo, polvo, piedrecillas, chispas y huellas. `src/estela.js`: desenfoque de movimiento de las vistas «Desde atrás» y «Desde dentro»; no se aplica en el móvil ni si el sistema pide menos movimiento.
- `src/nieve.js`: capa de nieve sobre cualquier material, rodadas, hielo y sombras con penumbra. Todo depende de un uniforme compartido, `nieve`: a 0, el escenario queda como si no existiera. La luz de cada estación está en `LUZ`, en `src/cielo.js`, y el cambio lo hace `ponerEstacion`, en `main.js`.
- `src/efectos.js`: lo que solo se ve con nieve: haces de los faros, reflejo del lago helado y nieve que levantan las ruedas. En el móvil no hay haces ni reflejo.
- `src/muros.js`: manchas, chorretones y humedad de las paredes. El tramo de El Puente a la salida del pueblo está anotado mirando Street View (sep. 2024) solo como referencia: ninguna imagen suya va en el juego.
- `src/terreno.js`, `vegetacion.js`, `texturas.js`, `via.js`, `cielo.js`: escenario. Árboles, hojas, campo y muros se generan por código, sin imágenes externas.
- `src/firmes.js`: asfalto, cemento y gravilla a partir de fotos escaneadas (`public/datos/firmes/`; en el móvil, las de 512 px). Se leen en metros del mundo, así que casan entre carreteras, cruces y arcenes.
- `src/medidos.js`: árboles medidos. En toda la ruta de El Puente a San Miguel, cada árbol está donde lo midió el IGN y con su altura; en las demás rutas se siembran con la máscara de bosque.
- `src/modelos.js`: lista de coches. El principal es el Orion de las fotos; los marcados `legacy` se pueden elegir, pero ya no se trabaja en ellos.
- `src/coche.js`: el Ford Orion de 1990-93 hecho por código a partir de fotos (legacy). También monta las ruedas y el manejo de todos los coches.
- `src/orion.js`: el Orion de las fotos, el coche principal: `public/datos/orion-fotos.glb`, generado con Tripo, corregido de medidas y aligerado.
- `src/civic.js`: el Honda Civic 1.8 i-VTEC de 2008 (`public/datos/civic.glb`), también de Tripo. Se monta como el Orion de las fotos, con sus medidas y su interior. Tiene su propia física: `CIVIC`, en `src/fisica.js`; al elegir coche se cambian los datos de `COCHE`.
- `tools/civic.py`: `python3 tools/civic.py` rehace `public/datos/civic.glb` desde el original, `modelos/civic_tripo.glb`: quita la forma de cuña, recorta ruedas, lunas, faros y pilotos, lo aligera de 487.000 a unos 61.000 triángulos y lo repinta sin los reflejos ni la matrícula de las fotos (tapada ya en el original). No se retoca a mano.
- `tools/firmes.py`: prepara esas texturas desde los JPG de 2K de Poly Haven: iguala el tono al que tienen la calzada y el arcén en la ortofoto, quita las manchas grandes para que no se note la repetición y las comprime.
- `tools/orion_fotos.py`: repinta las texturas del Orion de las fotos a partir del original, `modelos/orion_tripo.glb`: qué se tiñe con el color del coche, ópticas, juntas, rótulos y huecos; y rehace la carrocería sencilla que se ve de lejos (con `tools/orion_lejos.mjs`). `python3 tools/orion_fotos.py` rehace `public/datos/orion-fotos.glb`; no se retoca a mano.
- `tools/blender/cero/coche.py`: el Orion Ghia (legacy), modelado en Blender desde cero con seis fotos y las medidas oficiales. `blender -b --factory-startup -P tools/blender/cero/coche.py -- modelos/orion_cero.blend --juego` lo rehace y deja `public/datos/orion-ghia.glb`; después hay que ejecutar `node tools/sombras.mjs ghia`. La chapa está en `piel.py`, las ruedas en `rueda.py` y, en `medir/`, los puntos marcados en las fotos y el cálculo de las cámaras.
- `crearMenu`, en `src/interfaz.js`: menú con el mapa y el perfil de la ruta elegida, que hace de suelo para los mandos. `src/mapa.js` sombrea el relieve del mapa a partir de `relieve.bin`.
- `crearCuadro`, en `src/interfaz.js`: cuadro de instrumentos del Orion, dibujado en SVG con las medidas de una foto. El cuentakilómetros total se guarda entre partidas; gasolina y temperatura son solo decorativas.
- `src/interfaz.js`, `controles.js`, `sonido.js`, `main.js`: menú, entrada, audio y bucle.
- `src/ligero.js`: lo que aligera el juego en el móvil: coche sencillo para las cámaras de lejos, un solo bulto para su sombra y menos hojas en la de los árboles.
- `src/tactil.js`: banda de giro y pedales en pantalla. `src/movil.js`: pantalla completa y que no se apague al conducir. `public/manifest.webmanifest` y `public/iconos/` (de `tools/iconos.py`) son para instalarlo.
- `tools/sombras.mjs`: calcula las sombras que el coche se da a sí mismo (`public/datos/orion.bin` y `orion-ghia.bin`). Hay que ejecutarlo con `node tools/sombras.mjs` cada vez que cambie la forma en `src/coche.js` o en el modelo de Blender; una prueba avisa si se olvida.
- `tools/`: generación de `public/datos/` a partir de datos abiertos. Solo hace falta para cambiar las zonas (`lago` y `lomba`) o sus rutas:

```bash
pip install -r tools/requirements.txt && python3 tools/extraer_overture.py lomba && python3 tools/preparar.py lomba && python3 tools/arboles.py lomba && node tools/calzada.mjs
```

## Datos y licencias

- Carreteras, lago y edificios: © colaboradores de OpenStreetMap (ODbL), vía Overture Maps.
- Color del suelo y bosque: contiene datos modificados de Copernicus Sentinel 2026.
- Relieve de la zona de San Miguel (`lomba`): modelos digitales del terreno MDT02 y MDT05 del Instituto Geográfico Nacional (LiDAR-PNOA), CC-BY 4.0 scne.es, los mismos que consulta Iberpix. La altitud de las carreteras sale del de 2 m.
- Eje, anchura, rayas y arcenes de la ZA-P-2667 (El Puente a San Miguel): medidos sobre la ortofoto PNOA del Instituto Geográfico Nacional, CC-BY 4.0 scne.es. Están en `tools/eje_lomba.json`; `tools/calzada.mjs` los aplica al trazado de OpenStreetMap y guarda en `franja.bin` el relieve de 2 m junto a la carretera.
- Árboles de El Puente a San Miguel: altura de la vegetación MDSnV025 (LiDAR-PNOA) y ortofoto PNOA del Instituto Geográfico Nacional, CC-BY 4.0 scne.es.
- Asfalto y gravilla: Asphalt Pit Lane, Asphalt 02 y Gravel Ground 01 de [Poly Haven](https://polyhaven.com), CC0.
- Relieve de la zona del lago y horizontes: Terrain Tiles de Mapzen en AWS (EU-DEM, SRTM y otras fuentes).

La altura de la calzada en las rutas del lago, los ríos y puentes, los quitamiedos, las señales y las fachadas son aproximaciones, no datos medidos.

## Referencia

- [Análisis técnico de Cañonball](docs/canonball.md)
