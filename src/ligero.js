// Versiones ligeras para el móvil: el coche visto desde lejos, el bulto que da su sombra y las hojas que dan la de los árboles.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Junta los vértices que caen en la misma celda de `paso` metros y quita los triángulos que se quedan en nada
export function aligerar(geo, paso) {
  const p = geo.attributes.position, n = geo.attributes.normal, c = geo.attributes.color, ix = geo.index, N = ix ? ix.count : p.count;
  const celdas = new Map(), vert = new Map(), pos = [], nor = [], col = [], idx = [], t = [0, 0, 0], q = [0, 0, 0];
  for (let k = 0; k < N; k += 3) {
    for (let j = 0; j < 3; j++) {
      const i = ix ? ix.getX(k + j) : k + j, x = p.getX(i), y = p.getY(i), z = p.getZ(i), ck = Math.round(x / paso) + ',' + Math.round(y / paso) + ',' + Math.round(z / paso);
      let e = celdas.get(ck); if (!e) celdas.set(ck, e = { x, y, z }); q[j] = e; // manda el primer punto de la celda: sigue estando sobre la chapa
      const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), vk = ck + '/' + Math.round(nx * 1.5) + Math.round(ny * 1.5) + Math.round(nz * 1.5) + (c ? '/' + c.getX(i).toFixed(2) + c.getZ(i).toFixed(2) : '');
      let v = vert.get(vk); if (v === undefined) { vert.set(vk, v = pos.length / 3); pos.push(e.x, e.y, e.z); nor.push(0, 0, 0); if (c) col.push(c.getX(i), c.getY(i), c.getZ(i)); }
      nor[v * 3] += nx; nor[v * 3 + 1] += ny; nor[v * 3 + 2] += nz; t[j] = v;
    }
    if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) idx.push(...t);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.normalizeNormals(); return g;
}

// Solo posición, normal y, si se pide, un color para toda la pieza; en el sistema de `base`
function pieza(o, base, color) {
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.applyMatrix4(new THREE.Matrix4().copy(base.matrixWorld).invert().multiply(o.matrixWorld));
  if (color) { const n = g.attributes.position.count, l = new Float32Array(n * 3); for (let i = 0; i < n; i++) color.toArray(l, i * 3); g.setAttribute('color', new THREE.BufferAttribute(l, 3)); }
  return g;
}

// Deja un solo bulto sencillo para la sombra del coche y prepara la versión de lejos, donde un centímetro no llega a un píxel.
// Devuelve poner(lejos), que cambia de una a otra.
export function aligerarCoche({ raiz, caja, mats, ruedas }) {
  raiz.updateMatrixWorld(true); const todo = []; raiz.traverse(o => { if (o.isMesh) todo.push(o); });
  for (const { material: m } of todo) if (m.transparent && m.side === THREE.DoubleSide) { m.forceSinglePass = true; m.depthWrite = false; } // si no, Three dibuja cada cristal dos veces y rehace su material en cada una
  const bulto = new THREE.Mesh(aligerar(mergeGeometries(todo.filter(o => o.castShadow && ![mats.pliegue, mats.brillo, mats.junta, mats.reflector, mats.bombilla].includes(o.material)).map(o => pieza(o, raiz))), .05), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
  for (const o of todo) o.castShadow = false; bulto.castShadow = true; raiz.add(bulto);

  const fuera = new Set([mats.pliegue, mats.brillo, mats.junta, mats.flanco, mats.buje, mats.pinza]), liso = new Map([[mats.banda, 0x151515], [mats.marcha, 0x918f87], [mats.ambar, 0xd66c18], [mats.reflector, 0xb4b8bb]]); // las líneas de milímetros se pierden; lo que lleva dibujo, con su color medio
  const unido = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .15, side: THREE.DoubleSide }), chapa = mats.pintura.clone(); Object.assign(chapa, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 40 }); // la chapa cede ante las molduras que lleva encima
  const cerca = [], lejos = [], quita = new Set(), nuevo = (padre, g, m) => { const o = new THREE.Mesh(g, m); o.visible = false; padre.add(o); lejos.push(o); };
  const aparte = new Set([mats.pintura, mats.hondo, mats.pliegue, mats.brillo, mats.interior, mats.cromo, mats.reflector, mats.faro, mats.bombilla, mats.naranja, mats.piloto]), mate = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, envMapIntensity: .7, side: THREE.DoubleSide });
  const junta = (padre, l) => { l = l.filter(o => !(aparte.has(o.material) || o.material === mats.llanta || o.material.map || o.material.transparent)); const o = new THREE.Mesh(mergeGeometries(l.map(o => pieza(o, padre, color(o.material)))), mate); for (const x of l) { quita.add(x); } padre.add(o); cerca.push(o); }; // de cerca, sin perder detalle: las piezas mates de cada bloque en una
  const color = (m) => new THREE.Color(liso.get(m) ?? m.color), une = (m) => liso.has(m) || !(m === mats.interior || m.map || m.transparent || m === mats.piloto);
  const deCaja = todo.filter(o => o.parent === caja), pinta = deCaja.filter(o => o.material === mats.pintura || o.material === mats.hondo), resto = deCaja.filter(o => !pinta.includes(o) && !fuera.has(o.material) && une(o.material));
  nuevo(caja, aligerar(mergeGeometries(pinta.map(o => pieza(o, caja))), .02), chapa); nuevo(caja, aligerar(mergeGeometries(resto.map(o => pieza(o, caja, color(o.material)))), .02), unido);
  for (const o of deCaja) if (pinta.includes(o) || resto.includes(o) || fuera.has(o.material)) cerca.push(o);
  junta(caja, deCaja);
  const hechas = new Map(); // delanteras y traseras comparten la suya
  for (const w of ruedas) {
    const l = todo.filter(o => { let p = o; while (p && p !== w.p) p = p.parent; return p; }), base = w.r.children[0]; cerca.push(...l);
    if (!hechas.has(w.del)) hechas.set(w.del, aligerar(mergeGeometries(l.filter(o => !fuera.has(o.material) && une(o.material)).map(o => pieza(o, base, color(o.material)))), .012));
    nuevo(base, hechas.get(w.del), unido); junta(base, l);
    const ll = l.filter(o => o.material === mats.llanta), u = new THREE.Mesh(mergeGeometries(ll.map(o => pieza(o, base))), mats.llanta); for (const o of ll) quita.add(o); base.add(u); cerca.push(u);
  }
  for (const o of quita) { o.removeFromParent(); o.geometry.dispose(); }
  let ya = false;
  return (si) => { if (si) { chapa.color.copy(mats.pintura.color); chapa.metalness = mats.pintura.metalness; } if (si === ya) return; ya = si; for (const o of cerca) o.visible = !si; for (const o of lejos) o.visible = si; };
}

// Baraja las láminas de una copa para poder dibujar solo una parte sin que se note por dónde falta
export function barajar(geo, r) {
  const a = geo.index.array, n = a.length / 6; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); for (let k = 0; k < 6; k++) [a[i * 6 + k], a[j * 6 + k]] = [a[j * 6 + k], a[i * 6 + k]]; }
}
// En la sombra, donde las hojas se funden en una mancha, basta con esa parte
export function sombraLigera(malla, parte) {
  const n = Math.ceil(malla.geometry.index.count / 6 * parte) * 6;
  malla.onBeforeShadow = (r, o, c, sc, g) => g.setDrawRange(0, n); malla.onAfterShadow = (r, o, c, sc, g) => g.setDrawRange(0, Infinity);
}
