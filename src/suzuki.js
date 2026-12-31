// El Suzuki Samurai largo con techo duro: malla de Tripo preparada por tools/suzuki.py (public/datos/suzuki.glb).
// Se monta como el Orion; aquí van sus medidas y su interior. Solo se tiñe la chapa: el techo blanco, las franjas y las llantas se quedan como son.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearDeFotos, M, caj } from './orion.js';
import { SAMURAI } from './fisica.js';

function interior(caja) { // cabina alta: bañera, salpicadero recto, dos asientos, banqueta y volante a la izquierda
  const m = { hueco: M(0x2b2f31, .95, { side: THREE.BackSide }), duro: M(0x1f2224, .75), tela: M(0x3d4347, .95), negro: M(0x101214, .5) }, lotes = new Map();
  const pon = (g, k) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); if (!lotes.has(k)) lotes.set(k, []); lotes.get(k).push(q); };
  pon(caj(1.25, .60, 2.60, 0, .80, .43), 'hueco'); pon(caj(1.22, .24, .36, 0, 1.02, -.735, .03), 'duro'); pon(caj(.20, .22, .60, 0, .62, -.30, .04), 'duro');
  for (const x of [-.31, .31]) { pon(caj(.47, .15, .50, x, .76, .02, .05), 'tela'); pon(caj(.45, .58, .13, x, 1.05, .29, .05, .18), 'tela'); pon(caj(.25, .16, .09, x, 1.40, .37, .035, .12), 'tela'); }
  pon(caj(1.08, .15, .46, 0, .78, .98, .05), 'tela'); pon(caj(1.08, .48, .12, 0, 1.02, 1.22, .05, .15), 'tela');
  const aro = new THREE.TorusGeometry(.19, .013, 8, 28); aro.rotateX(-.5); aro.translate(-.31, 1.13, -.42); pon(aro, 'negro'); const eje = new THREE.CylinderGeometry(.03, .045, .24, 10); eje.rotateX(1.07); eje.translate(-.31, 1.08, -.52); pon(eje, 'negro');
  const palanca = new THREE.CylinderGeometry(.010, .012, .30, 8); palanca.rotateX(.25); palanca.translate(0, .84, -.32); pon(palanca, 'negro'); pon(caj(.045, .045, .045, 0, .99, -.28, .02), 'negro');
  pon(caj(.20, .055, .03, 0, 1.55, -.58, .012), 'negro'); // espejo
  for (const [k, l] of lotes) caja.add(new THREE.Mesh(mergeGeometries(l), m[k]));
}

export function crearSuzuki(escena) {
  const coche = crearDeFotos(escena, { dentro: interior, relieve: THREE.TangentSpaceNormalMap, via: [.645, .645], radio: .337, ejes: [-1.415, .96], ficha: SAMURAI });
  coche.ojo = [0, 1.36, -1.05]; return coche; // la cámara de dentro, sobre el capó: más atrás salen los limpiaparabrisas
}
