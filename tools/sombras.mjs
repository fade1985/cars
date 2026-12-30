// Calcula cuánta luz tapa el propio coche en cada vértice y lo guarda en public/datos/ (orion.bin y orion-ghia.bin).
// Hay que repetirlo cada vez que cambie la forma en src/coche.js o el modelo de Blender:   node tools/sombras.mjs [orion|ghia]   (sin nada, los dos)
// Desde cada vértice salen rayos repartidos por la esfera; los que chocan con el coche o con el asfalto de debajo restan luz.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';

const RAYOS = 256, LARGO = 3;
const comp = (T, l) => { const a = new T(new SharedArrayBuffer(l.length * T.BYTES_PER_ELEMENT)); a.set(l); return a; };

// Árbol de cajas sobre los triángulos: `cajas` guarda mínimo y máximo de cada nodo; `nodos`, [hijo izquierdo o primer triángulo, cuántos (0 = rama)]
function arbol(tri) {
  const n = tri.length / 9, orden = Uint32Array.from({ length: n }, (_, i) => i), cen = new Float32Array(n * 3), cajas = [], nodos = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) cen[i * 3 + k] = (tri[i * 9 + k] + tri[i * 9 + 3 + k] + tri[i * 9 + 6 + k]) / 3;
  const nodo = (a, b) => { const m = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = a; i < b; i++) for (let j = 0; j < 9; j++) { const v = tri[orden[i] * 9 + j], k = j % 3; if (v < m[k]) m[k] = v; if (v > m[k + 3]) m[k + 3] = v; } cajas.push(...m); nodos.push(a, b - a); return nodos.length / 2 - 1; };
  const parte = (id, a, b) => {
    if (b - a <= 4) return; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) { const v = cen[orden[i] * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    let e = 0; for (const k of [1, 2]) if (hi[k] - lo[k] > hi[e] - lo[e]) e = k; const c = (lo[e] + hi[e]) / 2; let m = a;
    for (let i = a; i < b; i++) if (cen[orden[i] * 3 + e] < c) { const t = orden[i]; orden[i] = orden[m]; orden[m++] = t; }
    if (m === a || m === b) { orden.subarray(a, b).sort((p, q) => cen[p * 3 + e] - cen[q * 3 + e]); m = (a + b) >> 1; }
    const i = nodo(a, m), d = nodo(m, b); nodos[id * 2] = i; nodos[id * 2 + 1] = 0; parte(i, a, m); parte(d, m, b);
  };
  parte(nodo(0, n), 0, n); const o = new Float32Array(tri.length); orden.forEach((t, i) => o.set(tri.subarray(t * 9, t * 9 + 9), i * 9));
  return { tri: comp(Float32Array, o), cajas: comp(Float32Array, cajas), nodos: comp(Uint32Array, nodos) };
}

const pila = new Uint32Array(128);
function choque({ tri, cajas, nodos }, ox, oy, oz, dx, dy, dz, tope) { // distancia al primer choque, o `tope`
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let s = 1, t = tope; pila[0] = 0;
  while (s) {
    const n = pila[--s], c = n * 6, a = (cajas[c] - ox) * ix, b = (cajas[c + 3] - ox) * ix, d = (cajas[c + 1] - oy) * iy, e = (cajas[c + 4] - oy) * iy, f = (cajas[c + 2] - oz) * iz, g = (cajas[c + 5] - oz) * iz;
    const en = Math.max(a < b ? a : b, d < e ? d : e, f < g ? f : g), sal = Math.min(a < b ? b : a, d < e ? e : d, f < g ? g : f); if (sal < 0 || en > sal || en > t) continue;
    const p = nodos[n * 2], k = nodos[n * 2 + 1]; if (!k) { pila[s++] = p; pila[s++] = p + 1; continue; }
    for (let i = p; i < p + k; i++) {
      const q = i * 9, x = tri[q], y = tri[q + 1], z = tri[q + 2], ax = tri[q + 3] - x, ay = tri[q + 4] - y, az = tri[q + 5] - z, bx = tri[q + 6] - x, by = tri[q + 7] - y, bz = tri[q + 8] - z;
      const px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det > -1e-14 && det < 1e-14) continue;
      const h = 1 / det, sx = ox - x, sy = oy - y, sz = oz - z, u = (sx * px + sy * py + sz * pz) * h; if (u < 0 || u > 1) continue;
      const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (dx * qx + dy * qy + dz * qz) * h; if (v < 0 || u + v > 1) continue;
      const w = (bx * qx + by * qy + bz * qz) * h; if (w > 1e-5 && w < t) t = w;
    }
  }
  return t;
}

const DIR = Array.from({ length: RAYOS }, (_, i) => { const y = 1 - (i + .5) * 2 / RAYOS, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); return [r * Math.cos(a) + 1e-9, y + 1e-9, r * Math.sin(a) + 1e-9]; });
function tapado(esc, x, y, z, nx, ny, nz, suelo) { // de 0, a cielo abierto, a 1
  if (Math.abs(x) < .0015) x = .0015; // en el eje del coche los rayos se colarían entre las dos mitades
  for (let k = 0; k < 4; k++) { const d = choque(esc, x + nx * 3e-4, y + ny * 3e-4, z + nz * 3e-4, nx, ny, nz, .016); if (d >= .016) break; x += nx * (d + 6e-4); y += ny * (d + 6e-4); z += nz * (d + 6e-4); } // bajo una moldura o un rótulo: se mide desde encima, para que no manche la chapa de alrededor
  x += nx * .0012; y += ny * .0012; z += nz * .0012; let luz = 0, peso = 0;
  for (const [dx, dy, dz] of DIR) {
    const c = dx * nx + dy * ny + dz * nz; if (c <= .02) continue; peso += c;
    const g = suelo && dy < 0 ? -y / dy : LARGO, d = choque(esc, x, y, z, dx, dy, dz, Math.min(LARGO, g));
    if (d < Math.min(LARGO, g)) { luz += c * .5 * (1 - Math.exp(-d / .55)); continue; } // la chapa de enfrente devuelve algo de luz, más cuanto más lejos
    if (g < LARGO) { const fx = Math.max(0, Math.abs(x + dx * g) - .80), fz = Math.max(0, Math.abs(z + dz * g - suelo[0]) - suelo[1]), f = Math.min(1, Math.hypot(fx, fz) / .55); luz += c * (.22 + .78 * f * (2 - f)); } else luz += c; // asfalto: oscuro bajo el coche, claro al alejarse
  }
  return 1 - luz / peso;
}

if (!isMainThread) {
  const { esc, puntos, sale, turno, suelo, dentro } = workerData, n = puntos.length / 7;
  for (let i; (i = Atomics.add(turno, 0, 256)) < n;) for (let j = i; j < Math.min(n, i + 256); j++) {
    const [x, y, z, a, b, c, dos] = puntos.subarray(j * 7, j * 7 + 7); let s = tapado(esc, x, y, z, a, b, c, suelo);
    if (dos && s > .35) s = Math.min(s, tapado(esc, x, y, z, -a, -b, -c, suelo)); // una lámina que se dibuja por las dos caras puede tener la normal hacia dentro: se ve la que da al aire
    if (dentro !== null) s = 1 - (1 - s) * (1 - .95 * Math.min(1, Math.max(0, (dentro - x) / .06))); // el lado de la rueda que mira bajo el coche apenas ve luz, gire como gire
    sale[j] = Math.round(255 * Math.min(1, Math.max(0, s)));
  }
  parentPort.postMessage(0);
} else {
  // Node no tiene lienzos: para la forma bastan unos de mentira
  const nada = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : nada, apply: () => nada, set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => nada, width: 0, height: 0 }) }; globalThis.Path2D = class {};
  const [{ crearCoche }, { MODELOS, leerGhia }, THREE] = await Promise.all([import('../src/coche.js'), import('../src/modelos.js'), import('three')]);
  const datos = (n) => new URL('../public/datos/' + n, import.meta.url), pedidos = MODELOS.filter(m => m.sombras && (!process.argv[2] || m.id === process.argv[2])); if (!pedidos.length) throw new Error('No hay ningún modelo llamado ' + process.argv[2]);
  for (const m of pedidos) {
  const coche = m.archivo ? await leerGhia(Uint8Array.from(readFileSync(datos(m.archivo))).buffer) : crearCoche(), { raiz, caja, formas, ruedas } = coche; caja.position.y = -.02; raiz.updateMatrixWorld(true);
  const V = new THREE.Vector3(), N = new THREE.Vector3(), nm = new THREE.Matrix3(), pegadas = m.archivo ? [coche.mats.moldura, coche.mats.llanta] : [], opaca = (o) => !o.material.transparent && o.material.isMeshStandardMaterial && !(o.parent === caja && pegadas.includes(o.material)); // en el Ghia las molduras van pegadas a una chapa de triángulos largos: la mancharían a dientes
  const triangulos = (l) => { const s = []; for (const o of l) { const p = o.geometry.attributes.position, ix = o.geometry.index; for (let i = 0; i < (ix ? ix.count : p.count); i++) { V.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); s.push(V.x, V.y, V.z); } } return Float32Array.from(s); };
  const mallas = []; raiz.traverse(o => { if (o.isMesh) mallas.push(o); });
  const deRueda = (o) => ruedas.find(w => { let p = o; while (p && p !== w.r) p = p.parent; return p; }), b = new THREE.Box3().setFromObject(caja), suelo = [(b.min.z + b.max.z) / 2, (b.max.z - b.min.z) / 2 - .08];
  // la caja recibe la sombra de todo; una rueda gira, así que solo cuenta la que se da a sí misma
  const grupos = [[mallas.filter(o => !deRueda(o)), mallas, suelo, null], ...[true, false].map(del => { const w = ruedas.find(w => w.del === del && w.l > 0), l = mallas.filter(o => deRueda(o) === w); return [l, l, null, w.p.position.x + .03]; })];
  const valor = new Map();
  for (const [reciben, tapan, piso, dentro] of grupos) {
    const unicos = new Map(), puntos = [], cual = new Map();
    for (const o of reciben) if (formas.includes(o.geometry) && !valor.has(o.geometry)) {
      const p = o.geometry.attributes.position, n = o.geometry.attributes.normal, q = new Uint32Array(p.count), lado = o.material.side === THREE.BackSide ? -1 : 1; nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); N.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().multiplyScalar(lado); const k = [V.x, V.y, V.z].map(v => Math.round(v * 1e5)).join() + '/' + [N.x, N.y, N.z].map(v => Math.round(v * 40)).join(); let j = unicos.get(k); if (j === undefined) { unicos.set(k, j = unicos.size); puntos.push(V.x, V.y, V.z, N.x, N.y, N.z, o.material.side === THREE.DoubleSide ? 1 : 0); } q[i] = j; }
      cual.set(o.geometry, q);
    }
    if (!unicos.size) continue; // las ruedas de detrás que son iguales que las de delante
    const esc = arbol(triangulos(tapan.filter(opaca))), sale = new Uint8Array(new SharedArrayBuffer(unicos.size)), turno = new Int32Array(new SharedArrayBuffer(4));
    await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, () => new Promise((ok, mal) => { const w = new Worker(new URL(import.meta.url), { workerData: { esc, puntos: comp(Float32Array, puntos), sale, turno, suelo: piso, dentro } }); w.on('message', ok); w.on('error', mal); })));
    for (const [g, q] of cual) valor.set(g, Uint8Array.from(q, j => sale[j]));
    console.log(`${unicos.size} puntos, ${esc.tri.length / 9} triángulos, sombra media ${(sale.reduce((a, v) => a + v, 0) / sale.length / 2.55).toFixed(0)} %`);
  }
  // archivo: cuántas piezas, cuántos vértices tiene cada una y, detrás, un byte por vértice
  const cuentas = formas.map(g => g.attributes.position.count), cab = new Uint32Array([formas.length, ...cuentas]), f = Buffer.concat([Buffer.from(cab.buffer), ...formas.map(g => valor.get(g) || new Uint8Array(g.attributes.position.count))]);
  writeFileSync(datos(m.sombras), f); console.log(`${m.sombras}: ${(f.length / 1024).toFixed(0)} kB`);
  }
}
