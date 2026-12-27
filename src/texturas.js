// Texturas generadas por código: ruido, asfalto, muros, pizarra, hojas y señales.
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
export const asfalto = () => textura(lienzo(512, 1024, (g, w, h) => {
  const r = azar(5), m = w / 6.8; // px por metro a lo ancho; la textura cubre 12 m de largo
  g.fillStyle = '#5d5f61'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) { const v = 60 + r() * 75 | 0; g.fillStyle = `rgba(${v},${v},${v + 2},.4)`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  for (const x of [1.0, 2.55, 4.25, 5.8]) { const l = g.createLinearGradient((x - .4) * m, 0, (x + .4) * m, 0); l.addColorStop(0, 'rgba(30,30,32,0)'); l.addColorStop(.5, 'rgba(30,30,32,.26)'); l.addColorStop(1, 'rgba(30,30,32,0)'); g.fillStyle = l; g.fillRect((x - .4) * m, 0, .8 * m, h); }
  g.strokeStyle = 'rgba(40,40,42,.3)'; g.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) { let x = r() * w, y = 60 + r() * (h - 260); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += (r() - .5) * 26, y += 8 + r() * 12); g.stroke(); }
  g.fillStyle = 'rgba(232,232,226,.88)';
  g.fillRect(.22 * m, 0, .11 * m, h); g.fillRect(w - .33 * m, 0, .11 * m, h);
  g.fillRect(w / 2 - .055 * m, h * .1, .11 * m, h * .38); // discontinua
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 1800; i++) { g.fillStyle = 'rgba(80,81,83,.45)'; g.fillRect(r() * w, r() * h, 2, 2); }
}));
export const piedra = () => textura(lienzo(512, 256, (g, w, h) => { // muro de granito con ventanas; 8 x 4 m
  const r = azar(9); g.fillStyle = '#7d766b'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 9) for (let x = -r() * 20; x < w;) { const a = 9 + r() * 17, v = 112 + r() * 60; g.fillStyle = `rgb(${v},${v * .95 | 0},${v * .85 | 0})`; g.fillRect(x + 1, y + 1, a - 1.6, 7.6); x += a; }
  for (const x of [w * .25, w * .75]) { g.fillStyle = '#b9b2a4'; g.fillRect(x - 34, 72, 68, 96); g.fillStyle = '#5a3d28'; g.fillRect(x - 26, 82, 52, 80); g.fillStyle = '#1d2a33'; g.fillRect(x - 21, 87, 19, 70); g.fillRect(x + 2, 87, 19, 70); }
}));
export const pizarra = () => textura(lienzo(256, 256, (g, w, h) => {
  const r = azar(3); g.fillStyle = '#3b4148'; g.fillRect(0, 0, w, h);
  for (let y = 0, k = 0; y < h; y += 16, k++) for (let x = (k % 2) * -8; x < w; x += 16) { const v = 58 + r() * 34; g.fillStyle = `rgb(${v},${v + 6 | 0},${v + 14 | 0})`; g.fillRect(x + .7, y, 14.6, 14); }
}));
export const hojas = () => { // ramillete de roble melojo
  const c = lienzo(256, 256, (g, w) => {
    const r = azar(21); g.translate(w / 2, w / 2);
    for (let i = 0; i < 150; i++) {
      const a = r() * 6.283, d = Math.pow(r(), .62) * 104, v = r(), l = 17 + r() * 13;
      g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(r() * 6.283);
      g.fillStyle = `rgb(${92 + v * 70 | 0},${122 + v * 72 | 0},${48 + v * 34 | 0})`;
      g.beginPath(); for (let k = 0; k <= 20; k++) { const t = k / 20 * 6.283, q = l * (.34 + .1 * Math.cos(t * 7)); g.lineTo(Math.cos(t) * l * .62, Math.sin(t) * q); } g.fill(); g.restore();
    }
  });
  return textura(c, { repetir: false });
};
