// El Honda Civic de 2008: malla de Tripo corregida, despiezada y repintada por tools/civic.py (public/datos/civic.glb).
// Lleva los mismos nombres de piezas y materiales que el Orion, así que se monta igual; aquí van sus medidas y su interior.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearDeFotos, M, caj } from './orion.js';
import { CIVIC } from './fisica.js';

const EJES = [-1.3155, 1.3195], RADIO = .31, ALTO = .02; // `ALTO`: lo que baja la caja al apoyarse en `actualizar`

function interior(caja) { // salpicadero hondo, asientos, volante a la izquierda y los pasos de rueda
  const m = { hueco: M(0x24282b, .95, { side: THREE.BackSide }), duro: M(0x1d2022, .75), tela: M(0x3a3f43, .95), negro: M(0x101214, .5), paso: M(0x08090a, 1, { side: THREE.DoubleSide, envMapIntensity: .15 }) }, lotes = new Map();
  const pon = (g, k) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); q.translate(0, ALTO, 0); if (!lotes.has(k)) lotes.set(k, []); lotes.get(k).push(q); };
  pon(caj(1.40, .56, 2.45, 0, .60, .52), 'hueco'); pon(caj(1.36, .16, .62, 0, .86, -.80, .05, .10), 'duro'); pon(caj(1.32, .22, .20, 0, .80, -.50, .05), 'duro'); pon(caj(.26, .34, .55, 0, .58, -.28, .04), 'duro');
  pon(caj(1.20, .05, .62, 0, .97, 1.42), 'duro'); // bandeja
  for (const x of [-.36, .36]) { pon(caj(.50, .15, .52, x, .48, .16, .05), 'tela'); pon(caj(.48, .64, .14, x, .80, .46, .06, .24), 'tela'); pon(caj(.27, .18, .10, x, 1.17, .565, .04, .15), 'tela'); pon(caj(.25, .13, .08, x, 1.08, 1.20, .035, .15), 'tela'); }
  pon(caj(1.26, .52, .14, 0, .78, 1.10, .05, .25), 'tela');
  const aro = new THREE.TorusGeometry(.18, .015, 8, 28); aro.rotateX(-.42); aro.translate(-.36, .95, -.30); pon(aro, 'negro'); const eje = new THREE.CylinderGeometry(.045, .05, .22, 10); eje.rotateX(1.15); eje.translate(-.36, .91, -.38); pon(eje, 'negro');
  pon(caj(.22, .06, .03, 0, 1.275, -.36, .012), 'negro'); // espejo
  for (const x of [-1, 1]) for (const [z, r] of [[EJES[0], .345], [EJES[1], .355]]) { // el arco por dentro, y el fondo que tapa el hueco de la rueda
    const g = new THREE.CylinderGeometry(r, r, .30, 28, 1, true, -.12, Math.PI + .24); g.rotateZ(Math.PI / 2); g.translate(x * .67, .31, z); pon(g, 'paso');
    const f = new THREE.CircleGeometry(r, 28); f.rotateY(x * Math.PI / 2); f.translate(x * .53, .31, z); const q = f.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, Math.max(q.getY(i), .165)); pon(f, 'paso'); // sin asomar por debajo del coche
  }
  for (const [k, l] of lotes) { const o = new THREE.Mesh(mergeGeometries(l), m[k]); caja.add(o); }
}

export function crearCivic(escena) {
  for (const o of escena.getObjectByName('caja').children) o.position.y = ALTO;
  const coche = crearDeFotos(escena, { dentro: interior, plata: new THREE.Color(0xa4abb0), via: [.752, .755], radio: RADIO, ejes: EJES, ficha: CIVIC });
  coche.ojo = [0, 1.14, -1.28]; return coche; // la cámara de dentro, sobre el capó: más atrás salen los limpiaparabrisas
}
