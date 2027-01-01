// Nubes que cruzan el valle con el viento. Son las mismas en el cielo (cielo.js) y en el suelo: si una tapa el sol, aquí debajo no da, y la luz que queda es más azul.
// Se añaden al código de luces de Three, así las reciben por igual terreno, árboles, casas y coche.
import * as THREE from 'three';

const FINO = typeof matchMedia === 'undefined' || !matchMedia('(pointer: coarse)').matches; // en el móvil, el borde va sin el detalle menudo
const TAM = 340, ALTURA = 600, VIENTO = [6.5, 2.6], TAPA = .86; // metros por nube, metros a los que van, m/s y parte del sol que quitan
export const NUBES = { value: { x: 0, y: 0, z: 0, w: 0 } }; // desplazamiento, fuerza. Objeto suelto: Three lo comparte entre materiales en vez de copiarlo
export const GLSL_NUBES = /* glsl */`
uniform vec4 nubes;
float nubeH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nubeR(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(nubeH(i), nubeH(i + vec2(1., 0.)), f.x), mix(nubeH(i + vec2(0., 1.)), nubeH(i + vec2(1., 1.)), f.x), f.y); }
float nubeEn(vec2 p){ return nubeR(p) * .68 + nubeR(p * 2.7 + 5.3) * .22 + ${FINO ? 'nubeR(p * 7.1) * .10' : '.05'} + (nubeR(p * .21 + 3.7) - .5) * .16; } // lo último: ratos de sol y ratos de nublado
float solEntreNubes(vec2 p){ return nubes.z <= 0. ? 1. : 1. - nubes.z * smoothstep(.53, .62, nubeEn((p - nubes.xy) / ${TAM.toFixed(1)})); }
vec2 nubeHacia(vec3 d, vec3 sol){ return (cameraPosition.xz + (d.xz / (d.y + .12) - sol.xz / (sol.y + .12)) * ${ALTURA.toFixed(1)} - nubes.xy) / ${TAM.toFixed(1)}; } // la que se ve mirando a d; hacia el sol, la que da sombra a la cámara`;

const C = THREE.ShaderChunk, LUZ = 'getDirectionalLightInfo( directionalLight, directLight );';
if (C.lights_pars_begin.includes('solEntreNubes')); // ya puesto: al recargar en desarrollo el módulo puede ejecutarse dos veces
else if (!C.lights_fragment_begin.includes(LUZ)) console.warn('Three ha cambiado: no hay sombras de nubes');
else {
  C.lights_pars_begin += GLSL_NUBES + '\nfloat nubeSol = 1.;';
  C.lights_fragment_begin = C.lights_fragment_begin.replace(LUZ, LUZ + '\n\t\tnubeSol = solEntreNubes((cameraPosition - vViewPosition * mat3(viewMatrix)).xz); directLight.color *= nubeSol;')
    + '\n#if defined( RE_IndirectDiffuse )\n\tirradiance *= mix(vec3(.68, .79, .93), vec3(1.), nubeSol);\n#endif\n';
  for (const k of ['physical', 'standard', 'lambert']) THREE.ShaderLib[k].uniforms.nubes = NUBES;
}
export function moverNubes(dt, tapa = TAPA) { const n = NUBES.value; n.x += VIENTO[0] * dt; n.y += VIENTO[1] * dt; n.z = tapa; }
export function sinNubes() { NUBES.value.z = 0; } // en el garaje
