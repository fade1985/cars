# Plan de las carreras con amigos

Cómo se juega y cómo está hecho lo que ya funciona está en el [README](../README.md#correr-con-amigos).

| Fase | Qué | Hecho cuando |
|---|---|---|
| 1 (hecha) | **Salas por código.** De 2 a 4 jugadores, salida a la vez, puesto y clasificación. Los rivales se atraviesan | Falta probarla con varios aparatos reales y medir el ritmo en un móvil |
| 2 | **Choques suaves**, rivales ligeros y su sonido | Un toque a 90 km/h con 100 ms de retraso no saca a nadie de la carretera ni da tirones, y cuatro coches juntos no bajan el ritmo en el móvil |
| 3 | **Por internet.** Servidor siempre encendido, tiempos en línea y salas públicas | Se corre desde dos casas distintas y los tiempos falsos no entran en la tabla |

## Fase 2: lo que hay que tener en cuenta

- El rival se dibuja una décima de segundo en el pasado: a 90 km/h está 2,5 m más adelante de donde se ve. Cada uno calcula su propio coche, así que los dos pueden ver choques distintos.
- La carretera mide de 4,6 a 5,4 m de ancho: dos coches caben justos. Con choques, adelantar puede ser casi imposible; quizá convenga quitarlos en la salida o dejar elegir en la sala.
- `Fisica` ya empuja el coche fuera de los obstáculos (`obstaculos`, en `src/fisica.js`), pero los da por quietos: con un rival hay que contar la velocidad entre los dos.
- Al volver a la carretera tras salirse se puede aparecer encima de otro: ahí no debe haber choque durante un momento.
- Los rivales usan el modelo completo de cerca, unos 90.000 triángulos, y uno sencillo a partir de 25 m (`LEJOS`, en `src/orion.js`). En el móvil convendría acortar esa distancia.
- `Sonido` solo sabe hacer un motor, el propio. Los nombres de los rivales se montan unos sobre otros cuando van juntos.

## Fase 3: lo que hay que tener en cuenta

- Las salas viven en la memoria del servidor de Vite (`servidor/enchufar.js`): al reiniciarlo se pierden. Hace falta un servidor propio que sirva `dist/` y `/salas`, con https.
- El servidor se fía de las posiciones que recibe; del tiempo de llegada solo comprueba que cuadre con su reloj, con 2 s de margen. Entre amigos vale; para una tabla pública, no.
- Antes de abrirlo a cualquiera: límite de mensajes y de salas por conexión, comprobar de qué página viene cada conexión y filtrar los nombres.
