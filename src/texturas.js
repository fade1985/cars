// Texturas generadas por código: ruido, muros y señales.
import * as THREE from 'three';
import { azar } from './mundo.js';

export function lienzo(w, h, pinta) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); return c;
}
export function textura(c, { repetir = true, color = true } = {}) {
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Pinta un material dos veces: el color y, con `alto`, su altura en grises (negro, la junta). De la altura sale el relieve.
// `alto` nulo: la altura es el propio color, hasta `tope` para que la pintura blanca no sobresalga.
function conRelieve(w, h, pinta, fuerza, { alto = true, tope = 255 } = {}) {
  const c = lienzo(w, h, pinta), map = textura(c), a = (alto ? lienzo(w, h, (g) => pinta(g, w, h, true)) : c).getContext('2d').getImageData(0, 0, w, h).data;
  const H = (x, y) => Math.min(tope, a[(((y + h) % h) * w + (x + w) % w) * 4 + 1]) / 255 * fuerza;
  const n = lienzo(w, h, (g) => { const d = g.createImageData(w, h), q = d.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const nx = H(x - 1, y) - H(x + 1, y), ny = H(x, y + 1) - H(x, y - 1), l = 127.5 / Math.hypot(nx, ny, 1), i = (y * w + x) * 4; q[i] = 127.5 + nx * l; q[i + 1] = 127.5 + ny * l; q[i + 2] = 127.5 + l; q[i + 3] = 255; }
    g.putImageData(d, 0, 0); });
  return { map, normalMap: textura(n, { color: false }) };
}
const gris = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
// Ruido fractal que encaja al repetirse: R grueso, G medio, B grano fino
export function ruido(n = 512) {
  const d = new Uint8Array(n * n * 4), capa = (cel, sem) => {
    const r = azar(sem), g = new Float32Array(cel * cel); for (let i = 0; i < g.length; i++) g[i] = r();
    return (x, y) => { const fx = x / n * cel, fy = y / n * cel, i = fx | 0, j = fy | 0; let t = fx - i, u = fy - j; t = t * t * (3 - 2 * t); u = u * u * (3 - 2 * u); const a = (p, q) => g[(q % cel) * cel + p % cel]; return (a(i, j) * (1 - t) + a(i + 1, j) * t) * (1 - u) + (a(i, j + 1) * (1 - t) + a(i + 1, j + 1) * t) * u; };
  };
  const o = [4, 8, 16, 32, 64, 128, 256].map((c, i) => capa(c, 11 + i));
  const mez = (x, y, a, b) => { let s = 0, w = 0, k = 1; for (let i = a; i < b; i++) { s += o[i](x, y) * k; w += k; k *= .62; } return s / w; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const p = (y * n + x) * 4;
    d[p] = 255 * mez(x, y, 0, 5); d[p + 1] = 255 * mez(x, y, 3, 7); d[p + 2] = 255 * mez(x, y, 5, 7); d[p + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
export const piedra = () => conRelieve(512, 256, (g, w, h, alto) => { // muro de granito con ventanas; 8 x 4 m
  const r = azar(9); g.fillStyle = alto ? '#000' : '#7d766b'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 9) for (let x = -r() * 20; x < w;) { const a = 9 + r() * 17, v = 112 + r() * 60; g.fillStyle = alto ? gris(v) : `rgb(${v},${v * .95 | 0},${v * .85 | 0})`; g.fillRect(x + 1, y + 1, a - 1.6, 7.6); x += a; }
  for (const x of [w * .25, w * .75]) { g.fillStyle = '#b9b2a4'; g.fillRect(x - 34, 72, 68, 96); g.fillStyle = '#5a3d28'; g.fillRect(x - 26, 82, 52, 80); g.fillStyle = '#1d2a33'; g.fillRect(x - 21, 87, 19, 70); g.fillRect(x + 2, 87, 19, 70); }
}, 1.1);
// Chapado de piedra y lamas (persianas, cierres metálicos y chapa): blancos, porque el tono lo pone cada casa
export const aplacado = () => conRelieve(512, 512, (g, w, h, alto) => { const r = azar(33); g.fillStyle = alto ? '#000' : gris(168); g.fillRect(0, 0, w, h);
  for (let k = 0; k < 6; k++) for (let i = -1; i < 4; i++) { const v = 214 + r() * 34; g.fillStyle = alto ? gris(200) : `rgb(${v | 0},${v * .985 | 0},${v * .96 | 0})`; g.fillRect((i + (k % 2) / 2) * w / 4 + 1.2, k * h / 6 + 1.2, w / 4 - 2.4, h / 6 - 2.4); }
  for (let i = 0; i < 5000; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.07)`; g.fillRect(r() * w, r() * h, 2, 2); } }, 1);
export const lama = () => conRelieve(32, 256, (g, w, h, alto) => { for (let i = 0; i < 8; i++) for (let y = 0; y < 32; y++) { const t = y / 32, v = alto ? 255 * Math.sin(Math.min(1, t * 1.12) * 3.14) : t > .9 ? 120 : 214 + 40 * Math.sin(t * 3.14); g.fillStyle = gris(v); g.fillRect(0, i * 32 + y, w, 1); } }, 5);
export const ladrillo = () => conRelieve(256, 256, (g, w, h, alto) => { // blanco: el tono lo pone cada fachada
  const r = azar(16); g.fillStyle = alto ? '#000' : '#b9b4a8'; g.fillRect(0, 0, w, h); for (let k = 0; k < 24; k++) for (let i = -1; i < 7; i++) { const v = 205 + r() * 50 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect((i + (k % 2) / 2) * w / 6 + 1, k * h / 24 + 1, w / 6 - 2, h / 24 - 2); }
}, .7);
export const losas = () => conRelieve(256, 256, (g, w, h, alto) => {
  const r = azar(17); g.fillStyle = alto ? gris(90) : '#8d8a82'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const v = 158 + r() * 26 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 12})`; g.fillRect(i * w / 6 + 1, j * h / 6 + 1, w / 6 - 2, h / 6 - 2); }
  for (let i = 0; i < 2500; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.08)`; g.fillRect(r() * w, r() * h, 2, 2); }
}, 1.2);
