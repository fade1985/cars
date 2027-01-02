# Terminar el Honda Civic

Apuntes del 1 de enero de 2027, al día a 2 de enero. La carrocería lisa gusta como ha quedado: **si se toca algo, es para añadir o retocar piezas, no para volver a hacerla**.

## Cómo va

| Hecho | Qué | Dónde se toca |
|---|---|---|
| [x] | Carrocería, juntas, retrovisores y antena | `tools/civic_chapa/` |
| [x] | 1. Faros, con la franja cromada y el emblema que los une | `faro`, `franja` y `emblema`, en `opticas.py` |
| [x] | 2. Pilotos y la franja que los une | `piloto_centro`, `piloto_dentro` y `piloto_fuera`, en `opticas.py` |
| [x] | 3. Parrilla de panal y antinieblas | `parrilla` y `antiniebla`, en `opticas.py` |
| [x] | 4. Alerón, cerrado por debajo, y la luneta de abajo con su marco | `AL` y `luneta de abajo`, en `montar.py` |
| [x] | 5. Corte detrás de las ruedas traseras, junto al estribo | paneles `pie` y `costado`, en `paneles1.py` |
| [x] | 6. Cuatro sensores de aparcamiento atrás (se ven en las fotos) | `sensores`, en `montar.py` |
| [ ] | 7. Llantas: siguen siendo las de Tripo, pintadas | opcional; el neumático (`goma`) ya se hace por código |
| [ ] | 8. Rejilla de abajo del parachoques trasero: bordes irregulares, de Tripo | opcional; tiene demasiado relieve para hacerla como las ópticas |

**Fotos.** Están en `referencias/`, que **no se sube a git**: hay que copiar esa carpeta a mano a otro PC.

**Decidido ya.** El coche no lleva techo solar, ni la pieza que había detrás de las ruedas traseras. De las fotos manda la forma, no el color. Se busca que todo quede liso y natural, sin restos de la malla de Tripo.

**Faros, pilotos, parrilla y antinieblas.** Cada pieza es una superficie lisa con el contorno medido. El interior (parábolas, bombillas, prismas, panal) se dibuja como un mapa de profundidad, y de ahí salen el relieve, el color y los brillos, todo en una sola textura. Encima va un cristal transparente, con el material `cristal`. Conservan los materiales `faro` y `piloto`, porque `src/orion.js` los usa para encender las luces.

## Preparar el otro PC

```
git pull
npm install
pip install -r tools/requirements.txt
python tools/civic.py
```

El último rehace el coche entero desde `modelos/civic_tripo.glb`, que sí está en git, y tarda entre uno y medio y tres minutos. Hay que pasarlo una vez, aunque no se cambie nada: deja en `tools/cache/civic/` las medidas que usan los demás pasos. Necesita también Node, por `tools/orion_lejos.mjs`. Probado con Python 3.14 y 3.15 en Windows; si la salida se manda a un archivo, hace falta `PYTHONUTF8=1`.

Después, `git status` no debería marcar `public/datos/civic.glb`: en el PC de siempre sale idéntico, byte a byte. En otro podría cambiar algún decimal; si al verlo es el mismo coche, no pasa nada.

Blender no hace falta: todo sale de los scripts.

## Cómo está hecha la carrocería

La malla de Tripo tiene bien la forma general, pero la chapa venía con bultos y los bordes a mordiscos. Se usa solo de molde:

1. `tools/civic.py` le quita la cuña, separa ruedas, lunas, faros y pilotos, la repinta y guarda el coche de partida en `tools/cache/civic/base.glb`.
2. `vistas.py` mide el molde desde siete lados, a un milímetro por píxel, con la media de las dos mitades. Deja dibujado cada lado con su cuadrícula en `g_*.png`.
3. `trazos.py` tiene las juntas, las aristas y los bordes. Se dan a ojo sobre una vista y cada uno se ajusta solo al surco (`-1`) o a la arista (`1`) más cercanos; con `0` o con `pon` se queda donde se pone.
4. `paneles1.py`, `paneles2.py` y `paneles3.py` hacen cada panel: los bordes que lo cierran, las aristas que lo parten y una superficie lisa en cada trozo. Los cantos van doblados hacia dentro.
5. `opticas.py` hace los faros, los pilotos, la parrilla y los antinieblas, con su textura.
6. `montar.py` quita del coche de partida la chapa que tapan los paneles, pone un fondo oscuro tras las juntas, añade el tirador, los retrovisores, la antena, el alerón, la luneta de abajo y los sensores, monta las ópticas, rehace la versión de lejos y escribe `public/datos/civic.glb`.

Medidas en metros: x a la derecha, y hacia arriba y el morro hacia -z. Se trabaja solo con la mitad derecha y se copia a la otra, salvo `capo`, `techo`, `porton`, `porton_a` y `aleron`, que van enteros. Los contornos son de antes de `encajar`, que estira el coche a su batalla real al final.

| Archivo | Paneles |
|---|---|
| `paneles1.py` | `puerta_d`, `puerta_t`, `bajos`, `costado`, `tira_l` (junto a la luneta), `pie` |
| `paneles2.py` | `capo`, `techo`, `canal`, `porton`, `porton_a` (arriba del portón), `aleron` (solo marca qué se quita: el bueno se hace en `montar.py`) |
| `paneles3.py` | `trasero`, `delantero`, `labio`, `marco_p` (marco de la parrilla) |

## Cambiar algo sin esperar tres minutos

Si solo cambian los trazos o los paneles, basta con estos pasos, unos 40 segundos en total:

1. `python tools/civic_chapa/curvas.py`, si ha cambiado `trazos.py`.
2. `python tools/civic_chapa/paneles1.py`, `paneles2.py` y `paneles3.py`. Los tres hacen falta, y se pueden lanzar a la vez. Con `dibujos` detrás dejan en la caché un `r_*.png` por panel, con lo que se aparta del molde.
3. `python tools/civic_chapa/opticas.py`, si ha cambiado algo de las ópticas.
4. `python tools/civic_chapa/montar.py`.

`tools/civic.py` borra al acabar lo que dejan los paneles, así que después hay que volver a pasar los tres antes de `montar.py`.

Si cambia un contorno o la pintura de `tools/civic.py`, hay que pasar `tools/civic.py` entero.

Cada panel dice cuánto se aparta del molde, de media y como mucho en el 95 % de los puntos, en milímetros. En las puertas son décimas; en el capó llega a casi 4, a propósito, porque ahí el molde tiene reflejos de las fotos hechos relieve. También se apartan, hasta 9, dos esquinas pequeñas del portón.

## Qué vigilar

- **Triángulos:** la prueba admite menos de 85.000 sin contar la versión de lejos, y ya hay 83.945. Para añadir algo hay que ahorrar en otro sitio, no subir el límite. Lo que más gasta es la carrocería (54.488).
- **Peso:** menos de 6 MB; ahora son 5,6.
- **Si un panel no se cierra**, el script se para y dice qué borde queda suelto. Suele arreglarse alargando ese borde en `trazos.py`.
- **Si asoma algo viejo** por encima de un panel, mirar `hunde` y `tapado`, en `montar.py`.

## Antes de dar algo por bueno

Cuando solo cambia el coche, pocas pruebas: `node --test pruebas/coche.test.js`, `npm run build` y mirarlo de cerca en el juego (en el menú, pulsando sobre el coche), en plata y en un color oscuro, que es donde más se notan los bultos.
