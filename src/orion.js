// El Ford Orion Ghia Si: malla y texturas de Tripo a partir de fotos, llevadas a las medidas del coche y aligeradas por tools/orion.py (public/datos/orion.glb).
// Las piezas van por nombre de material: chapa, piloto, goma y tapacubos; el Civic trae además faro, forro, vidrio, negro y rotulos.
// Las lunas son opacas, con el interior pintado. La textura es de plata; los demás colores la tiñen.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { montar } from './coche.js';

const LEJOS = 25, PLATA = new THREE.Color(0xa4abb0); // m a los que entra la carrocería sencilla, y color de la textura
export const M = (color, roughness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
export const caj = (w, h, d, x, y, z, r = 0, gx = 0) => { const g = r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d); g.rotateX(gx); g.translate(x, y, z); return g; };

// También sirve para el Civic (src/civic.js), que da su interior y sus medidas
export function crearDeFotos(escena, { dentro = () => {}, plata = PLATA, relieve = THREE.ObjectSpaceNormalMap, ...medidas } = {}) { // `relieve`: respecto a qué van las normales de su textura
  const raiz = new THREE.Group(), caja = new THREE.Group(), mats = {}; raiz.add(caja); escena.traverse((o) => { if (o.isMesh) mats[o.material.name] = o.material; });
  // la chapa lleva barniz encima; las ópticas, cristal
  const barniz = (k, o) => { const { name, map, roughnessMap, metalnessMap, normalMap } = mats[k]; mats[k] = new THREE.MeshPhysicalMaterial({ name, map, roughnessMap, metalnessMap, normalMap, normalMapType: relieve, roughness: 1, metalness: 1, ...o }); };
  const luz = (k, color) => barniz(k, { clearcoat: 1, clearcoatRoughness: .03, emissive: color, emissiveMap: mats[k].emissiveMap, emissiveIntensity: .1 });
  barniz('chapa', { clearcoat: .7, clearcoatRoughness: .06 }); luz('piloto', 0xffffff); if (mats.faro) luz('faro', 0xfff0d0);
  for (const k of ['chapa', 'piloto', 'faro', 'rotulos', 'goma', 'tapacubos']) if (mats[k]?.map) mats[k].map.anisotropy = 8;
  if (mats.vidrio) Object.assign(mats.vidrio, { envMapIntensity: 1.6, depthWrite: false, forceSinglePass: true }); if (mats.rotulos) Object.assign(mats.rotulos, { polygonOffset: true, polygonOffsetFactor: -2 });

  const vestir = (g) => { g.traverse((o) => { if (!o.isMesh) return; const n = o.material.name; o.material = mats[n]; o.castShadow = !['vidrio', 'rotulos', 'forro'].includes(n); o.receiveShadow = n !== 'vidrio'; o.renderOrder = n === 'vidrio' ? 2 : 0; }); return g; };
  const piezas = vestir(escena.getObjectByName('caja')), rueda = vestir(escena.getObjectByName('rueda_dd')); rueda.position.set(0, 0, 0);
  // de lejos, los triángulos de la carrocería buena no llegan a un píxel y las molduras centellean: se cambia por una sencilla
  const lod = new THREE.LOD(); lod.addLevel(piezas.getObjectByName('carroceria'), 0); lod.addLevel(piezas.getObjectByName('lejos'), LEJOS, .1); caja.add(lod, ...piezas.children); dentro(caja);

  const coche = montar(raiz, caja, mats, { modelo: rueda, ...medidas });
  // el color del coche solo tiñe la pintura; en los huecos no entra la luz del cielo ni hay barniz que la refleje. La máscara la pintan tools/orion.py y tools/civic.py
  const tinte = { value: new THREE.Color(1, 1, 1) };
  for (const k of ['chapa', 'piloto', 'faro']) { if (!mats[k]) continue;
    const antes = mats[k].onBeforeCompile; mats[k].customProgramCacheKey = () => 'pintura de las fotos' + (k === 'chapa') + !!mats[k].normalMap;
    mats[k].onBeforeCompile = (s, r) => { antes(s, r); s.uniforms.tinte = tinte;
      s.fragmentShader = 'uniform vec3 tinte;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float mascara = texture2D(metalnessMap, vMetalnessMapUv).r, abierto = smoothstep(.08, .42, mascara), pintado = smoothstep(.55, .92, mascara); diffuseColor.rgb *= mix(vec3(1.), tinte, pintado);`)
        .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>${mats[k].normalMap ? '\nclearcoatNormal = normal;' : ''}`) // el barniz, con las mismas normales que la chapa
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\nmaterial.clearcoat *= ${k === 'chapa' ? 'pintado' : 'abierto'};`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(.25, 1., abierto); reflectedLight.indirectSpecular *= mix(.06, 1., abierto);'); };
  }
  for (const k of ['negro', 'forro']) { if (!mats[k]) continue; // marcos de las lunas y forro: con todo el reflejo del cielo se ven beige
    const antes = mats[k].onBeforeCompile; mats[k].customProgramCacheKey = () => 'mate de las fotos';
    mats[k].onBeforeCompile = (s, r) => { antes(s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular *= .2;'); };
  }
  coche.pintar = (c) => { const q = tinte.value.set(c); q.setRGB(q.r / plata.r, q.g / plata.g, q.b / plata.b); };
  return coche;
}

export function crearOrion(escena) {
  if (matchMedia('(pointer: coarse)').matches) { // en el móvil, la textura de 4096 ocupa demasiado
    const { map } = escena.getObjectByName('carroceria').material, c = document.createElement('canvas'); c.width = c.height = 2048; c.getContext('2d').drawImage(map.image, 0, 0, 2048, 2048); map.image.close?.(); map.source = new THREE.Source(c); map.needsUpdate = true;
  }
  const coche = crearDeFotos(escena, { relieve: THREE.TangentSpaceNormalMap, via: [.698, .717] });
  coche.ojo = [0, 1.13, -1.02]; return coche; // la cámara de dentro, sobre el capó: las lunas no son transparentes
}
