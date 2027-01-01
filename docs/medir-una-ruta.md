# Medir una ruta

Cómo se copia una carretera real: curvas, anchura, altitud, peraltes, cunetas y taludes. Es el método de El Puente a San Miguel y el que hay que usar en las siguientes. Primero la forma; las texturas y el decorado van después. El orden de trabajo y los errores que hay que evitar están en [plan-ruta-nueva.md](plan-ruta-nueva.md).

## De dónde sale cada cosa

| Qué | Fuente | Precisión |
|---|---|---|
| Altitud, peralte, bombeo, cunetas y taludes | Láser aéreo LiDAR-PNOA, 3ª cobertura (2025, 5 puntos por m²) | 1,5 cm |
| Eje | Raya central en el láser y en la ortofoto PNOA; donde no se ve, el centro entre los dos bordes del asfalto | 3 cm donde hay raya; hasta medio metro bajo árboles |
| Anchura | Línea blanca del borde, en la ortofoto y en el láser | 10 cm |
| Sitio y altura de cada árbol y mata a menos de 14 m del asfalto | El mismo láser (puntos de vegetación) | medio metro |
| Qué hay en cada sitio, y comprobar | Google Street View y la vista de satélite | solo para mirar |

OpenStreetMap solo da el punto de partida: se deja muchas curvas pequeñas. De Google no se copia ninguna medida ni imagen, por licencia y porque el IGN es más exacto.

## Pasos

1. **Bajar el láser.** En la [página de la 3ª cobertura](https://centrodedescargas.cnig.es/CentroDescargas/lidar-tercera-cobertura) del CNIG se buscan los cuadrados de 1 × 1 km que pisa la ruta. El nombre lleva la esquina noroeste en km UTM: `PNOA_2025_CYL_692-4661_H29_NPC01.LAZ`. Tiene captcha, así que los baja una persona. Pesan unos 70 MB cada uno y no van al repositorio.
2. **Crear la zona**, si es nueva, con los comandos del README, hasta `preparar.py`.
3. **Crear `tools/medir/<zona>.json`** copiando el de `lomba`, con `mano`, `fijas` y `limites` vacíos.
4. **Medir:** `python3 tools/medir/medir.py <zona>`. Son unos dos minutos la primera vez. Lo ya bajado y la nube recortada se guardan en `tools/cache/<zona>/medir/`; si cambian los LAZ, se borra `nube.npy`.
5. **Revisar toda la vía a ojo:** `python3 tools/medir/medir.py <zona> ver 0 90 180 …` dibuja cada 90 m la ortofoto de hoy, la de 2014, el brillo del láser y su altura, con el eje y los bordes medidos en rojo. Donde el rojo no siga la carretera, se corrige en el JSON.
6. **Repetir** con lo corregido: `medir.py <zona> eje perfil escribir comprobar`. Son unos segundos.
7. **Comparar con Street View:** `node tools/medir/parejas.mjs <zona> 640 1700 …` da el mismo punto y rumbo en Street View y en el juego. Mirar sobre todo pueblos, cruces, curvas bajo árboles y estrechamientos.
8. **Anotar las rayas** (`rayas` en el JSON) mirando la ortofoto y Street View.
9. **Anotar los márgenes** en `src/margenes.js`, recorriendo Street View cada 25 m: qué suelo tiene cada borde (piedra, tierra, hierba u hojas secas), qué plantas son y qué quitamiedos existen. Los paneles de curva, señales, farolas, vallas y cunetas de hormigón van con las calles (`firmes`, `cierres`, `senales`, `farolas`). Lo que no se ve en la foto, no se pone.
10. **Pasar las pruebas** (`npm test`) y conducirla entera.

## Un pueblo, casa por casa

Como están hechos Riego de Lomba (`src/riego.js`) y El Puente con su salida (`src/elpuente.js`, `src/afueras.js`), con las casas medidas de `src/casa.js`:

1. **Planta y tejado, del láser.** `laser.py <zona> tejados 360 660` da el `techo`, el `alero` y la `cumbre` de cada casa, listos para copiar, y un dibujo con su número. Donde avisa de que no casa, suele haber varios cuerpos pegados: se mira con `plano 360 660 --en=x,z,40`, que pone las altitudes, y se mide cada cuerpo con `tejado` y sus cuatro esquinas. Los datos van en `techo`, `alero` y `cumbre` (o en `borde` y `punta` si la planta no es un rectángulo; `mansarda` para los faldones casi verticales). El láser ve el tejado, no la pared: lo que sobresale (`vuelo`) se ajusta con la foto.
2. **Fachadas, mirando.** Se abre Street View delante de cada casa y se anota cara por cara: puertas, ventanas, corredores, galerías, zócalos y canalones, de izquierda a derecha y con su altura.
3. **Muros, vallas y escaleras.** Su altura y su sitio se leen en cortes del láser a lo ancho de la calle (`laser.py <zona> cortes 360 420 4`) o a los lados de una línea cualquiera (`muro x,z x,z`). El tipo, en la foto. Los árboles los da `laser.py <zona> arboles 360 660`; la especie, la foto. Lo que no sigue la calle (un árbol en una plaza, una tapia que se aleja) se sitúa con sus coordenadas del mundo en vez de metro y distancia al eje.
4. **Comparar desde el mismo punto.** La dirección de Street View lleva la latitud y la longitud exactas de la foto: se pasan a UTM 29N y se vuela hasta ahí con `?volar=zona,x,z,2.5,rumbo,-0.08`. Tres metros de error ya engañan, y el ángulo de visión también: el vuelo usa 55°, así que en la dirección de Street View va `fov=55`. Con 80 todo parece 1,6 veces más lejos. Si la foto tiene otro ángulo, se pone detrás, `?volar=zona,x,z,2.5,rumbo,-0.08,80`. `parejas.mjs` da las dos direcciones con el mismo (`--fov=80` para cambiarlo).
5. **Situar lo que no está en el láser.** Farolas, postes, pilares, portones y señales se sitúan con `node tools/medir/pixel.mjs <zona> "<dirección de Street View>" x,y …`, que dice en qué metro y a qué distancia del eje pisa cada píxel de la foto. Hasta 10 m acierta con menos de un metro de error; más lejos, hay que cruzar dos fotos.
6. **Cruzarlo en los dos sentidos**: el coche no puede rozar ninguna esquina. `node tools/medir/choques.mjs <zona> 360 660` dice de una vez qué pisa la calzada, qué edificios se pisan y dónde golpea el coche. Mira todo el ancho; `npm test`, solo el eje y los bordes. Si la caja con la que choca una casa torcida pisa la calzada, se parte en varias con `choque`. Donde la barandilla de un puente acaba antes de lo normal, se anota en `cortes` (`src/margenes.js`).

### Los comandos del láser

Son de `tools/medir/laser.py` y necesitan las bibliotecas de `tools/requirements.txt`. La primera vez en cada tramo leen los archivos LAZ; lo recortado queda en `tools/cache/<zona>/medir/`. Comprobados con la salida de El Puente, que se hizo a mano (metros 360 a 660):

- **Tejados:** en las casas sueltas, la cumbrera sale a menos de 6 cm de la que hay puesta. La peor esquina queda a menos de medio metro en la mitad de ellas; en las demás, un porche o un balcón ensancha la planta hasta 1,9 m: se ve en el dibujo y se arregla midiendo con `tejado` solo el cuerpo de la casa. Los cuerpos pegados hay que partirlos.
- **Cortes:** el muro de los frutales (a 3,9 m, de 0,95) sale a 4 m y de 1; el de las cabañas, con sus 2,2 m.
- **Árboles:** de los 160 que hay, 137 salen a menos de 2 m. Los demás están arrimados a otros o se pusieron mirando la foto. Salen también matas altas, que se repasan con ella.

## Un atajo

Una calle que sale de la ruta y vuelve a ella más adelante puede conducirse. Va en el campo `atajo` del pueblo (ejemplo: `src/riego.js`): cada 2 m, el eje, la altitud, la media anchura del firme y la caída, medidos igual que la carretera. `Mundo.atajar` la convierte en una vía, y con eso el suelo que se pisa es el que se ve, el coche no cuenta como salido y el avance se reparte entre el metro en que deja la ruta y el metro en que la retoma.

Las demás calles van en `calles` y son solo decorado: a más de 13 m de la carretera el juego da al coche por salido. Su recorrido se saca de la ortofoto del IGN, no a ojo. La boca se abre sola en curva hasta el borde del asfalto: `boca` es el radio (0, sin abrir), `ancho` puede ser una lista con un valor por punto y `cola: 0` quita el final que se pierde en el campo. Una entrada no debe acabar nunca cuadrada contra la carretera.

La prueba del atajo lo recorre entero en los dos sentidos y falla si el coche choca, pisa fuera del firme o se da por salido.

## El archivo de la ruta

Todo va en metros desde el principio de la vía (`s`) y metros a la derecha (`lat`), **sobre la vía de partida**, que queda guardada en `partida_<zona>.json`. No se borra: si se rehace, las correcciones a mano dejan de casar.

- `ref`, `ini`, `fin`: vía y tramo de la ruta. `laz`: dónde están los archivos del láser.
- `busca`: hasta cuántos metros del eje de partida se busca la raya en la foto (1,3 si no se dice). Con un trazado de OpenStreetMap sin corregir hace falta más.
- `mano`: listas de `[s, lat]` por donde pasa el eje donde ni la raya ni los bordes se ven bien (árboles, cruces, plazas).
- `linea.limites`: `[s0, s1, mín, máx]` de la distancia del eje a la línea blanca. `linea.fijas`: `[s0, s1, valor]` o `[s0, s1, desde, hasta]`. Ahora mismo los límites separan la carretera ancha de la estrecha.
- `rayas.eje`: `[s0, s1, raya]`, con 0 sin raya, 1 discontinua (lo normal) y 2 continua. `rayas.borde`: `[s0, s1, lado, raya]`, con lado -1 izquierda, 1 derecha y 0 los dos; lo normal es continua. `rayas.claro`: donde el asfalto pasa de oscuro a claro.

## Lo que se escribe

- `mundo.json`: la vía cada 2 m, con `medio` (medio ancho del asfalto) y `caida` (pendiente hacia la derecha a cada lado del eje, en milésimas). `desvio` y `avance` llevan del eje nuevo al de antes, sobre el que están anotadas las calles y las casas.
- `cuneta.bin`: altura del suelo respecto al borde del asfalto, a 12 distancias de 0 a 6 m, a cada lado.
- `franja.bin`: suelo de 2 m a menos de 50 m de la vía.
- `margen.bin`: árboles y matas a menos de 14 m del asfalto, con su altura. Ahí sustituye a `arboles.bin`, que es menos fino. Se rehace con `medir.py <zona> margen`, en unos segundos.

## Lo que ya nos ha engañado

- **La ortofoto y el láser no casan bajo los árboles**, hasta medio metro. Manda el láser.
- **El láser no trae el agua ni los tableros de los puentes** como suelo: ahí se conserva lo tallado a mano.
- **Un peralte del 12 % puede ser real.** En la plaza de Riego lo es: miles de puntos lo confirman.
- **Las casas estaban colocadas sobre el eje viejo.** Al mover la vía, alguna queda dentro: se recoloca con la fachada que se ve en el láser.
- **Google puede dar la posición de la foto corrida unos metros**, igual en todo un tramo: en San Miguel, 4 m al norte. Se nota porque la cámara sale fuera de su carril. Se saca con dos o tres esquinas que ya dé el láser y se le pasa a `pixel.mjs` con `--corrige=x,z`.
- **Una franja gris en la ortofoto no es hormigón.** En la subida y en el monte era piedra suelta o tierra: el material se mira en Street View.
- **El láser da la copa, no el tronco.** Si la copa asoma sobre la calzada, el tronco se pone a 1,3 m del asfalto o más.
- **Street View engaña con las anchuras**, porque su gran angular estira los lados. A ojo sirve para ver formas, no para medir; para situar algo está `pixel.mjs`, que deshace la perspectiva.
- **Cuidado con partir de los datos ya medidos.** Por eso existe `partida_<zona>.json`: todo se calcula siempre desde ahí.

## Resultado en El Puente a San Miguel

`comprobar` compara lo que lee el juego con el láser:

- Altura del asfalto: 1,4 cm de diferencia mediana y 4 cm en el peor 5 % de 98.500 puntos.
- Raya central: 2,5 cm de mediana y 17 cm en el peor 10 %, en los 3,5 km donde se ve.
- El eje se movió 7 cm de mediana y 2,35 m como mucho (la curva del km 3,05, bajo árboles).
- Quedan 33 m sin ninguna pista del eje, interpolados, y 64 m con pocos puntos de altura.
