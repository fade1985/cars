# Prueba: nuestra ruta con el motor de Strada

Del metro 3700 al 4300 de la ruta de San Miguel (de la salida de Riego a la entrada de San Miguel, 600 m), dibujados con el motor de [Strada](https://github.com/Leonxlnx/Strada) (licencia MIT). Es una prueba aparte: no toca el juego.

```
npm run poc
```

Abre http://localhost:5174. La primera vez baja Strada (unos 90 MB) a `poc-strada/strada/`, que no se guarda en git. Con `?test=1&samples=7` no arranca la partida y en la consola se puede llamar a `show(metro, 'afternoon' | 'sunset', cámara)`.

![El mismo punto (metro 4010) en nuestro juego y en la prueba](comparacion.jpg)

## De dónde sale el fotorrealismo

Strada usa la misma biblioteca que nosotros, three.js, pero solo como capa de WebGL: no usa sus materiales, sus luces ni sus sombras. Tampoco es cuestión de técnicas sueltas, porque varias ya las tenemos: rayos de sol entre las copas, suavizado entre fotogramas, resplandor, hojas a contraluz y el paisaje reflejado en el coche.

| | Strada | Nuestro juego |
|---|---|---|
| Luz y bruma | Una sola función, igual para todos los materiales, con los colores ajustados a ojo | Materiales y luces de serie de three.js, retocados uno a uno |
| Ambiente | Bosque tras la lluvia, sol bajo de frente y bruma dorada | Día despejado y seco, con sol alto |
| Asfalto | Mojado, con charcos que reflejan la escena de verdad | Seco, con textura y grietas; no hay versión mojada |
| Suelo | Hojarasca, musgo, tierra y roca mezclados con relieve, y oscurecidos junto a troncos y piedras | Texturas de suelo, con terraplenes desnudos a la vista |
| Sotobosque | Entre 2.000 y 3.600 plantas por cada 80 m, con helechos, zarzas y flores pegados al asfalto | Hierba y matas sueltas |
| Imagen final | Desenfoque de movimiento, destellos y revelado de película | Resplandor y curva de tonos neutra |

Lo que más se nota, por este orden: el ambiente (sol bajo y bruma), el asfalto mojado con reflejos y el sotobosque que tapa el terraplén.

## Cómo está hecha

- `hacer-tramo.mjs` saca de nuestros datos el trazado, el peralte, la ladera, el relieve de 8 km alrededor, los árboles y matas medidos y los muros, y los deja en `datos/tramo.js`. Hay que repetirlo si cambian los datos: `node poc-strada/hacer-tramo.mjs`.
- `cambios/` sustituye módulos enteros de Strada: la ruta (`route.js`), las plantas (`scatter.js`), el fondo (`crinale.js`), lo que no usamos (`apagados.js`) y el coche (`orion.js`).
- `parches.js` cambia líneas sueltas de los demás: ancho, rayas, señales, cielo. Si un texto no aparece una sola vez, avisa y no arranca.
- `vite.config.js` lo aplica al servir los archivos. El código de Strada no se modifica en disco.

## Qué es nuestro y qué no

Nuestro: trazado, anchura media, cuestas, taludes, árboles, matas, muros, señales principales y el Orion. De Strada: conducción, sonido, menús, cuentakilómetros, especies de árboles, helechos y flores.

Falta: las casas de Riego y San Miguel, las estaciones y la nieve, la hora del día, el modo en línea y la versión de móvil. La calzada tiene anchura constante (4,5 m). La vista interior y los choques fuertes siguen siendo los de su coche.
