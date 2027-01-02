// Nieve procedural (opcional) para todos los materiales, dispersión de la luz dentro de ella, rodadas y sombras suaves.
// `nieve` es un uniforme compartido: al cambiarlo, todo el escenario pasa de seco a nevado. A 0, los materiales quedan como si esto no existiera.
import * as THREE from 'three';
import { azar } from './mundo.js';
import { usarLejanas } from './lejanas.js';

export const nieve = { value: 0 };
const mapas = { ruido: { value: null }, normal: { value: null }, rodada: { value: null } };
export function prepararNieve(ruido) { mapas.ruido.value = ruido; }
// Los dibujos de la nieve tardan un par de segundos: se hacen la primera vez que nieva. En seco los materiales no los leen
export function crearNieve() { mapas.normal.value ??= normalNieve(mapas.ruido.value); mapas.rodada.value ??= rodadas(); }

export const NIEVE_PARS = /* glsl */`
uniform float nieve; uniform sampler2D nvRuido, nvNormal;
const vec3 NV_BLANCO = vec3(.78, .83, .91);
// Relieve de la nieve a dos escalas, en coordenadas del mundo. xz = inclinación
vec3 nvRelieve(vec3 p, float dist) {
  vec2 a = texture2D(nvNormal, p.xz * .31).xy * 2. - 1., b = (texture2D(nvNormal, p.zx * .047).xy * 2. - 1.).yx;
  vec2 d = a * .75 * exp(-dist * .018) + b * .8 * exp(-dist * .0025); return vec3(d.x, 0., d.y);
}`;
// Dispersión subsuperficial aproximada: la luz rodea los bultos y atraviesa los bordes a contraluz
const SSS = /* glsl */`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
if (nvCubre > 0.) {
  vec3 nvL = directionalLights[0].direction; float nl = dot(normal, nvL), rodea = max(0., (nl + .65) / 1.65); rodea = max(0., rodea * rodea - max(nl, 0.));
  float contra = pow(max(dot(-geometryViewDir, nvL), 0.), 4.) * (1. - .7 * abs(nl));
  reflectedLight.directDiffuse += nvCubre * directLight.color * (rodea * vec3(.24, .25, .31) + contra * vec3(.085, .055, .035));
  reflectedLight.indirectDiffuse += nvCubre * vec3(.010, .022, .045);
}
#endif`;
export const usarNieve = (s, metros) => { usarLejanas(s, metros); s.uniforms.nieve = nieve; s.uniforms.nvRuido = mapas.ruido; s.uniforms.nvNormal = mapas.normal; s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', SSS); };

// Cubre de nieve lo que mira hacia arriba. `coche`: salpicada en la carrocería, fija a ella. `hoja`: además apaga el verde.
export function nevable(mat, { coche = false, hoja = false, lejos = false } = {}) {
  if (mat.userData.nieve) return mat; mat.userData.nieve = true;
  const antes = mat.onBeforeCompile, clave = mat.customProgramCacheKey() + `|nieve${+coche}${+hoja}${+lejos}`;
  mat.onBeforeCompile = (s, r) => {
    antes.call(mat, s, r); usarNieve(s, lejos ? 3.5 : hoja ? 1.2 : undefined);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 nvP, nvN;').replace('#include <fog_vertex>', `#include <fog_vertex>
      { vec4 q = vec4(transformed, 1.); ${coche ? 'nvP = q.xyz; nvN = objectNormal;' : `
        #ifdef USE_INSTANCING
          q = instanceMatrix * q;
        #endif
        nvP = (modelMatrix * q).xyz; nvN = vec3(0.);`} }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 nvP, nvN;' + NIEVE_PARS).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float nvCubre = 0.;
      if (nieve > 0.) { ${coche ? `
        vec3 an = abs(nvN); vec2 cu = an.z > .6 ? nvP.xy : an.x > .6 ? nvP.zy : nvP.xz;
        float mancha = texture2D(nvRuido, cu * .42).g * .62 + texture2D(nvRuido, cu * 2.1).g * .38;
        nvCubre = nieve * .94 * smoothstep(.60, .74, mancha + smoothstep(.85, .25, nvP.y) * .22 + step(.5, nvN.z) * .07 + step(.6, nvN.y) * .02);` : `
        ${hoja ? 'diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(dot(diffuseColor.rgb, vec3(.33))), diffuseColor.rgb, .45) * vec3(.74, .66, .60), nieve);' : ''}
        float arriba = inverseTransformDirection(normal, viewMatrix).y;
        nvCubre = nieve * ${hoja ? `${lejos ? .62 : .88} * smoothstep(.15, 1.05,` : 'smoothstep(.34, .66,'} arriba + (texture2D(nvRuido, nvP.xz * .13).g - .5) * 1.1 + (texture2D(nvRuido, nvP.xz * .9 + nvP.y * .3).g - .5) * .7);`}
        diffuseColor.rgb = mix(diffuseColor.rgb, NV_BLANCO, nvCubre);
        #ifdef STANDARD
          roughnessFactor = mix(roughnessFactor, .92, nvCubre); metalnessFactor *= 1. - nvCubre;
          ${coche ? '' : 'normal = normalize(normal + mat3(viewMatrix) * nvRelieve(nvP, length(vViewPosition)) * nvCubre * .6);'}
        #endif
      }`);
  };
  mat.customProgramCacheKey = () => clave; return mat;
}
export function nevarGrupo(g) {
  g.traverse((o) => { for (const m of [o.material].flat()) if (m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial)) nevable(m, { hoja: m.isMeshLambertMaterial && m.alphaTest > 0 }); });
}

// Calzada nevada: rodadas con su relieve y rugosidad distinta para nieve, goma y hielo. Va detrás de lo que el material ya haga en seco
export function calzada(mat) {
  const antes = mat.onBeforeCompile; mat.userData.nieve = true;
  mat.onBeforeCompile = (s, r) => {
    antes.call(mat, s, r); usarNieve(s); s.uniforms.rodada = mapas.rodada;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 nvP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nnvP = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 nvP; uniform sampler2D rodada;' + NIEVE_PARS)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float nvCubre = 0., hielo = 0., goma = 0.; vec4 rd = vec4(.5, .5, 1., 0.);
        if (nieve > 0.) {
          rd = texture2D(rodada, vec2(vMapUv.x, vMapUv.y * 2.)); vec3 a = texture2D(nvRuido, nvP.xz * .013).rgb, b = texture2D(nvRuido, nvP.xz * .19).rgb;
          float huella = 1. - rd.b;
          hielo = nieve * smoothstep(.55, .61, a.g * .72 + b.g * .28) * (.55 + .45 * huella);
          goma = nieve * huella * smoothstep(.42, .60, a.r * .6 + b.g * .4) * (1. - hielo);
          vec3 c = NV_BLANCO * (.84 + .28 * b.g); c = mix(c, vec3(.47, .53, .62), huella * .62);
          c = mix(c, diffuseColor.rgb * .38, goma * (.62 + .3 * rd.a)); c = mix(c, vec3(.10, .20, .28), hielo * .86);
          diffuseColor.rgb = mix(diffuseColor.rgb, c, nieve); nvCubre = nieve * (1. - goma) * (1. - hielo);
        }`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (nieve > 0.) { roughnessFactor = mix(mix(.88, .97, goma), .07, hielo); metalnessFactor = hielo * .28; }')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        if (nieve > 0.) { vec3 px = dFdx(nvP), py = dFdy(nvP); vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); float sg = sign(ux.x * uy.y - ux.y * uy.x), d = length(vViewPosition);
          vec3 T = (px * uy.y - py * ux.y) * sg, B = (py * ux.x - px * uy.x) * sg;
          if (dot(T, T) > 0. && dot(B, B) > 0.) { vec2 n = (rd.xy * 2. - 1.) * 1.5 * exp(-d * .012);
            vec3 inc = normalize(T) * n.x + normalize(B) * n.y + nvRelieve(nvP, d) * .55;
            normal = normalize(normal + mat3(viewMatrix) * inc * nieve * (1. - .93 * hielo)); } }`);
  };
  mat.customProgramCacheKey = () => 'calzada'; return mat;
}

const datos = (d, w, h, borde = THREE.RepeatWrapping) => { const t = new THREE.DataTexture(d, w, h); t.wrapS = borde; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
// Mapa de normales de la nieve suelta, derivado del ruido fractal
function normalNieve(ruido) {
  const { data: r, width: n } = ruido.image, d = new Uint8Array(n * n * 4), h = (x, y) => { const p = (((y + n) % n) * n + (x + n) % n) * 4; return (r[p] * .9 + r[p + 1] * .55 + r[p + 2] * .16) / 255; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const p = (y * n + x) * 4; d[p] = Math.max(0, Math.min(255, 127.5 - (h(x + 1, y) - h(x - 1, y)) * 900)); d[p + 1] = Math.max(0, Math.min(255, 127.5 - (h(x, y + 1) - h(x, y - 1)) * 900)); d[p + 2] = d[p + 3] = 255; }
  return datos(d, n, n);
}
// Rodadas: 6,8 m de calzada por 6 m de largo. RG normal, B hondura (0 en la rodada), A taco del neumático
function rodadas() {
  const W = 1024, H = 1024, AN = 6.8, LA = 6, h = new Float32Array(W * H), d = new Uint8Array(W * H * 4), r = azar(61), T = 6.28318 / LA, clamp = (v) => Math.max(0, Math.min(1, v));
  const ondas = Array.from({ length: 26 }, () => [(1 + r() * 9 | 0) * T, (r() - .5) * 16, r() * 6.28, .0009 + r() * .0016]);
  const pasadas = [1.0, 2.55, 4.25, 5.8].flatMap((x) => [[x - .10, .05, r() * 6.28, 1], [x + .12, .07, r() * 6.28, .7]]);
  for (let j = 0; j < H; j++) { const y = j / H * LA, centros = pasadas.map(([x, a, f, k]) => [x + Math.sin(y * T + f) * a, k]);
    for (let i = 0; i < W; i++) { const x = i / W * AN, p = j * W + i; let z = 0, honda = 0, taco = 0;
      for (const [fy, fx, f, a] of ondas) z += Math.sin(y * fy + x * fx + f) * a;
      for (const [c, k] of centros) { const s = x - c, e = Math.abs(s); if (e > .3) continue; const m = clamp((.115 - e) / .02) * k; honda = Math.max(honda, m);
        if (m > 0) taco = Math.max(taco, m * clamp(.5 + 2.2 * Math.sin(6.28318 * (y / .075 + e * 7))) * (e < .012 ? 0 : 1)); z += Math.exp(-(((e - .15) / .035) ** 2)) * .017 * k; }
      h[p] = z - honda * .032 + taco * .011; d[p * 4 + 2] = 255 * (1 - honda); d[p * 4 + 3] = 255 * taco; } }
  const ex = W / AN / 2, ey = H / LA / 2;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = j * W + i, a = h[j * W + Math.max(0, i - 1)], b = h[j * W + Math.min(W - 1, i + 1)], c = h[((j + H - 1) % H) * W + i], e = h[((j + 1) % H) * W + i]; d[p * 4] = 255 * clamp(.5 - (b - a) * ex * .5); d[p * 4 + 1] = 255 * clamp(.5 - (e - c) * ey * .5); }
  return datos(d, W, H, THREE.ClampToEdgeWrapping);
}

// Sombras con penumbra: cuanto más lejos está lo que tapa el sol, más borroso el borde (PCSS). `shadowRadius` dice cuántas veces cabe el mapa de esa luz en `ancho`; en negativo, con sol alto, que abre menos la penumbra.
// Sustituye a la variante básica de Three, la única que deja leer la profundidad del mapa; la normal no cambia. Devuelve si se ha podido.
// En el follaje (SOMBRA_HOJA, vegetacion.js) la penumbra es fija y de pocas lecturas: entre tanta hoja no se distingue, y es lo que más se repinta.
export function sombrasSuaves({ ancho, fondo, muestras = 12 }) {
  const k = 'shadowmap_pars_fragment', viejo = /float depth = textureLod\( shadowMap, shadowCoord\.xy, 0\.0 \)\.r;[\s\S]*?#endif/;
  if (!viejo.test(THREE.ShaderChunk[k])) { const ya = THREE.ShaderChunk[k].includes('float veces = '); if (!ya) console.warn('Sombras suaves: ha cambiado el shader de Three'); return ya; }
  THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace(viejo, /* glsl */`
    float veces = abs(shadowRadius), gira = 6.28318 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), suma = 0., cuenta = 0.;
    #ifdef SOMBRA_HOJA
    shadow = 0.; for (int i = 0; i < 5; i++) { float r = sqrt((float(i) + .5) / 5.), t = float(i) * 2.39996 + gira; shadow += step(shadowCoord.z, textureLod(shadowMap, shadowCoord.xy + vec2(cos(t), sin(t)) * r * (shadowRadius < 0. ? .14 : .28) / ${ancho.toFixed(1)} * veces, 0.).r); }
    shadow /= 5.;
    #else
    for (int i = 0; i < 8; i++) { float r = sqrt((float(i) + .5) / 8.), t = float(i) * 2.39996 + gira; float z = textureLod(shadowMap, shadowCoord.xy + vec2(cos(t), sin(t)) * r * ${(.8 / ancho).toFixed(6)} * veces * (shadowRadius < 0. ? .5 : 1.), 0.).r; if (z < shadowCoord.z) { suma += z; cuenta++; } }
    if (cuenta > 0.) {
      float radio = clamp((shadowCoord.z - suma / cuenta) * ${fondo.toFixed(1)} / veces * (shadowRadius < 0. ? .013 : .035), .04, .8) / ${ancho.toFixed(1)} * veces; shadow = 0.;
      for (int i = 0; i < ${muestras}; i++) { float r = sqrt((float(i) + .5) / ${muestras}.), t = float(i) * 2.39996 + gira; shadow += step(shadowCoord.z, textureLod(shadowMap, shadowCoord.xy + vec2(cos(t), sin(t)) * r * radio, 0.).r); }
      shadow /= ${muestras}.;
    }
    #endif`);
  return true;
}
