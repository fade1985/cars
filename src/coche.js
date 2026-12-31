// Lo común a todos los coches: ruedas, sombra de contacto y manejo. El morro mira a -z; origen en el suelo, en el centro de gravedad.
import * as THREE from 'three';
import { COCHE, ORION } from './fisica.js';
import { lienzo, textura } from './texturas.js';

const EJE_D = -1.2225, EJE_T = 1.3025, R = .292, VIA = .722; // ejes, rueda y media vía
const { abs, PI } = Math, mezcla = (a, b, t) => a + (b - a) * t;

// Ruedas, sombra de contacto y manejo del coche, con la carrocería ya puesta en `caja`
export function montar(raiz, caja, mats, { modelo, via = [VIA, VIA], radio = R, ejes = [EJE_D, EJE_T], ficha = ORION } = {}) { // `modelo`: la rueda; `via` y `ejes`, delante y detrás. Las medidas de partida son las del Orion
  const atras = -ficha.a - ejes[0]; caja.position.z = atras; // la física gira en torno al centro de gravedad, que va adelantado
  const ruedas = [[-1, ejes[0]], [1, ejes[0]], [-1, ejes[1]], [1, ejes[1]]].map(([l, z]) => { const p = new THREE.Group(), r = modelo.clone(), g = new THREE.Group(); if (l < 0) r.rotation.y = PI; g.add(r); p.add(g); p.position.set(l * via[z < 0 ? 0 : 1], radio, z + atras); raiz.add(p); return { p, r: g, l, del: z < 0 }; });
  // sombra de contacto: oscurece el asfalto bajo el coche
  const mancha = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.4), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, map: textura(lienzo(128, 256, (g) => { g.filter = 'blur(13px)'; g.fillStyle = 'rgba(8,9,12,.85)'; g.fillRect(27, 34, 74, 188); }), { repetir: false }) }));
  mancha.rotation.x = -PI / 2; mancha.position.set(0, .035, .09 + atras); raiz.add(mancha);
  return { raiz, caja, mats, ficha,
    actualizar(f, alfa = 1) {
      raiz.position.set(f.x, f.y + .03, f.z); raiz.rotation.set(0, 0, 0); raiz.rotation.order = 'YXZ';
      raiz.rotation.y = f.rumbo; raiz.rotation.x = this.px = mezcla(this.px ?? f.pend, f.pend, alfa); raiz.rotation.z = this.pz = mezcla(this.pz ?? -f.peralte, -f.peralte, alfa);
      caja.rotation.x = f.cabeceo; caja.rotation.z = f.balanceo; caja.position.y = -.02 - abs(f.balanceo) * .1;
      for (const w of ruedas) { w.p.rotation.y = w.del ? f.volante : 0; w.r.rotation.x = -f.rodado * COCHE.rueda / radio; }
      mats.piloto.emissiveIntensity = f.freno > .05 ? 8 : .10;
    } };
}
