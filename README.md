# Rutas de Sanabria

Juego de coches 3D en el navegador por las carreteras reales del Lago de Sanabria, visto como una maqueta. Puedes girar tú o dejar el volante al piloto y poner solo la velocidad: si entras pasado en una curva, te sales. Se elige en el menú y cada modo guarda sus tiempos. Contrarreloj, un coche y cuatro rutas:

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

## Controles

Flechas o WASD, espacio (freno de mano; con piloto, freno), C (vista), arrastrar (girar la vista), R (volver a la carretera), M (sonido), Esc (pausa). También mando y pantalla táctil.

## Cómo está hecho

Three.js y Vite, sin framework ni motor de física externo.

- `src/mundo.js`: relieve, trazado de carreteras y consultas de altura.
- `src/elpuente.js`, `afueras.js`, `barrio.js`, `riego.js`, `sanmiguel.js`: qué hay y dónde a lo largo de la ruta de San Miguel de Lomba (El Puente, su salida y las fincas del llano, Barrio, Riego y San Miguel), anotado a mano. `src/asentar.js` lo coloca en el mundo y `src/calle.js` lo modela.
- `src/zonas.js`: zonas del mapa. Cada una es un cuadrado de 8 km con sus datos, y se carga al conducir en ella.
- `src/fisica.js`: modelo de conducción. Los ajustes del coche están en `COCHE`.
- `src/piloto.js`: el piloto que gira solo y el cálculo de la próxima frenada.
- `src/maqueta.js`: cámara de teleobjetivo y desenfoque suave de miniatura.
- `src/terreno.js`, `vegetacion.js`, `texturas.js`, `via.js`, `cielo.js`: escenario. Árboles, hojas y suelos se generan por código, sin imágenes externas.
- `src/coche.js`: modelo del coche, un Ford Orion de 1990-93 hecho por código a partir de fotos.
- `src/interfaz.js`, `controles.js`, `sonido.js`, `main.js`: menú, entrada, audio y bucle.
- `tools/`: generación de `public/datos/` a partir de datos abiertos. Solo hace falta para cambiar las zonas (`lago` y `lomba`) o sus rutas:

```bash
pip install -r tools/requirements.txt && python3 tools/extraer_overture.py lomba && python3 tools/preparar.py lomba
```

## Datos y licencias

- Carreteras, lago y edificios: © colaboradores de OpenStreetMap (ODbL), vía Overture Maps.
- Color del suelo y bosque: contiene datos modificados de Copernicus Sentinel 2026.
- Relieve: Terrain Tiles de Mapzen en AWS (EU-DEM, SRTM y otras fuentes).

La altura de la calzada, los ríos y puentes, los quitamiedos, las señales y las fachadas son aproximaciones, no datos medidos.

## Referencia

- [Análisis técnico de Cañonball](docs/canonball.md)
