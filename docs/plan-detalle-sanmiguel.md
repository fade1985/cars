# Terminar el detalle de El Puente a San Miguel

Lo que falta para que toda la ruta quede como la salida de El Puente (`src/afueras.js`, metros 360 a 660), repartido en tramos. El método es la fase 2 de [plan-ruta-nueva.md](plan-ruta-nueva.md); los comandos, en [medir-una-ruta.md](medir-una-ruta.md).

La carretera (eje, ancho, altitud, peralte y cunetas) ya está medida en los 4,5 km y **no se mueve**. Aquí solo se trabaja en lo que hay a los lados.

## Tramos

Los edificios son los que hay ahora en el juego; con el láser y las fotos pueden salir más o menos. Como referencia, la salida de El Puente tiene 41.

| Hecho | Tramo | Metros | Edificios | Archivo |
|---|---|---|---|---|
| [x] | 0. Herramientas | — | — | `tools/medir/` |
| [x] | 1. Fincas, primera mitad | 1470–1850 | 29 | `src/afueras.js` |
| [x] | 2. Fincas, segunda mitad | 1850–2215 | 29 | `src/afueras.js` |
| [ ] | 3. Barrio de Lomba, entrada | 2215–2450 | 15 | `src/barrio.js` |
| [ ] | 4. Barrio de Lomba, centro y cruce | 2450–2700 | 23 | `src/barrio.js` |
| [ ] | 5. Barrio viejo, entrada | 2700–2850 | 15 | `src/barrio.js` |
| [ ] | 6. Barrio viejo, salida | 2850–3030 | 18 | `src/barrio.js` |
| [ ] | 7. San Miguel, entrada | 4230–4400 | 20 | `src/sanmiguel.js` |
| [ ] | 8. San Miguel, centro y plaza | 4400–4547 y el fondo de la plaza | 28 | `src/sanmiguel.js` |
| [ ] | 9. Subida | 660–1470 | 3 | `src/monte.js` |
| [ ] | 10. Robledal y Monte | 3030–3185 y 3735–4230 | 1 | `src/monte.js` |
| [ ] | 11. Repaso de El Puente y Riego | 0–360 y 3185–3735 | — | `src/elpuente.js`, `src/riego.js` |
| [ ] | 12. Recorrido final | toda | — | — |

El reparto de edificios entre tramos del mismo pueblo es aproximado: algunos no tienen un metro claro.

## Qué se hace en cada uno

**0. Herramientas.** Hecho: `tools/medir/laser.py` (tejados, cortes, muros, árboles y plano) y `tools/medir/choques.mjs` (lo que pisa la calzada y los golpes al cruzar). `?volar=` acepta el ángulo y `parejas.mjs` da los dos enlaces a 55°. Lo que aciertan, comprobado con la salida de El Puente, está en [medir-una-ruta.md](medir-una-ruta.md).

**1 a 8. Pueblos y fincas.** Lo mismo que en la salida de El Puente:

1. Láser: tejados, aleros, cumbreras, muros y árboles.
2. Todas las fotos de Street View de una vez, cada 20 o 25 m y a los dos lados.
3. Lista de objetos con su sitio, sacado con `pixel.mjs`.
4. Casas con `src/casa.js`, fachada por fachada, y después muros, suelos y mobiliario.
5. Quitar casas repetidas y árboles que no existen.
6. Comparar desde los mismos puntos, pasar las pruebas, cruzarlo en los dos sentidos y hacer commit.

**9 y 10. Campo.** Hay pocas casas: se repasan con fotos las señales, los quitamiedos, los muros, las entradas a fincas, los postes y el tipo de borde. La vegetación ya está medida.

**11. Repaso.** Farolas, postes, portones y señales de El Puente y Riego se colocaron antes de tener `pixel.mjs` y pueden estar desviados unos metros. Solo se mueve eso, y los dos trozos de muro, el contenedor y el pilar que `choques.mjs` encuentra metidos de 2 a 15 cm en el atajo de Riego.

**12. Recorrido final.** Conducir la ruta entera en los dos sentidos, más el atajo de Riego, y mirar las uniones entre tramos.

## Qué hay que decidir con el usuario

- **Antes del tramo 3:** si alguna calle lateral de Barrio de Lomba o de Barrio viejo se podrá conducir. Ahora son decorado.
- **Antes del tramo 8:** la calle de San Miguel que sale hacia el metro 4470 y vuelve al final de la ruta. Podría ser un atajo, como el de Riego.

## Cómo trabajar

- Un pueblo por sesión: 1 y 2 juntos, 3 y 4, 5 y 6, 7 y 8. El 0 va primero y solo.
- Se puede parar al acabar cualquier tramo: cada uno termina con las pruebas pasadas, su commit y la casilla marcada aquí.
- Los siete archivos del láser de la ruta ya están en Descargas de este PC. En otro PC hay que volver a bajarlos.
- No hacer dos tramos a la vez en sesiones distintas si comparten archivo.
