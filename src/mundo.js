// Datos del mundo: relieve, carreteras y consultas de altura. Sin dependencia de Three.js.
// x = este, z = sur, y = altitud real en metros.
import { ZONAS } from './zonas.js';
import { leerMedidos } from './medidos.js';
export const ANCHO = 3.4;           // media calzada donde no está medida; también la de las anotaciones de las calles, ver anotado()
const LLANO = 8, INFLUENCIA = 30;   // el terreno se allana hasta LLANO y vuelve al relieve en INFLUENCIA; con relieve fino, mucho antes
const CELDA = 40;

const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Mundo {
  constructor(json, relieve, mascaras, franja, cuneta) {
    Object.assign(this, json);
    this.nm = this.n - 1; this.fino = null; this.medida = Object.values(json.carreteras).some(c => c.desvio); // carretera medida con láser y ortofoto, ver docs/medir-una-ruta.md
    if (relieve) this.poner(relieve, mascaras, franja);
    this.vias = Object.values(json.carreteras).map((c, k) => this.#via(c, k)); if (cuneta) this.#cunetas(cuneta);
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
    this.calles = []; // calles modeladas a mano, ver asentar.js
    this.atajos = []; // calles medidas por las que también se puede correr, ver atajar()
    this.edificios = []; this.celdaCasas = new Map();
    for (let i = 0; i < json.casas.length; i += 6) {
      const [x, z, a, b, ang, alto] = json.casas.slice(i, i + 6), e = { x, z, a, b, ang, alto }; this.anadir(e);
    }
    this.rios = (json.rios || []).map(({ media, puntos }) => ({ media, puntos, n: puntos.length / 3 })); this.celdaRios = new Map();
    for (const { puntos: p, n } of this.rios) for (let i = 0; i < n; i++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const k = (Math.floor(p[i * 3] / CELDA) + a) * 4096 + Math.floor(p[i * 3 + 2] / CELDA) + b; let l = this.celdaRios.get(k); if (!l) this.celdaRios.set(k, l = []); l.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    }
    this.rutas = json.rutas.map(r => ({ ...r, via: this.vias.find(v => v.ref === r.ref) }));
  }

  // El trazado basta para el menú; el relieve se pone antes de conducir
  // Edificio u objeto macizo: caja de a x b metros girada `ang`
  anadir(e) {
    this.edificios.push(e);
    for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const k = (Math.floor(e.x / CELDA) + p) * 4096 + Math.floor(e.z / CELDA) + q; let l = this.celdaCasas.get(k); if (!l) this.celdaCasas.set(k, l = []); l.push(e); }
  }
  quitar(e) { for (const l of [this.edificios, ...this.celdaCasas.values()]) { const i = l.indexOf(e); if (i >= 0) l.splice(i, 1); } }
  // cuneta.bin: por cada lado (izquierdo, derecho), punto de la vía medida y separación de SEPARA, centímetros sobre el borde del asfalto
  #cunetas(d) { const v = this.vias.find(v => v.caida), k = v.n * SEPARA.length; v.cuneta = [d.subarray(0, k), d.subarray(k, 2 * k)]; }
  poner(relieve, mascaras, franja, cuneta) {
    if (cuneta) this.#cunetas(cuneta);
    if (franja) { this.fino = new Map(); for (let k = 1; k < franja.length; k += FINO.dato) this.fino.set(franja[k] * 4096 + franja[k + 1], franja.subarray(k + 2, k + FINO.dato)); }
    this.h = new Float32Array(relieve.length);
    for (let i = 0; i < relieve.length; i++) this.h[i] = relieve[i] * this.escala + this.hmin;
    this.bosque = mascaras.subarray(0, this.nm * this.nm);
    this.roca = mascaras.subarray(this.nm * this.nm);
  }

  #via(c, id) {
    const n = c.puntos.length / 3, v = { id, ref: c.ref, ramal: c.ramal || 0, puentes: c.puentes || NADA, paso: c.paso, n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), tx: new Float32Array(n), tz: new Float32Array(n), curva: new Float32Array(n), medio: new Float32Array(n).fill(ANCHO), llano: new Float32Array(n).fill(this.medida ? 5 : LLANO), influye: new Float32Array(n).fill(this.medida ? 16 : INFLUENCIA) };
    for (let i = 0; i < n; i++) { v.x[i] = c.puntos[i * 3]; v.y[i] = c.puntos[i * 3 + 1]; v.z[i] = c.puntos[i * 3 + 2]; }
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = v.x[b] - v.x[a], dz = v.z[b] - v.z[a], l = Math.hypot(dx, dz);
      v.tx[i] = dx / l; v.tz[i] = dz / l;
    }
    const K = v.cada = Math.max(1, Math.round(4 / v.paso)), e = 2 * K; // puntos por cada 4 m
    for (let i = e; i < n - e; i++) { // curvatura con signo: + gira a la derecha
      const c1 = v.tx[i - e] * v.tz[i + e] - v.tz[i - e] * v.tx[i + e];
      v.curva[i] = Math.asin(Math.max(-1, Math.min(1, c1))) / (2 * e * v.paso);
    }
    v.largo = (n - 1) * c.paso;
    if (c.desvio) {
      Object.assign(v, { medido: true, rayas: c.rayas, medio: Float32Array.from(c.medio), campo: new Float32Array(n), caida: c.caida.map(l => Float32Array.from(l, p => p / 1000)) }); // caida: metros que baja o sube la calzada por cada metro a la derecha, en la mitad izquierda y en la derecha
      for (let i = 0; i < n; i++) { let k = 1; for (const [a, b] of v.puentes) k = Math.min(k, suave(25, 60, Math.max(a - i * v.paso, i * v.paso - b, 0))); // junto a un puente el relieve es el del cauce tallado: allí, el terraplén ancho
        v.campo[i] = k; v.llano[i] = (v.medio[i] + 4.6) * k + LLANO * (1 - k); v.influye[i] = (v.medio[i] + SEPARA.at(-1)) * k + INFLUENCIA * (1 - k); }
      const x = v.x.map((q, i) => q + v.tz[i] * c.desvio[i] + v.tx[i] * c.avance[i]), z = v.z.map((q, i) => q - v.tx[i] * c.desvio[i] + v.tz[i] * c.avance[i]), t = [0, 1].map(e => x.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = x[b] - x[a], dz = z[b] - z[a]; return (e ? dz : dx) / Math.hypot(dx, dz); }));
      v.viejo = { x, z, tx: t[0], tz: t[1] }; // eje sobre el que se anotaron las calles
    }
    return v;
  }

  // Punto de una vía en el kilómetro s (m) desplazado lat metros a la derecha
  punto(v, s, lat = 0, o = {}) {
    const f = Math.min(v.n - 1.001, Math.max(0, s / v.paso)), i = Math.floor(f), t = f - i, m = (A) => A[i] + (A[i + 1] - A[i]) * t;
    const tx = m(v.tx), tz = m(v.tz), l = Math.hypot(tx, tz);
    o.tx = tx / l; o.tz = tz / l;
    o.x = m(v.x) - o.tz * lat; o.z = m(v.z) + o.tx * lat; o.y = m(v.y); o.curva = m(v.curva);
    if (v.caida && lat) { const a = m(v.medio); o.y += m(v.caida[lat < 0 ? 0 : 1]) * Math.max(-a, Math.min(a, lat)); } // peralte y bombeo; más allá del asfalto, la altura del borde
    return o;
  }

  // Una calle medida que sale de la vía `v` y vuelve a ella. Vale de vía para quien la sigue (punto, semi, guiar…); `de` y `a` son los metros de `v` en los que se deja y se retoma
  atajar(v, { paso, filas }) {
    const a = this.#via({ paso, puntos: filas.flatMap(([x, z, y]) => [x, y, z]), ref: 'atajo' }), k = Float32Array.from(filas, f => f[4] / 100), X = [...a.x], Z = [...a.z], s = (i) => this.cerca(a.x[i], a.z[i]).filter(p => p.v === v).sort((p, q) => p.d - q.d)[0].s;
    Object.assign(a, { medio: Float32Array.from(filas, f => f[3]), caida: [k, k], madre: v, de: s(0), a: s(a.n - 1), caja: [Math.min(...X) - 9, Math.max(...X) + 9, Math.min(...Z) - 9, Math.max(...Z) + 9] }); this.atajos.push(a); return a;
  }
  // El atajo que pasa a menos de `margen` metros del punto: metro del atajo, lat y lo que falta hasta su firme (negativo, dentro)
  enAtajo(x, z, margen = 0) {
    for (const v of this.atajos) {
      const [x0, x1, z0, z1] = v.caja; if (x < x0 || x > x1 || z < z0 || z > z1) continue; let d2 = 1e9, s = 0, lat = 0;
      for (let i = 0; i < v.n - 1; i++) { const ax = v.x[i], az = v.z[i], ex = v.x[i + 1] - ax, ez = v.z[i + 1] - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), qx = x - ax - ex * t, qz = z - az - ez * t, e = qx * qx + qz * qz; if (e < d2) { d2 = e; s = (i + t) * v.paso; lat = ex * qz - ez * qx > 0 ? 1 : -1; } }
      const d = Math.sqrt(d2), fuera = d - this.semi(v, s); if (fuera <= margen) return { v, s, lat: d * lat, fuera };
    }
    return null;
  }

  // Media calzada en el metro s
  semi(v, s) { const f = Math.min(v.n - 1.001, Math.max(0, s / v.paso)), i = Math.floor(f); return v.medio[i] + (v.medio[i + 1] - v.medio[i]) * (f - i); }
  // Las calles están anotadas en metros sobre el eje de antes de medir la carretera, con 3,4 m a cada lado. Lo que cae en la calzada o a ras de ella sigue
  // al borde de verdad; lo demás se queda donde está en el mundo, sin llegar a pisar el asfalto. Donde no se ha medido es lo mismo que punto().
  anotado(v, s, lat = 0, o = {}) {
    if (!v.medido) return this.punto(v, s, lat, o);
    const a = Math.abs(lat), m = this.semi(v, s); if (a <= ANCHO) return this.punto(v, s, lat * m / ANCHO, o);
    const yb = this.punto(v, s, Math.sign(lat) * m, o).y; this.punto(v, s, 0, o); o.y = yb; const f = Math.min(v.n - 1.001, Math.max(0, s / v.paso)), i = Math.floor(f), t = f - i, w = v.viejo, M = (A) => A[i] + (A[i + 1] - A[i]) * t, vx = M(w.tx), vz = M(w.tz), g = lat > 0 ? 1 : -1;
    const dx = M(w.x) - vz * lat - o.x, dz = M(w.z) + vx * lat - o.z, k = suave(ANCHO, 5.4, a), l = Math.max(m + Math.min(1.1, (a - ANCHO) * .7), (m + a - ANCHO) * (1 - k) + g * (dz * o.tx - dx * o.tz) * k), e = (dx * o.tx + dz * o.tz) * k;
    o.x += o.tx * e - o.tz * l * g; o.z += o.tz * e + o.tx * l * g; o.lat = l * g; const tx = o.tx * (1 - k) + vx * k, tz = o.tz * (1 - k) + vz * k, h = Math.hypot(tx, tz); o.tx = tx / h; o.tz = tz / h; return o;
  }
  // Metros a la derecha del eje de verdad que le tocan a un `lat` anotado
  lateral(v, s, lat) { return !v.medido ? lat : Math.abs(lat) <= ANCHO ? lat * this.semi(v, s) / ANCHO : this.anotado(v, s, lat, AUX).lat; }

  // Relieve real: Catmull-Rom sobre la malla de 10 m y, junto a la carretera medida, lo que le falta hasta el modelo de 2 m
  relieve(x, z) {
    const n = this.n, h = this.h; let y = 0;
    if (this.fino) { const i = Math.floor(x / FINO.lado), j = Math.floor(z / FINO.lado), d = this.fino.get(i * 4096 + j);
      if (d) { const p = (x - i * FINO.lado) / FINO.paso, q = (z - j * FINO.lado) / FINO.paso, a = Math.min(FINO.n - 2, p | 0), b = Math.min(FINO.n - 2, q | 0), t = p - a, u = q - b, k = b * FINO.n + a; y = ((d[k] * (1 - t) + d[k + 1] * t) * (1 - u) + (d[k + FINO.n] * (1 - t) + d[k + FINO.n + 1] * t) * u) / 100; } }
    const fx = Math.min(n - 3.001, Math.max(1, (x + this.medio) / this.paso)), fz = Math.min(n - 3.001, Math.max(1, (z + this.medio) / this.paso));
    const i = Math.floor(fx), j = Math.floor(fz), t = fx - i, u = fz - j;
    const a0 = -.5 * t * (1 - t) * (1 - t), a3 = -.5 * t * t * (1 - t), a1 = 1 + t * t * (1.5 * t - 2.5), a2 = 1 - a0 - a1 - a3;
    const b0 = -.5 * u * (1 - u) * (1 - u), b3 = -.5 * u * u * (1 - u), b1 = 1 + u * u * (1.5 * u - 2.5), b2 = 1 - b0 - b1 - b3;
    const f = (r) => { const k = r * n + i; return a0 * h[k - 1] + a1 * h[k] + a2 * h[k + 1] + a3 * h[k + 2]; };
    return y + b0 * f(j - 1) + b1 * f(j) + b2 * f(j + 1) + b3 * f(j + 2);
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
      if (!g || c - ult > 6 * v.cada) r.push(g = { v, i, d2 }); else if (d2 < g.d2) { g.i = i; g.d2 = d2; }
      ult = c;
    }
    for (const p of r) {
      const v = p.v; let mejor = Infinity;
      for (let i = Math.max(0, p.i - 1); i < Math.min(v.n - 1, p.i + 1); i++) {
        const ax = v.x[i], az = v.z[i], ex = v.x[i + 1] - ax, ez = v.z[i + 1] - az;
        const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
        const qx = x - ax - ex * t, qz = z - az - ez * t, d = Math.hypot(qx, qz);
        if (d < mejor) { mejor = d; p.d = d; p.s = (i + t) * v.paso; p.y = v.y[i] + (v.y[i + 1] - v.y[i]) * t; p.lat = (ex * qz - ez * qx) > 0 ? d : -d; p.m = v.medio[i] + (v.medio[i + 1] - v.medio[i]) * t; }
      }
      if (v.caida) { const f = Math.min(v.n - 1.001, p.s / v.paso), i = f | 0, c = v.caida[p.lat < 0 ? 0 : 1]; p.y += (c[i] + (c[i + 1] - c[i]) * (f - i)) * Math.max(-p.m, Math.min(p.m, p.lat)); }
    }
    return r;
  }

  // Nivel del agua más próxima: el del lago o el del río que pasa por aquí
  nivelEn(x, z) {
    const l = this.celdaRios.get(Math.floor(x / CELDA) * 4096 + Math.floor(z / CELDA)); if (!l) return this.nivel;
    let y = this.nivel, m = 40 * 40; for (let i = 0; i < l.length; i += 3) { const d = (l[i] - x) ** 2 + (l[i + 2] - z) ** 2; if (d < m) { m = d; y = l[i + 1]; } }
    return y;
  }

  // Lo que sube o baja el terreno a `u` metros del asfalto, medido con láser. Junto a los puentes no cuenta, que allí manda el cauce tallado
  #orilla(p, u) {
    const v = p.v; if (!v.cuneta || u <= 0) return 0; const S = SEPARA, n = S.length, f = Math.min(v.n - 1.001, p.s / v.paso), i = f | 0, t = f - i, d = v.cuneta[p.lat < 0 ? 0 : 1];
    let k = 1; while (k < n - 1 && S[k] < u) k++; const w = Math.min(1, (u - S[k - 1]) / (S[k] - S[k - 1])), h = (i) => d[i * n + k - 1] + (d[i * n + k] - d[i * n + k - 1]) * w;
    return (h(i) * (1 - t) + h(i + 1) * t) / 100 * (v.campo[i] + (v.campo[i + 1] - v.campo[i]) * t);
  }

  // Junto a un atajo manda su firme medido, salvo en el asfalto de la carretera (`borde`, metros hasta ella). La malla va algo por debajo y sin taparlo con el ribazo de al lado
  #atajada(y, x, z, malla, borde) {
    if (!this.atajos.length) return y; const q = this.enAtajo(x, z, 3.5); if (!q) return y; const r = Math.min(3.5, malla * .7), p = this.punto(q.v, q.s, q.lat, AUX).y, k = suave(.1, 1.6, borde);
    if (malla) { const bajo = p - .1 * (1 - suave(.2, 1, q.fuera)); return y + ((q.fuera < .6 ? bajo : q.fuera < r ? Math.min(y, bajo) : y) - y) * k; }
    return y + (p - y) * (1 - suave(.5, 1.6, q.fuera)) * k;
  }

  // Altura del suelo pisable. En los puentes, el tablero va por el aire y debajo queda el relieve. `malla` > 0 hunde el terreno bajo la calzada para que no asome.
  altura(x, z, malla = 0) {
    const base = this.relieve(x, z), l = this.cerca(x, z);
    let a = 0, sw = 0, sh = 0, borde = 1e9, tope = 1e9, real = 0; // borde: metros hasta el asfalto
    for (const p of l) {
      const I = p.v.influye[p.i]; if (p.d > I) continue;
      const aire = enPuente(p.v, p.s); if (aire && p.d < 7) { if (!malla && p.d < tablero(p.v, p.i)) return p.y; tope = Math.min(tope, p.y - 1.1); }
      if (aire === 1) continue;
      const ai = (1 - suave(p.v.llano[p.i], I, p.d)) * (1 - aire), e = Math.max(0, p.d - p.m - 1.6), w = (ai + 1e-4) / (e * e + .05);
      if (ai > a) a = ai; const u = p.d - p.m; let y = p.y + this.#orilla(p, u);
      if (malla && p.v.cuneta) { const r = malla * .6; y += (Math.min(y, p.y + this.#orilla(p, u - r), p.y + this.#orilla(p, u + r), p.y + this.#orilla(p, u - r / 2), p.y + this.#orilla(p, u + r / 2)) - y) * (1 - suave(3.4, 5, u)); } // la malla del terreno es más basta que la cuneta: que no la tape
      sw += w; sh += w * y; if (u < borde) { borde = u; real = p.v.cuneta ? p.v.campo[p.i] : 0; }
    }
    if (!sw) return Math.min(this.#atajada(base, x, z, malla, 1e9), tope);
    const via = sh / sw;
    let y = base + (via - base) * a;
    if (malla) y -= (.18 + (malla > 3 ? malla * .1 : 0)) * (1 - suave(1.6 + malla * .25, 2.6 + malla * .8, borde));
    return Math.min(tope, this.#atajada(y - .1 * (1 - real) * suave(.2, 1.2, borde) * a, x, z, malla, borde));
  }

  casasCerca(x, z) { return this.celdaCasas.get(Math.floor(x / CELDA) * 4096 + Math.floor(z / CELDA)) || NADA; }

  mascara(m, x, z) {
    const i = Math.min(this.nm - 1, Math.max(0, Math.floor((x + this.medio) / this.paso))), j = Math.min(this.nm - 1, Math.max(0, Math.floor((z + this.medio) / this.paso)));
    return m[j * this.nm + i] / 255;
  }
}
const NADA = [], AUX = {}, FINO = { lado: 64, paso: 2, n: 33, dato: 2 + 33 * 33 }; // franja.bin, ver tools/medir/
export const SEPARA = [0, .25, .5, .75, 1, 1.5, 2, 2.5, 3, 4, 5, 6]; // metros desde el asfalto a los que se midió el terreno, ver cuneta.bin
export const tablero = (v, i) => v.medido ? v.medio[i] + 1.5 : 4.6; // medio ancho del tablero de los puentes
export const riel = (v, i) => v.medio[i] + (v.medido && v.puentes.some(([a, b]) => i * v.paso > a - 14 && i * v.paso < b + 14) ? 1.15 : .85); // del eje al quitamiedos; en el puente medido queda por fuera de la acera
// 0 en tierra, 1 sobre el vano; entre medias, los estribos
export function enPuente(v, s) { for (const [a, b] of v.puentes) if (s > a && s < b) return Math.min(1, (s - a) / 2.5, (b - s) / 2.5); return 0; }

const pedir = async (f, tipo, aviso) => { const r = await fetch('./datos/' + f); if (!r.ok) throw new Error(`No se pudo cargar ${f} (${r.status})`); const d = await r[tipo](); aviso(); return d; };
// Trazados y mapas de todas las zonas, para el menú
export function cargarZonas(aviso = () => {}) {
  return Promise.all(ZONAS.map(async (z) => {
    const [j, mapa] = await Promise.all([pedir(z.dir + 'mundo.json', 'json', aviso), pedir(z.dir + 'mapa.json', 'json', aviso)]), zona = { ...z, mundo: new Mundo(j), mapa };
    for (const r of zona.mundo.rutas) { r.zona = zona; r.pronto = !!z.pronto; } return zona;
  }));
}
export async function cargarRelieve({ mundo, dir, medidos, margen }, aviso = () => {}) {
  const [r, m, l, a, f, c, g] = await Promise.all(['relieve.bin', 'mascaras.bin', 'horizonte.bin', ...(medidos ? ['arboles.bin', 'franja.bin', 'cuneta.bin'] : []), ...(margen ? ['margen.bin'] : [])].map(f => pedir(dir + f, 'arrayBuffer', aviso)));
  mundo.poner(new Uint16Array(r), new Uint8Array(m), f && new Int16Array(f), c && new Int16Array(c)); mundo.hLejos = new Uint16Array(l); if (a) mundo.medidos = leerMedidos(new Uint16Array(a), g && new Int16Array(g)); mundo.margen = margen;
}

// Azar repetible: el mismo árbol siempre en el mismo sitio
export function azar(semilla) {
  let a = semilla | 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
