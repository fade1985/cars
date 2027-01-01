# Plan para una ruta nueva

Orden de trabajo para que salga bien a la primera. Recoge lo aprendido en El Puente a San Miguel. Los comandos y los detalles están en [medir-una-ruta.md](medir-una-ruta.md). Lo que falta de esa ruta, por tramos, está en [plan-detalle-sanmiguel.md](plan-detalle-sanmiguel.md).

**La regla principal: medir antes de colocar.** Casi todo lo que hubo que rehacer se había puesto a ojo y se comparó después.

## Qué fuente manda en cada cosa

| Para saber | Se usa | No se usa |
|---|---|---|
| Altitud, peralte, cunetas y taludes | Láser del IGN (LiDAR, archivos LAZ) | Google Earth, perfiles de otras webs |
| Curvas y ancho | Foto aérea del IGN (ortofoto) junto con el láser | El mapa dibujado de Google u OpenStreetMap: redondea las curvas |
| Tejados, altura y planta de las casas | Láser | Las huellas de los mapas: faltan casas, sobran y se repiten |
| Muros, vallas altas, árboles | Láser para el sitio y la altura; Street View para saber qué son | — |
| Farolas, postes, portones, señales | Street View, medido con `pixel.mjs` | Street View a ojo |
| Fachadas, materiales, rayas, plantas | Street View | La foto aérea: confunde tierra con hormigón |

El satélite de Google Maps y Google Earth valen para orientarse. Las medidas salen del IGN, que es más exacto y se puede usar.

## Fase 0. Antes de empezar

- [ ] Dibujar la ruta sobre el mapa y que el usuario la confirme **calle por calle en cada pueblo**. En Riego se empezó por la calle equivocada.
- [ ] Decidir ya qué calles serán atajos que se conducen y cuáles solo decorado.
- [ ] Comprobar que hay láser de 2025 de toda la zona y pasarle al usuario la lista de archivos. La descarga lleva captcha y la hace una persona.
- [ ] Ver si la zona cae en el huso UTM 29. Las herramientas lo dan por hecho; al este del meridiano 6° oeste hay que adaptarlas.
- [ ] Anotar la fecha de las fotos de Street View y del láser: entre una y otra puede haber obras.

## Fase 1. La carretera entera

- [ ] Medir eje, ancho, altitud y peralte con `medir.py`, toda la ruta de una vez.
- [ ] Revisar las hojas de `medir.py ver` cada 90 m y corregir donde la línea no siga el asfalto, sobre todo bajo árboles, en cruces y en plazas.
- [ ] Anotar rayas y márgenes.

**No se pasa de aquí hasta que** `comprobar` dé unos 2 cm de error típico en altura y en la raya central, y la ruta se conduzca entera sin escalones ni salidas. Si el eje se mueve después, se descolocan las casas.

## Fase 2. Cada pueblo, por tramos de unos 300 m

Un tramo se termina del todo antes de empezar el siguiente. En este orden:

1. **Láser.** Tejados, aleros, cumbreras, muros y árboles del tramo.
2. **Fotos.** Street View cada 20 o 25 m, a los dos lados, más las calles que se ven desde la carretera. Se sacan todas de una vez.
3. **Lista con medidas.** Con esas fotos se anota cada objeto y su sitio, calculado con `pixel.mjs`: pilares, portones, farolas, postes, señales, contenedores, principio y final de cada muro, bordillos. Solo entonces se escribe en el juego.
   - Se marca el pie del objeto, donde toca el suelo.
   - A más de 10 m de la cámara se cruza con una segunda foto.
   - Lo que no se ve en ninguna foto no se inventa. Si hace falta suponerlo, se anota como supuesto.
4. **Fachadas**, cara por cara.
5. **Limpiar lo automático.** Quitar casas repetidas (`quita`) y árboles sembrados donde la foto no tiene ninguno (`claros`).
6. **Comparar** desde los mismos puntos de las fotos, con `fov=55` en Street View. Más una vista desde arriba, que enseña lo que a ras de suelo no se nota.

**El tramo está terminado cuando:**

- [ ] Cada objeto de la foto está en el juego y no hay ninguno de más.
- [ ] En cada comparación, los objetos cercanos caen en el mismo sitio de la imagen.
- [ ] Ninguna casa, farola ni muro pisa la calzada, y se cruza en los dos sentidos sin golpes.
- [ ] Pasan las pruebas y la compilación, y hay un commit.

## Fase 3. Toda la ruta

- [ ] Conducirla entera en el juego en los dos sentidos, y también los atajos.
- [ ] Mirar las uniones entre tramos.
- [ ] Texturas y efectos, lo último.

## Errores cometidos y cómo se evitan

| Qué pasó | Cómo se evita |
|---|---|
| La ruta pasaba por la calle de arriba de Riego y no por la principal | Confirmar el recorrido al principio (fase 0) |
| Había escaleras en mitad del camino cerca de San Miguel | Conducir la ruta entera antes de poner casas |
| Las curvas pequeñas no estaban en el mapa | Eje medido en la foto aérea y el láser |
| Las casas quedaron descolocadas al corregir la carretera | Carretera cerrada antes que las casas |
| La calle de arriba era decorado y no se podía conducir | Decidir los atajos en la fase 0 y medirlos como carretera |
| Farolas, postes y portones de 2 a 6 m fuera de sitio | `pixel.mjs` antes de colocar |
| Se comparaba el juego a 55° con fotos a 80° | El mismo ángulo en los dos lados |
| Árboles y casas que no existen | Repasar lo automático en cada tramo |
| Se tomó por hormigón lo que era tierra | El material se mira en Street View |

## Para gastar menos

- Un pueblo por sesión, y los tramos seguidos: la sesión ya tiene las medidas cargadas.
- Fotos y medidas de una vez. Lo caro es repetir capturas y comparaciones.
- Comparar una vez con todo el tramo puesto, no objeto a objeto.

## Pendiente antes de la próxima ruta

- **Hacer herramientas de los programas del láser.** Los que miden tejados, muros y árboles, y los que buscan choques, son borradores hechos para esta ruta. Hay copia en `tools/cache/lomba/borradores/`, que no va al repositorio. Convertirlos en comandos de `tools/medir/` ahorraría rehacerlos en cada pueblo.
- **Volar con el ángulo de la foto.** Que `?volar=` acepte el ángulo, para comparar con fotos de cualquier amplitud.
- **Repasar farolas, postes, portones y señales de El Puente y Riego** con `pixel.mjs`: se colocaron antes de tenerlo.
