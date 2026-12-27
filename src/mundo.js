// Datos del mundo: relieve, carreteras y consultas de altura. Sin dependencia de Three.js.
// x = este, z = sur, y = altitud real en metros.
export const ANCHO = 3.4;           // media calzada
const LLANO = 8, INFLUENCIA = 30;   // el terreno se allana hasta LLANO y vuelve al relieve en INFLUENCIA
const CELDA = 40;

const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Mundo {
  constructor(json, relieve, mascaras) {
    Object.assign(this, json);
    this.h = new Float32Array(relieve.length);
    for (let i = 0; i < relieve.length; i++) this.h[i] = relieve[i] * json.escala + json.hmin;
    this.nm = this.n - 1;
    this.bosque = mascaras.subarray(0, this.nm * this.nm);
    this.roca = mascaras.subarray(this.nm * this.nm);
    this.vias = Object.values(json.carreteras).map((c, k) => this.#via(c, k));
    this.celdas = new Map();
    this.vias.forEach((v, k) => {
      for (let i = 0; i < v.n; i++) {
        const cx = Math.floor(v.x[i] / CELDA), cz = Math.floor(v.z[i] / CELDA);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          const key = (cx + a) * 4096 + cz + b;
          let l = this.celdas.get(key); if (!l) this.celdas.set(key, l = []);
          l.push(k * 100000 + i);
        }
      }
    });
    this.edificios = []; this.celdaCasas = new Map();
    for (let i = 0; i < json.casas.length; i += 6) {
      const [x, z, a, b, ang, alto] = json.casas.slice(i, i + 6), e = { x, z, a, b, ang, alto }; this.edificios.push(e);
      for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const k = (Math.floor(x / CELDA) + p) * 4096 + Math.floor(z / CELDA) + q; let l = this.celdaCasas.get(k); if (!l) this.celdaCasas.set(k, l = []); l.push(e); }
    }
    this.rutas = json.rutas.map(r => ({ ...r, via: this.vias.find(v => v.ref === r.ref) }));
  }

  #via(c, id) {
    const n = c.puntos.length / 3, v = { id, ref: c.ref, paso: c.paso, n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), tx: new Float32Array(n), tz: new Float32Array(n), curva: new Float32Array(n) };
    for (let i = 0; i < n; i++) { v.x[i] = c.puntos[i * 3]; v.y[i] = c.puntos[i * 3 + 1]; v.z[i] = c.puntos[i * 3 + 2]; }
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = v.x[b] - v.x[a], dz = v.z[b] - v.z[a], l = Math.hypot(dx, dz);
      v.tx[i] = dx / l; v.tz[i] = dz / l;
    }
    for (let i = 2; i < n - 2; i++) { // curvatura con signo: + gira a la derecha
      const c1 = v.tx[i - 2] * v.tz[i + 2] - v.tz[i - 2] * v.tx[i + 2];
      v.curva[i] = Math.asin(Math.max(-1, Math.min(1, c1))) / (4 * v.paso);
    }
    v.largo = (n - 1) * c.paso;
    return v;
  }

  // Punto de una vía en el kilómetro s (m) desplazado lat metros a la derecha
  punto(v, s, lat = 0, o = {}) {
    const f = Math.min(v.n - 1.001, Math.max(0, s / v.paso)), i = Math.floor(f), t = f - i, m = (A) => A[i] + (A[i + 1] - A[i]) * t;
    const tx = m(v.tx), tz = m(v.tz), l = Math.hypot(tx, tz);
    o.tx = tx / l; o.tz = tz / l;
    o.x = m(v.x) - o.tz * lat; o.z = m(v.z) + o.tx * lat; o.y = m(v.y); o.curva = m(v.curva);
    return o;
  }

  // Relieve real (Catmull-Rom sobre la malla de 10 m)
  relieve(x, z) {
    const n = this.n, h = this.h;
    const fx = Math.min(n - 3.001, Math.max(1, (x + this.medio) / this.paso)), fz = Math.min(n - 3.001, Math.max(1, (z + this.medio) / this.paso));
    const i = Math.floor(fx), j = Math.floor(fz), t = fx - i, u = fz - j;
    const a0 = -.5 * t * (1 - t) * (1 - t), a3 = -.5 * t * t * (1 - t), a1 = 1 + t * t * (1.5 * t - 2.5), a2 = 1 - a0 - a1 - a3;
    const b0 = -.5 * u * (1 - u) * (1 - u), b3 = -.5 * u * u * (1 - u), b1 = 1 + u * u * (1.5 * u - 2.5), b2 = 1 - b0 - b1 - b3;
    const f = (r) => { const k = r * n + i; return a0 * h[k - 1] + a1 * h[k] + a2 * h[k + 1] + a3 * h[k + 2]; };
    return b0 * f(j - 1) + b1 * f(j) + b2 * f(j + 1) + b3 * f(j + 2);
  }

  // Vías próximas a un punto: una entrada por cada paso distinto (en las horquillas hay varios)
  cerca(x, z, radio = INFLUENCIA) {
    const l = this.celdas.get(Math.floor(x / CELDA) * 4096 + Math.floor(z / CELDA));
    if (!l) return NADA;
    const r = []; let ult = -9, g = null;
    const lim = (radio + 5) ** 2;
    for (const c of l) {
      const v = this.vias[(c / 100000) | 0], i = c % 100000;
      const dx = x - v.x[i], dz = z - v.z[i], d2 = dx * dx + dz * dz;
      if (d2 > lim) continue;
      if (!g || c - ult > 6) r.push(g = { v, i, d2 }); else if (d2 < g.d2) { g.i = i; g.d2 = d2; }
      ult = c;
    }
    for (const p of r) {
      const v = p.v; let mejor = Infinity;
      for (let i = Math.max(0, p.i - 1); i < Math.min(v.n - 1, p.i + 1); i++) {
        const ax = v.x[i], az = v.z[i], ex = v.x[i + 1] - ax, ez = v.z[i + 1] - az;
        const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
        const qx = x - ax - ex * t, qz = z - az - ez * t, d = Math.hypot(qx, qz);
        if (d < mejor) { mejor = d; p.d = d; p.s = (i + t) * v.paso; p.y = v.y[i] + (v.y[i + 1] - v.y[i]) * t; p.lat = (ex * qz - ez * qx) > 0 ? d : -d; }
      }
    }
    return r;
  }

  // Altura del suelo pisable. `malla` > 0 hunde el terreno bajo la calzada para que no asome.
  altura(x, z, malla = 0) {
    const base = this.relieve(x, z), l = this.cerca(x, z);
    let a = 0, sw = 0, sh = 0, dmin = 1e9;
    for (const p of l) {
      if (p.d > INFLUENCIA) continue;
      const ai = 1 - suave(LLANO, INFLUENCIA, p.d), e = Math.max(0, p.d - 5), w = (ai + 1e-4) / (e * e + .05);
      if (ai > a) a = ai; sw += w; sh += w * p.y; if (p.d < dmin) dmin = p.d;
    }
    if (!sw) return base;
    const via = sh / sw;
    let y = base + (via - base) * a;
    if (malla) y -= (.18 + (malla > 3 ? malla * .1 : 0)) * (1 - suave(5 + malla * .25, 6 + malla * .8, dmin));
    return y - .1 * suave(ANCHO + .2, ANCHO + 1.2, dmin) * a;
  }

  casasCerca(x, z) { return this.celdaCasas.get(Math.floor(x / CELDA) * 4096 + Math.floor(z / CELDA)) || NADA; }

  mascara(m, x, z) {
    const i = Math.min(this.nm - 1, Math.max(0, Math.floor((x + this.medio) / this.paso))), j = Math.min(this.nm - 1, Math.max(0, Math.floor((z + this.medio) / this.paso)));
    return m[j * this.nm + i] / 255;
  }
}
const NADA = [];

export async function cargarMundo(aviso = () => {}) {
  const pedir = async (f, tipo) => { const r = await fetch('./datos/' + f); if (!r.ok) throw new Error(`No se pudo cargar ${f} (${r.status})`); const d = await r[tipo](); aviso(); return d; };
  const [j, r, m, l] = await Promise.all([pedir('mundo.json', 'json'), pedir('relieve.bin', 'arrayBuffer'), pedir('mascaras.bin', 'arrayBuffer'), pedir('horizonte.bin', 'arrayBuffer')]);
  const w = new Mundo(j, new Uint16Array(r), new Uint8Array(m));
  w.hLejos = new Uint16Array(l);
  return w;
}

// Azar repetible: el mismo árbol siempre en el mismo sitio
export function azar(semilla) {
  let a = semilla | 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
