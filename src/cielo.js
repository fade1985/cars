import * as THREE from 'three';
import { NUBES, GLSL_NUBES } from './nubes.js';
export const SOL = new THREE.Vector3(-.62, .52, .58).normalize(); // tarde, desde el suroeste
export const BRUMA = new THREE.Color(0xb4c8d6);
export const GLSL_CIELO = /* glsl */`
vec3 cielo(vec3 d, vec3 sol){
  float y = max(d.y, 0.);
  vec3 c = mix(vec3(.60,.74,.84), vec3(.13,.32,.62), 1. - exp(-y*3.4));
  float s = max(dot(d, sol), 0.);
  c += vec3(1.,.82,.55) * (pow(s, 6.)*.10 + pow(s, 90.)*.25);
  return c;
}`;
export function crearCielo() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sol: { value: SOL }, t: { value: 0 }, disco: { value: 1 } },
    vertexShader: `varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix)*position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 d; uniform vec3 sol; uniform float t, disco; ${GLSL_CIELO}
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float f(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){ vec3 r = normalize(d); vec3 c = cielo(r, sol);
        if(r.y>.02){ vec2 p = r.xz/(r.y+.12)*1.5 + t*.004; float q = f(p+f(p*.7)); float m = smoothstep(.52,.80,q)*smoothstep(.02,.22,r.y);
          float lz = smoothstep(.0,.16, q - f(p+sol.xz*.14+f(p*.7)) + .07); c = mix(c, mix(vec3(.66,.72,.79), vec3(1.05,1.,.94), lz), m*.88); }
        c += vec3(6.,5.,3.6)*smoothstep(.99955,.9998,dot(r,sol))*disco;
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat); m.frustumCulled = false; m.renderOrder = 10; return m;
}
// Bruma: el aire aclara y enfría lo lejano poco a poco, y hacia el sol se vuelve dorada. Cambia la niebla de Three para todos los materiales.
const C = THREE.ShaderChunk, NIEBLA = 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );';
if (C.fog_pars_vertex.includes('vNiebla')); // ya puesta: al recargar en desarrollo el módulo puede ejecutarse dos veces
else if (!C.fog_fragment.includes(NIEBLA) || !C.fog_vertex.includes('vFogDepth = - mvPosition.z;')) console.warn('Three ha cambiado: la bruma no se tiñe con el sol');
else {
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vNiebla;'); C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vNiebla = mvPosition.xyz;');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vNiebla;');
  C.fog_fragment = C.fog_fragment.replace(NIEBLA, `float haciaSol = pow(max(dot(normalize(vNiebla * mat3(viewMatrix)), vec3(${SOL.toArray().map(v => v.toFixed(5)).join(', ')})), 0.), 3.);
    fogFactor = 1. - (1. - fogFactor) * exp(-vFogDepth * (.00017 + .00045 * haciaSol));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, vec3(1.02, .84, .58), haciaSol * .75), fogFactor);`);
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
    transparent: !mundo.rios.length, side: THREE.DoubleSide, uniforms: { nubes: NUBES, t: { value: 0 }, sol: { value: SOL }, ruido: { value: ruido }, bruma: { value: BRUMA }, destello: { value: mundo.rios.length ? .35 : 3 } }, // en un cauce estrecho, el sol del lago sería una mancha blanca
    vertexShader: `varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `varying vec3 w; uniform float t, destello; uniform vec3 sol, bruma; uniform sampler2D ruido; ${GLSL_CIELO} ${GLSL_NUBES}
      vec2 g(vec2 p){ return texture2D(ruido,p).rg - .5; }
      void main(){ vec3 v = w - cameraPosition; float d = length(v); v /= d;
        float lejos = exp(-d*.0012);
        vec2 q = g(w.xz*.006 + t*vec2(.004,.002))*.35 + (g(w.xz*.031 - t*vec2(.010,-.006)) + g(w.zx*.083 + t*.013)*.8)*lejos;
        vec3 n = normalize(vec3(q.x*.24, 1., q.y*.24));
        vec3 r = reflect(v, n); r.y = abs(r.y);
        float fr = .03 + .97*pow(1. - max(dot(-v,n),0.), 5.);
        vec3 refl = mix(vec3(.10,.15,.12), cielo(r, sol), smoothstep(.05,.26,r.y + q.x*.12));
        vec3 agua = mix(vec3(.018,.075,.095), vec3(.03,.12,.14), texture2D(ruido, w.xz*.0011).r); float claro = solEntreNubes(w.xz); agua *= .45 + .55*claro;
        vec3 c = mix(agua, refl, clamp(fr,0.,.85));
        c += vec3(1.,.86,.62)*pow(max(dot(r,sol),0.), 380.)*destello*claro;
        c = mix(bruma*.9, c, exp(-pow(d*.00015,2.)));
        gl_FragColor = vec4(c, .93);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  return new THREE.Mesh(g, mat);
}
