import * as THREE from 'three';
import { NUBES, GLSL_NUBES } from './nubes.js';
import { nieve } from './nieve.js';
export const SOL = new THREE.Vector3(-.62, .52, .58).normalize(); // tarde, desde el suroeste
export const BRUMA = new THREE.Color(0xb4c8d6);
export const ocaso = { value: 0 }; // 1 al atardecer; uniforme compartido, como `nieve`
// Luz de cada estación. `rayos`: cuánto se ven los del sol; `nubes`: cuánto lo tapan, si no es lo normal. Con nieve, sol más bajo, horizonte dorado y nubes rosas; ahí los valores del cielo pasan de 1 a propósito (HDR)
export const LUZ = {
  seca: { sol: SOL.clone(), bruma: 0xb4c8d6, densidad: .00013, directa: [0xffdca6, 3.9], arriba: 0xd9dcd2, abajo: 0x9a8455, relleno: 2.3, suelo: 0x39422a },
  ocaso: { sol: new THREE.Vector3(-.88, .32, .35).normalize(), bruma: 0xb9b0a6, densidad: .0008, directa: [0xffb476, 4.6], arriba: 0xa3b6d2, abajo: 0x6b5f48, relleno: 2.3, suelo: 0x3a3a2c, rayos: 1.9, nubes: .34 }, // de frente en casi todas las rutas, que van hacia el oeste
  nevada: { sol: new THREE.Vector3(-.70, .30, .60).normalize(), bruma: 0xb3aebf, densidad: .00026, directa: [0xffcf9e, 4.6], arriba: 0xb4bed4, abajo: 0x9b9ca6, relleno: 1.25, suelo: 0x8f98a8 },
};
export const GLSL_CIELO = /* glsl */`
uniform float nieve, ocaso;
vec3 cieloOcaso(vec3 d, vec3 sol){
  float y = max(d.y, 0.), s = max(dot(d, sol), 0.), hacia = .5 + .5*dot(d.xz, sol.xz) / max(1e-3, length(d.xz)*length(sol.xz));
  vec3 c = mix(mix(vec3(.56,.55,.60), vec3(1.16,.78,.46), hacia*hacia), vec3(.46,.56,.70), 1. - exp(-y*6.5));
  return mix(c, vec3(.13,.26,.48), 1. - exp(-y*2.2)) + vec3(1.,.62,.30) * (pow(s, 9.)*.34 + pow(s, 120.)*1.8);
}
vec3 cieloNevado(vec3 d, vec3 sol){
  float y = max(d.y, 0.), s = max(dot(d, sol), 0.), hacia = .5 + .5*dot(d.xz, sol.xz) / max(1e-3, length(d.xz)*length(sol.xz));
  vec3 c = mix(mix(vec3(.52,.51,.60), vec3(1.22,.86,.58), hacia*hacia), vec3(.40,.50,.68), 1. - exp(-y*5.5));
  return mix(c, vec3(.12,.25,.47), 1. - exp(-y*1.7)) + vec3(1.,.62,.32) * (pow(s, 8.)*.40 + pow(s, 140.)*2.2);
}
vec3 cielo(vec3 d, vec3 sol){
  if (nieve > .5) return cieloNevado(d, sol);
  if (ocaso > .5) return cieloOcaso(d, sol);
  float y = max(d.y, 0.);
  vec3 c = mix(vec3(.60,.74,.84), vec3(.13,.32,.62), 1. - exp(-y*3.4));
  float s = max(dot(d, sol), 0.);
  c += vec3(1.,.82,.55) * (pow(s, 6.)*.10 + pow(s, 90.)*.25);
  return c;
}`;
export function crearCielo(nubes = NUBES) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { nieve, ocaso, nubes, sol: { value: SOL }, disco: { value: 1 } },
    vertexShader: `varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix)*position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 d; uniform vec3 sol; uniform float disco; ${GLSL_CIELO} ${GLSL_NUBES}
      float f(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*nubeR(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){ vec3 r = normalize(d); vec3 c = cielo(r, sol); float libre = 1.;
        if(r.y>.02){ vec2 p = nubeHacia(r, sol), p2 = p + normalize(sol.xz)*.13; float w = f(p*1.7)*1.3, de = f(p*3.1 + w) - .48, q = nubeEn(p) + de*.20, q2 = nubeEn(p2) + (f(p2*3.1 + w) - .48)*.20; // q2: un poco hacia el sol, para saber qué lado le da
          float m = smoothstep(.50,.68,q)*smoothstep(.02,.22,r.y), lz = smoothstep(-.05,.13, q - q2 + .02), gr = smoothstep(.56,.80,q), fr = max(nieve, ocaso);
          vec3 som = mix(vec3(.47,.54,.63), vec3(.44,.43,.54), fr), luz = mix(vec3(.93,.92,.90), vec3(1.12,.84,.72), fr);
          c = mix(c, mix(som, luz, lz*(1. - .6*gr))*(.94 + .5*de) + luz*pow(max(dot(r, sol), 0.), 24.)*.8*(1. - gr), m*.92); libre = 1. - smoothstep(.15,.75,m); } // cerca del sol se encienden los bordes
        c += vec3(6.,5.,3.6)*smoothstep(.99955,.9998,dot(r,sol))*disco*libre;
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat); m.frustumCulled = false; m.renderOrder = 10; return m;
}
// Hacia dónde está el sol (xyz) y si hay nieve (w), para la bruma. Objeto suelto: Three lo comparte entre materiales en vez de copiarlo
const HACIA = { value: { x: SOL.x, y: SOL.y, z: SOL.z, w: 0 } };
export function ponerLuz(id) { const L = LUZ[id]; SOL.copy(L.sol); BRUMA.set(L.bruma); ocaso.value = +(id === 'ocaso'); Object.assign(HACIA.value, { x: SOL.x, y: SOL.y, z: SOL.z, w: id === 'nevada' ? 1 : 0 }); return L; }
// Bruma: el aire aclara y enfría lo lejano poco a poco, y hacia el sol se vuelve dorada. Cambia la niebla de Three para todos los materiales.
const C = THREE.ShaderChunk, NIEBLA = 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );';
if (C.fog_pars_vertex.includes('vNiebla')); // ya puesta: al recargar en desarrollo el módulo puede ejecutarse dos veces
else if (!C.fog_fragment.includes(NIEBLA) || !C.fog_vertex.includes('vFogDepth = - mvPosition.z;')) console.warn('Three ha cambiado: la bruma no se tiñe con el sol');
else {
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vNiebla;'); C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vNiebla = mvPosition.xyz;');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'uniform vec4 haciaElSol; varying float vFogDepth; varying vec3 vNiebla;');
  C.fog_fragment = C.fog_fragment.replace(NIEBLA, `float haciaSol = pow(max(dot(normalize(vNiebla * mat3(viewMatrix)), haciaElSol.xyz), 0.), 3.);
    fogFactor = 1. - (1. - fogFactor) * exp(-vFogDepth * (.00017 + .00045 * haciaSol) * (1. - .6 * haciaElSol.w));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, vec3(1.02, .84, .58), haciaSol * .75), fogFactor);`);
  for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms.fogColor) s.uniforms.haciaElSol = HACIA;
}
function laminaLago(mundo) {
  const p = mundo.lagoAgua, f = new THREE.Shape(); for (let i = 0; i < p.length; i += 2) f[i ? 'lineTo' : 'moveTo'](p[i], -p[i + 1]);
  const g = new THREE.ShapeGeometry(f); g.rotateX(-Math.PI / 2); g.translate(0, mundo.nivel, 0); return g;
}
// Cinta de agua algo más ancha que el cauce: la recorta el propio terreno
function laminaRios(mundo) {
  const v = [], idx = [];
  mundo.rios.forEach(({ media, puntos: p, n }, k) => { const b = v.length / 3;
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 2) * 3, c = Math.min(n - 1, i + 2) * 3, tx = p[c] - p[a], tz = p[c + 2] - p[a + 2], l = Math.hypot(tx, tz);
      for (const s of [-media, media]) v.push(p[i * 3] - tz / l * s, p[i * 3 + 1] - k * .03, p[i * 3 + 2] + tx / l * s); if (i) { const j = b + i * 2; idx.push(j - 2, j, j - 1, j - 1, j, j + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); return g;
}
export function crearAgua(mundo, ruido) {
  const g = mundo.rios.length ? laminaRios(mundo) : laminaLago(mundo);
  const mat = new THREE.ShaderMaterial({
    transparent: !mundo.rios.length, side: THREE.DoubleSide, uniforms: { nieve, ocaso, espejo: { value: null }, espejoM: { value: new THREE.Matrix4() }, hayEspejo: { value: 0 }, nubes: NUBES, t: { value: 0 }, sol: { value: SOL }, ruido: { value: ruido }, bruma: { value: BRUMA }, destello: { value: mundo.rios.length ? .35 : 3 } }, // en un cauce estrecho, el sol del lago sería una mancha blanca
    vertexShader: `varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `varying vec3 w; uniform float t, destello; uniform vec3 sol, bruma; uniform sampler2D ruido, espejo; uniform mat4 espejoM; uniform float hayEspejo; ${GLSL_CIELO} ${GLSL_NUBES}
      vec2 g(vec2 p){ return texture2D(ruido,p).rg - .5; }
      void main(){ vec3 v = w - cameraPosition; float d = length(v); v /= d;
        float lejos = exp(-d*.0012);
        vec2 q = g(w.xz*.006 + t*vec2(.004,.002))*.35 + (g(w.xz*.031 - t*vec2(.010,-.006)) + g(w.zx*.083 + t*.013)*.8)*lejos;
        q = mix(q, g(w.xz*.05)*.05 + g(w.xz*.4)*.05*lejos, nieve);   // helado no hay olas
        vec3 n = normalize(vec3(q.x*.24, 1., q.y*.24));
        vec3 r = reflect(v, n); r.y = abs(r.y);
        float fr = .03 + .97*pow(1. - max(dot(-v,n),0.), 5.);
        vec3 refl = mix(vec3(.10,.15,.12), cielo(r, sol), smoothstep(.05,.26,r.y + q.x*.12));
        if (hayEspejo > 0.) { vec4 e = espejoM * vec4(w, 1.); refl = min(texture2D(espejo, clamp(e.xy/e.w + q*vec2(.10,.22)/(1. + d*.01), .002, .998)).rgb, vec3(6.)); }
        vec3 agua = mix(vec3(.018,.075,.095), vec3(.03,.12,.14), texture2D(ruido, w.xz*.0011).r); float claro = solEntreNubes(w.xz); agua *= .45 + .55*claro;
        vec3 c = mix(agua, refl, clamp(fr,0.,.85));
        c += vec3(1.,.86,.62)*pow(max(dot(r,sol),0.), 380.)*destello*claro;
        if (nieve > 0.) { // hielo pulido con grietas y placas de nieve
          float a = texture2D(ruido, w.xz*.0052).g, b = texture2D(ruido, w.xz*.043).g, grieta = smoothstep(.012, .0, abs(texture2D(ruido, w.xz*.027).g - .5)) * smoothstep(.48, .62, texture2D(ruido, w.zx*.011).r) * lejos;
          vec3 h = mix(vec3(.10,.17,.23), vec3(.22,.33,.41), b) + grieta*.13; h = mix(h, refl, clamp(.30 + fr, 0., .9)); h += vec3(1.,.66,.36)*pow(max(dot(r,sol),0.), 500.)*destello*2.*claro;
          h = mix(h, vec3(.60,.62,.72)*(.85 + .3*b), smoothstep(.55,.62, a*.75 + b*.25)*.92); c = mix(c, h, nieve);
        }
        c = mix(bruma*.9, c, exp(-pow(d*.00015,2.)));
        gl_FragColor = vec4(c, mix(.93, 1., nieve));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  return new THREE.Mesh(g, mat);
}
