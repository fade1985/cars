# Prueba: nuestra ruta con el motor de Strada

Del metro 3700 al 4300 de la ruta de San Miguel (de la salida de Riego a la entrada de San Miguel, 600 m), dibujados con el motor de [Strada](https://github.com/Leonxlnx/Strada) (licencia MIT). Es una prueba aparte: no toca el juego.

```
npm run poc
```

Abre http://localhost:5174. La primera vez baja Strada (unos 90 MB) a `poc-strada/strada/`, que no se guarda en git. Con `?test=1&samples=7` no arranca la partida y en la consola se puede llamar a `show(metro, 'afternoon' | 'sunset', cámara)`.

![El mismo punto (metro 4010) en nuestro juego y en la prueba](comparacion.jpg)

## De dónde sale el fotorrealismo

Strada usa la misma biblioteca que nosotros, three.js, pero solo como capa de WebGL: no usa sus materiales, sus luces ni sus sombras. Tampoco es cuestión de técnicas sueltas, porque varias ya las tenemos: sombra de contacto, rayos de sol entre las copas, suavizado entre fotogramas, resplandor, hojas a contraluz y el paisaje reflejado en el coche.

Para saber qué pesa de verdad, se le quitan las piezas a Strada una a una en el mismo punto (metro 4010). La cifra es cuánto cambia la imagen, en niveles de 0 a 255 de media por punto:

| Se quita | Cambio |
|---|---|
| Árboles y matas | 52,5 |
| Luz en el aire (rayos y bruma de sol) y sombra de contacto | 11,8 |
| El sol bajo (se sube a la altura del nuestro) | 8,2 |
| Las sombras | 7,6 |
| La bruma de los materiales | 5,4 |
| El revelado de película | 3,8 |
| El agua de la carretera | 1,9 |
| Las texturas del suelo y la carretera | 1,7 |

![Strada al quitarle cada pieza](quitando.jpg)

Las texturas y el asfalto mojado, por tanto, no son la causa. Lo es cómo se junta todo:

- **Luz.** Sol bajo y de frente, sombras oscuras y aire dorado que tapa el fondo. Nosotros tenemos sol alto, mucho relleno y aire casi limpio: todo se ve igual de nítido y de claro, también lo que está lejos.
- **Texturas que no destacan.** Las de Strada son apagadas, con una misma gama de color. Las nuestras tienen un 40 % más de grano en proporción a su brillo (0,112 frente a 0,081) y colores más fuertes (saturación 0,48 frente a 0,30): roca gris azulada, musgo naranja y hierba amarilla, cada una por su lado.
- **Bordes tapados.** Entre 2.000 y 3.600 plantas por cada 80 m, pegadas al asfalto, esconden el paso de la carretera a la tierra y el terraplén. En el nuestro esos cortes se ven desnudos.

Prueba al revés: nuestro juego, con su motor, cambiando solo la luz y apagando las texturas desde la consola. Sin plantas nuevas.

![Nuestro juego acercándose a Strada](acercando.jpg)

## Velocidad

Medido a 3440×1440 en una RTX 3080 Ti con pantalla de 165 Hz, conduciendo por el tramo:

| | Strada, de serie | Strada, sin tope | Nuestro juego |
|---|---|---|---|
| Imágenes por segundo | 55 | 164 | 82 |
| Lo que cuesta dibujar una | 3 ms | 3 ms | 10,9 ms |
| Resolución a la que dibuja | 2240×938 | 2240×938 | 3440×1440 |

Strada trae un tope de 60 imágenes por segundo, que en esa pantalla se queda en 55. La prueba lo quita (`frameLimit`). El coste está medido esperando a cada imagen antes de pedir la siguiente; con la gráfica a pleno ritmo sale más bajo, así que sirve para comparar, no como cifra exacta. El de nuestro juego es anterior a guardar la sombra del sol (`src/guardada.js`), que lo baja entre un 7 y un 25 % según el sitio. Parte de su ventaja es que dibuja con menos puntos (el 42 %) y amplía la imagen.

## Cómo está hecha

- `hacer-tramo.mjs` saca de nuestros datos el trazado, el peralte, la ladera, el relieve de 8 km alrededor, los árboles y matas medidos y los muros, y los deja en `datos/tramo.js`. Hay que repetirlo si cambian los datos: `node poc-strada/hacer-tramo.mjs`.
- `cambios/` sustituye módulos enteros de Strada: la ruta (`route.js`), las plantas (`scatter.js`), el fondo (`crinale.js`), lo que no usamos (`apagados.js`) y el coche (`orion.js`).
- `parches.js` cambia líneas sueltas de los demás: ancho, rayas, señales, cielo. Si un texto no aparece una sola vez, avisa y no arranca.
- `vite.config.js` lo aplica al servir los archivos. El código de Strada no se modifica en disco.

## Qué es nuestro y qué no

Nuestro: trazado, anchura media, cuestas, taludes, árboles, matas, muros, señales principales y el Orion. De Strada: conducción, sonido, menús, cuentakilómetros, especies de árboles, helechos y flores.

Falta: las casas de Riego y San Miguel, las estaciones y la nieve, la hora del día, el modo en línea y la versión de móvil. La calzada tiene anchura constante (4,5 m). La vista interior y los choques fuertes siguen siendo los de su coche.
