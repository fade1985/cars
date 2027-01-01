// Versiones ligeras: menos hojas en la sombra de los árboles y copas sencillas para los que están lejos.
import * as THREE from 'three';

export const movil = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

// Baraja las láminas de una copa para poder dibujar solo una parte sin que se note por dónde falta
export function barajar(geo, r) {
  const a = geo.index.array, n = a.length / 6; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); for (let k = 0; k < 6; k++) [a[i * 6 + k], a[j * 6 + k]] = [a[j * 6 + k], a[i * 6 + k]]; }
}
// En la sombra, donde las hojas se funden en una mancha, basta con esa parte
export function sombraLigera(malla, parte) {
  const n = Math.ceil(malla.geometry.index.count / 6 * parte) * 6;
  malla.onBeforeShadow = (r, o, c, sc, g) => g.setDrawRange(0, n); malla.onAfterShadow = (r, o, c, sc, g) => g.setDrawRange(0, Infinity);
}
// Copia de un objeto que solo sale en el mapa de sombras: al dibujar la escena no pone ni un triángulo
export function soloSombra(obj) {
  const c = obj.clone(); c.traverse((o) => { if (!o.isMesh || !o.castShadow) { o.visible = !o.isMesh; return; } const g = new THREE.BufferGeometry(); for (const a in o.geometry.attributes) g.setAttribute(a, o.geometry.attributes[a]); g.setIndex(o.geometry.index); g.setDrawRange(0, 0); o.geometry = g;
    o.onBeforeShadow = () => g.setDrawRange(0, Infinity); o.onAfterShadow = () => g.setDrawRange(0, 0); });
  return c;
}
// La misma copa con una lámina de cada `cada`, más grande para que tape casi lo mismo. Con la copa ya barajada, las que quedan salen repartidas
export function aligerar(geo, cada) {
  const n = Math.ceil(geo.index.count / 6 / cada), g = new THREE.BufferGeometry(), idx = [], k = Math.sqrt(cada) * .8, de = geo.index.array, sale = {}; for (const a of ['position', 'normal', 'uv', 'color']) sale[a] = [];
  for (let i = 0; i < n; i++) { const b = Math.min(...de.slice(i * 6, i * 6 + 6)), p = geo.attributes.position, c = [0, 1, 2].map(e => (p.array[b * 3 + e] + p.array[b * 3 + 3 + e] + p.array[b * 3 + 6 + e] + p.array[b * 3 + 9 + e]) / 4);
    for (let v = 0; v < 4; v++) { for (let e = 0; e < 3; e++) sale.position.push(c[e] + (p.array[(b + v) * 3 + e] - c[e]) * k); for (const a of ['normal', 'uv', 'color']) { const { array, itemSize: w } = geo.attributes[a]; for (let e = 0; e < w; e++) sale[a].push(array[(b + v) * w + e]); } }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  for (const a in sale) g.setAttribute(a, new THREE.Float32BufferAttribute(sale[a], geo.attributes[a].itemSize)); g.setIndex(idx); return g;
}
// Del tronco, solo la guía: el primer cilindro de los que lo forman, sin las ramas
export function soloGuia(geo) { const g = new THREE.BufferGeometry(); for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); g.setIndex([...geo.index.array.slice(0, 54)]); return g; }
