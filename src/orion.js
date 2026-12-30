// El Orion de las fotos: malla generada con Tripo, corregida a las medidas del coche y aligerada (public/datos/orion-fotos.glb).
// Las piezas van por nombre de material: chapa, piloto, faro, forro, vidrio, negro, rotulos, goma y tapacubos. Color, suciedad y
// sombras van en su textura, pintada de plata; los demás colores la tiñen. El interior se hace aquí por código.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { montar } from './coche.js';

const LEJOS = 25, PLATA = new THREE.Color(0xa4abb0); // m a los que entra la carrocería sencilla, y color de la textura
export const M = (color, roughness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
export const caj = (w, h, d, x, y, z, r = 0, gx = 0) => { const g = r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d); g.rotateX(gx); g.translate(x, y, z); return g; };

function interior(caja) { // bañera, salpicadero, asientos y volante
  const m = { hueco: M(0x33383c, .95, { side: THREE.BackSide }), duro: M(0x24272a, .7), tela: M(0x5d6468, .95), negro: M(0x121416, .5) }, lotes = new Map();
  const pon = (g, k) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); if (!lotes.has(k)) lotes.set(k, []); lotes.get(k).push(q); };
  pon(caj(1.42, .56, 1.95, 0, .60, .35), 'hueco'); pon(caj(1.38, .2, .40, 0, .775, -.55, .05), 'duro'); pon(caj(1.34, .05, .52, 0, .91, 1.33), 'duro'); pon(caj(1.36, .5, .05, 0, .7, 1.1), 'duro');
  for (const x of [-.34, .34]) { pon(caj(.48, .14, .5, x, .47, .22, .05), 'tela'); pon(caj(.46, .62, .13, x, .77, .49, .055, .2), 'tela'); pon(caj(.27, .17, .09, x, 1.15, .565, .04, .15), 'tela'); pon(caj(.27, .13, .08, x, 1.05, 1.13, .035, .15), 'tela'); }
  pon(caj(1.25, .5, .13, 0, .75, 1.03, .05, .25), 'tela');
  const aro = new THREE.TorusGeometry(.18, .014, 8, 28); aro.rotateX(-.4); aro.translate(-.34, .93, -.27); pon(aro, 'negro'); const eje = new THREE.CylinderGeometry(.03, .05, .25, 10); eje.rotateX(1.2); eje.translate(-.34, .89, -.36); pon(eje, 'negro');
  pon(caj(.2, .055, .03, 0, 1.262, -.09, .012), 'negro'); // espejo
  for (const [k, l] of lotes) caja.add(new THREE.Mesh(mergeGeometries(l), m[k]));
}

// También sirve para el Civic (src/civic.js), que da su interior y sus medidas
export function crearDeFotos(escena, { dentro = interior, plata = PLATA, ...medidas } = {}) {
  const raiz = new THREE.Group(), caja = new THREE.Group(), mats = {}; raiz.add(caja); escena.traverse((o) => { if (o.isMesh) mats[o.material.name] = o.material; });
  // la chapa lleva barniz encima; las ópticas, cristal
  const barniz = (k, o) => { const { name, map, roughnessMap, metalnessMap, normalMap } = mats[k]; mats[k] = new THREE.MeshPhysicalMaterial({ name, map, roughnessMap, metalnessMap, normalMap, normalMapType: THREE.ObjectSpaceNormalMap, roughness: 1, metalness: 1, ...o }); };
  const luz = (k, color) => barniz(k, { clearcoat: 1, clearcoatRoughness: .03, emissive: color, emissiveMap: mats[k].emissiveMap, emissiveIntensity: .1 });
  barniz('chapa', { clearcoat: .7, clearcoatRoughness: .06 }); luz('piloto', 0xffffff); luz('faro', 0xfff0d0);
  for (const k of ['chapa', 'piloto', 'faro', 'rotulos', 'tapacubos']) mats[k].map.anisotropy = 8;
  Object.assign(mats.vidrio, { envMapIntensity: 1.6, depthWrite: false, forceSinglePass: true }); Object.assign(mats.rotulos, { polygonOffset: true, polygonOffsetFactor: -2 });

  const vestir = (g) => { g.traverse((o) => { if (!o.isMesh) return; const n = o.material.name; o.material = mats[n]; o.castShadow = !['vidrio', 'rotulos', 'forro'].includes(n); o.receiveShadow = n !== 'vidrio'; o.renderOrder = n === 'vidrio' ? 2 : 0; }); return g; };
  const piezas = vestir(escena.getObjectByName('caja')), rueda = vestir(escena.getObjectByName('rueda_dd')); rueda.position.set(0, 0, 0);
  // de lejos, los triángulos de la carrocería buena no llegan a un píxel y las molduras centellean: se cambia por una sencilla
  const lod = new THREE.LOD(); lod.addLevel(piezas.getObjectByName('carroceria'), 0); lod.addLevel(piezas.getObjectByName('lejos'), LEJOS, .1); caja.add(lod, ...piezas.children); dentro(caja);

  const coche = montar(raiz, caja, mats, { modelo: rueda, ...medidas });
  // el color del coche solo tiñe la pintura; en los huecos no entra la luz del cielo ni hay barniz que la refleje. La máscara la pinta tools/orion_fotos.py
  const tinte = { value: new THREE.Color(1, 1, 1) };
  for (const k of ['chapa', 'piloto', 'faro']) {
    const antes = mats[k].onBeforeCompile; mats[k].customProgramCacheKey = () => 'pintura de las fotos' + (k === 'chapa') + !!mats[k].normalMap;
    mats[k].onBeforeCompile = (s, r) => { antes(s, r); s.uniforms.tinte = tinte;
      s.fragmentShader = 'uniform vec3 tinte;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float mascara = texture2D(metalnessMap, vMetalnessMapUv).r, abierto = smoothstep(.08, .42, mascara), pintado = smoothstep(.55, .92, mascara); diffuseColor.rgb *= mix(vec3(1.), tinte, pintado);`)
        .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>${mats[k].normalMap ? '\nclearcoatNormal = normal;' : ''}`) // el barniz, con las mismas normales que la chapa
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\nmaterial.clearcoat *= ${k === 'chapa' ? 'pintado' : 'abierto'};`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(.25, 1., abierto); reflectedLight.indirectSpecular *= mix(.06, 1., abierto);'); };
  }
  for (const k of ['negro', 'forro']) { // marcos de las lunas y forro: con todo el reflejo del cielo se ven beige
    const antes = mats[k].onBeforeCompile; mats[k].customProgramCacheKey = () => 'mate de las fotos';
    mats[k].onBeforeCompile = (s, r) => { antes(s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular *= .2;'); };
  }
  coche.pintar = (c) => { const q = tinte.value.set(c); q.setRGB(q.r / plata.r, q.g / plata.g, q.b / plata.b); };
  return coche;
}
