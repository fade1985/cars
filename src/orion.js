// El Ford Orion Ghia Si: malla y texturas de Tripo a partir de fotos, llevadas a las medidas del coche y aligeradas por tools/orion.py (public/datos/orion.glb).
// Las piezas van por nombre de material: chapa, piloto, forro, vidrio, goma y tapacubos; el Civic trae además faro, negro, rotulos y cristal, el de delante de los faros y los pilotos.
// La textura es de plata; los demás colores la tiñen. El interior se hace aquí por código.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { montar } from './coche.js';
import { movil, soloSombra } from './ligero.js';

const LEJOS = 25, PLATA = new THREE.Color(0xa4abb0); // m a los que entra la carrocería sencilla, y color de la textura
export const M = (color, roughness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
export const caj = (w, h, d, x, y, z, r = 0, gx = 0) => { const g = r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d); g.rotateX(gx); g.translate(x, y, z); return g; };

// También sirve para el Civic (src/civic.js), que da su interior y sus medidas
export function crearDeFotos(escena, { dentro = () => {}, plata = PLATA, relieve = THREE.ObjectSpaceNormalMap, ...medidas } = {}) { // `relieve`: respecto a qué van las normales de su textura
  const raiz = new THREE.Group(), caja = new THREE.Group(), mats = {}; raiz.add(caja); escena.traverse((o) => { if (o.isMesh) mats[o.material.name] = o.material; });
  if (movil && mats.chapa.map?.image.width > 2048) { // en el móvil, la textura de 4096 ocupa demasiado
    const { map } = mats.chapa, c = document.createElement('canvas'); c.width = c.height = 2048; c.getContext('2d').drawImage(map.image, 0, 0, 2048, 2048); map.image.close?.(); map.source = new THREE.Source(c); map.needsUpdate = true;
  }
  // la chapa lleva barniz encima; las ópticas, cristal
  const barniz = (k, o) => { const { name, map, roughnessMap, metalnessMap, normalMap } = mats[k]; mats[k] = new THREE.MeshPhysicalMaterial({ name, map, roughnessMap, metalnessMap, normalMap, normalMapType: relieve, roughness: 1, metalness: 1, ...o }); };
  const luz = (k, color) => barniz(k, { clearcoat: mats.cristal ? 0 : 1, clearcoatRoughness: .03, emissive: color, emissiveMap: mats[k].emissiveMap, emissiveIntensity: .1 });
  barniz('chapa', { clearcoat: .7, clearcoatRoughness: .06 }); luz('piloto', 0xffffff); if (mats.faro) luz('faro', 0xfff0d0);
  for (const k of ['chapa', 'piloto', 'faro', 'rotulos', 'goma', 'tapacubos']) if (mats[k]?.map) mats[k].map.anisotropy = 8;
  if (mats.vidrio) Object.assign(mats.vidrio, { envMapIntensity: 1.6, depthWrite: false, forceSinglePass: true }); if (mats.rotulos) Object.assign(mats.rotulos, { polygonOffset: true, polygonOffsetFactor: -2 });

  if (mats.cristal) Object.assign(mats.cristal, { envMapIntensity: 1.3, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); // transparente, pero con el reflejo entero

  const vestir = (g) => { g.traverse((o) => { if (!o.isMesh) return; const n = o.material.name; o.material = mats[n]; o.castShadow = !['vidrio', 'cristal', 'rotulos', 'forro'].includes(n); o.receiveShadow = n !== 'vidrio' && n !== 'cristal'; o.renderOrder = n === 'vidrio' || n === 'cristal' ? 2 : 0; }); return g; };
  const piezas = vestir(escena.getObjectByName('caja')), rueda = vestir(escena.getObjectByName('rueda_dd')); rueda.position.set(0, 0, 0);
  // de lejos, los triángulos de la carrocería buena no llegan a un píxel y las molduras centellean: se cambia por una sencilla
  if (movil) { caja.add(soloSombra(piezas.getObjectByName('lejos'))); for (const n of ['carroceria', 'lejos']) piezas.getObjectByName(n).traverse(o => { o.castShadow = false; }); } // y en el móvil esa da también la sombra de cerca
  const lod = new THREE.LOD(); lod.addLevel(piezas.getObjectByName('carroceria'), 0); lod.addLevel(piezas.getObjectByName('lejos'), LEJOS, .1); caja.add(lod, ...piezas.children); dentro(caja);

  const coche = montar(raiz, caja, mats, { modelo: rueda, ...medidas });
  // el color del coche solo tiñe la pintura; en los huecos no entra la luz del cielo ni hay barniz que la refleje. La máscara la pintan tools/orion.py y tools/civic.py
  const tinte = { value: new THREE.Color(1, 1, 1) };
  for (const k of ['chapa', 'piloto', 'faro']) { if (!mats[k]) continue;
    const antes = mats[k].onBeforeCompile; mats[k].customProgramCacheKey = () => 'pintura de las fotos' + (k === 'chapa') + !!mats[k].normalMap;
    mats[k].onBeforeCompile = (s, r) => { antes(s, r); s.uniforms.tinte = tinte;
      s.fragmentShader = 'uniform vec3 tinte;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float mascara = texture2D(metalnessMap, vMetalnessMapUv).r, abierto = smoothstep(.08, .42, mascara), pintado = smoothstep(.55, .92, mascara); diffuseColor.rgb *= mix(vec3(1.), tinte, pintado);`)
        .replace('#include <normal_fragment_maps>', relieve === THREE.ObjectSpaceNormalMap && mats[k].normalMap ? 'normal = normalize(normal + normalMatrix * (vec3(vNormalMapUv.x > 1. ? -1. : 1., 1., 1.) * (texture2D(normalMap, vNormalMapUv).xyz * 255. - 128.) / 127.));\n#undef USE_NORMALMAP_OBJECTSPACE\n#include <normal_fragment_maps>' : '#include <normal_fragment_maps>') // la textura trae lo que hay que sumar a la normal de la malla; con u > 1, la mitad izquierda, que usa la de la derecha del revés
        .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>${mats[k].normalMap && mats[k].clearcoat ? '\nclearcoatNormal = normal;' : ''}`) // el barniz, con las mismas normales que la chapa
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>${mats[k].clearcoat ? `\nmaterial.clearcoat *= ${k === 'chapa' ? 'pintado' : 'abierto'};` : ''}`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(.25, 1., abierto); reflectedLight.indirectSpecular *= mix(.06, 1., abierto);'); };
  }
  for (const k of ['negro', 'forro']) { if (!mats[k]) continue; // marcos de las lunas y forro: con todo el reflejo del cielo se ven beige
    const antes = mats[k].onBeforeCompile; mats[k].customProgramCacheKey = () => 'mate de las fotos';
    mats[k].onBeforeCompile = (s, r) => { antes(s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular *= .2;'); };
  }
  coche.pintar = (c) => { const q = tinte.value.set(c); q.setRGB(q.r / plata.r, q.g / plata.g, q.b / plata.b); };
  return coche;
}

function interior(caja) { // bañera, salpicadero, asientos y volante
  const m = { hueco: M(0x33383c, .95, { side: THREE.BackSide }), duro: M(0x24272a, .7), tela: M(0x454b4f, .95), negro: M(0x121416, .5) }, lotes = new Map();
  const pon = (g, k) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); if (!lotes.has(k)) lotes.set(k, []); lotes.get(k).push(q); };
  pon(caj(1.42, .56, 1.95, 0, .60, .35), 'hueco'); pon(caj(1.36, .2, .40, 0, .775, -.55, .05), 'duro'); pon(caj(1.26, .05, .50, 0, .93, 1.30), 'duro'); pon(caj(1.36, .5, .05, 0, .7, 1.1), 'duro');
  for (const x of [-.34, .34]) { pon(caj(.48, .14, .5, x, .47, .22, .05), 'tela'); pon(caj(.46, .62, .13, x, .77, .49, .055, .2), 'tela'); pon(caj(.27, .17, .09, x, 1.13, .565, .04, .15), 'tela'); pon(caj(.27, .13, .08, x, 1.05, 1.13, .035, .15), 'tela'); }
  pon(caj(1.25, .5, .13, 0, .75, 1.03, .05, .25), 'tela');
  const aro = new THREE.TorusGeometry(.18, .014, 8, 28); aro.rotateX(-.4); aro.translate(-.34, .93, -.27); pon(aro, 'negro'); const eje = new THREE.CylinderGeometry(.03, .05, .25, 10); eje.rotateX(1.2); eje.translate(-.34, .89, -.36); pon(eje, 'negro');
  pon(caj(.2, .055, .03, 0, 1.225, -.13, .012), 'negro'); // espejo
  for (const [k, l] of lotes) caja.add(new THREE.Mesh(mergeGeometries(l), m[k]));
}

export function crearOrion(escena) {
  const coche = crearDeFotos(escena, { dentro: interior, relieve: THREE.TangentSpaceNormalMap, via: [.698, .717] });
  coche.ojo = [0, 1.13, -1.02]; return coche; // la cámara de dentro, sobre el capó: más atrás salen los limpiaparabrisas
}

// El de antes (public/datos/orion-antiguo.glb): mismas medidas e interior, sin mapa de relieve
export const crearOrionAntiguo = (escena) => crearDeFotos(escena, { dentro: interior });
