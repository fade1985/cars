// Versiones ligeras para el móvil: menos hojas en la sombra de los árboles.

// Baraja las láminas de una copa para poder dibujar solo una parte sin que se note por dónde falta
export function barajar(geo, r) {
  const a = geo.index.array, n = a.length / 6; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); for (let k = 0; k < 6; k++) [a[i * 6 + k], a[j * 6 + k]] = [a[j * 6 + k], a[i * 6 + k]]; }
}
// En la sombra, donde las hojas se funden en una mancha, basta con esa parte
export function sombraLigera(malla, parte) {
  const n = Math.ceil(malla.geometry.index.count / 6 * parte) * 6;
  malla.onBeforeShadow = (r, o, c, sc, g) => g.setDrawRange(0, n); malla.onAfterShadow = (r, o, c, sc, g) => g.setDrawRange(0, Infinity);
}
