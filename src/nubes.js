// Sombras de nubes: manchas grandes que cruzan el valle con el viento y tapan solo la luz directa del sol.
// Se añaden al código de luces de Three, así las reciben por igual terreno, árboles, casas y coche.
import * as THREE from 'three';

const FINO = typeof matchMedia === 'undefined' || !matchMedia('(pointer: coarse)').matches; // en el móvil, el borde va sin el detalle menudo
const TAM = 340, VIENTO = [6.5, 2.6], TAPA = .75; // metros por mancha, m/s y parte del sol que quita
export const NUBES = { value: { x: 0, y: 0, z: 0, w: 0 } }; // desplazamiento, fuerza. Objeto suelto: Three lo comparte entre materiales en vez de copiarlo
export const GLSL_NUBES = /* glsl */`
uniform vec4 nubes;
float nubeH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nubeR(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(nubeH(i), nubeH(i + vec2(1., 0.)), f.x), mix(nubeH(i + vec2(0., 1.)), nubeH(i + vec2(1., 1.)), f.x), f.y); }
float solEntreNubes(vec2 p){ if (nubes.z <= 0.) return 1.; p = (p - nubes.xy) / ${TAM.toFixed(1)}; return 1. - nubes.z * smoothstep(.54, .66, nubeR(p) * .68 + nubeR(p * 2.7 + 5.3) * .22 + ${FINO ? 'nubeR(p * 7.1) * .10' : '.05'}); }`;

const C = THREE.ShaderChunk, LUZ = 'getDirectionalLightInfo( directionalLight, directLight );';
if (C.lights_pars_begin.includes('solEntreNubes')); // ya puesto: al recargar en desarrollo el módulo puede ejecutarse dos veces
else if (!C.lights_fragment_begin.includes(LUZ)) console.warn('Three ha cambiado: no hay sombras de nubes');
else {
  C.lights_pars_begin += GLSL_NUBES;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(LUZ, LUZ + '\n\t\tdirectLight.color *= solEntreNubes((cameraPosition - vViewPosition * mat3(viewMatrix)).xz);');
  for (const k of ['physical', 'standard', 'lambert']) THREE.ShaderLib[k].uniforms.nubes = NUBES;
}
export function moverNubes(dt, tapa = TAPA) { const n = NUBES.value; n.x += VIENTO[0] * dt; n.y += VIENTO[1] * dt; n.z = tapa; }
export function sinNubes() { NUBES.value.z = 0; } // en el garaje
