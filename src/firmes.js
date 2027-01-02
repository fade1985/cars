// Asfalto, gravilla, paredes, tejados, campo, cortezas y follaje de fotos escaneadas (tools/firmes.py). Los firmes se leen en metros del mundo, así que casan solos entre carreteras, cruces y arcenes.
import * as THREE from 'three';
import { ligero } from './comprimidos.js';

const NOMBRES = ['asfalto', 'gastado', 'gravilla', 'sillar', 'piedra', 'laja', 'seca', 'pizarra', 'revoco'], SUELOS = ['prado', 'hojar', 'roque'], CORTEZAS = ['corteza', 'cortezapino'], mapas = {}; // de cada uno, el color y su relieve: normal en RG y rugosidad en B
for (const n of [...NOMBRES, ...CORTEZAS]) { mapas[n] = { value: null }; mapas[n + 'R'] = { value: null }; }
for (const n of SUELOS) mapas[n] = { value: null }; // del campo, solo el color
let follaje = null;

export async function cargarFirmes(movil) {
  const c = new THREE.TextureLoader(), lee = async (n, color) => { const t = await c.loadAsync(await ligero(`./datos/firmes/${n}${movil || CORTEZAS.includes(n.replace('-relieve', '')) ? '-512' : ''}.jpg`)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = movil ? 4 : 12; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
  await Promise.all([leeHojas(), leeMatas(movil), ...[...NOMBRES, ...SUELOS, ...CORTEZAS].flatMap((n) => [lee(n, true).then((t) => { mapas[n].value = t; }), !SUELOS.includes(n) && lee(n + '-relieve').then((t) => { mapas[n + 'R'].value = t; })])]);
}
// Follaje (tools/hojas.py), 2 x 2 celdas: roble, pino, matorral y helecho. El JPG trae arriba el color y abajo el recorte; se juntan aquí punto a punto, porque un lienzo perdería el color de lo transparente y saldrían bordes oscuros
async function leeHojas() {
  const im = await new THREE.ImageLoader().loadAsync(await ligero('./datos/firmes/hojas.jpg')), n = im.width, c = document.createElement('canvas'); c.width = n; c.height = n * 2; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, n, n * 2).data, q = new Uint8Array(n * n * 4), fila = n * 4; for (let y = 0; y < n; y++) { q.set(d.subarray(y * fila, (y + 1) * fila), (n - 1 - y) * fila); for (let x = 0; x < n; x++) q[((n - 1 - y) * n + x) * 4 + 3] = d[((y + n) * n + x) * 4]; }
  follaje = new THREE.DataTexture(q, n, n); follaje.colorSpace = THREE.SRGBColorSpace; follaje.magFilter = THREE.LinearFilter; follaje.minFilter = THREE.LinearMipmapLinearFilter; follaje.generateMipmaps = true; follaje.anisotropy = 4; follaje.needsUpdate = true;
}
export const hojas = () => follaje;
// Cuatro matas de hierba (tools/matas.py) y dos ramos de escoba (tools/escobas.py), unos al lado de otros
export const matas = { value: null }, ramos = { value: null };
const leeMatas = (movil) => Promise.all([['matas', matas], ['escobas', ramos]].map(async ([n, en]) => { const t = await new THREE.TextureLoader().loadAsync(`./datos/firmes/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = movil ? 2 : 4; en.value = t; }));
// Una pared o un tejado, con los metros a lo ancho y a lo alto de cada repetición. Copias, que comparten la imagen: cada material lleva su medida. Para deFoto, en muros.js
export const foto = (n, ancho, alto = ancho) => { const [map, normalMap] = [mapas[n], mapas[n + 'R']].map(({ value }) => { const t = value.clone(); t.repeat.set(1 / ancho, 1 / alto); return t; }); return { map, normalMap }; };
// Corteza de un tronco. La normal viene sin su tercera componente, que se saca de las otras dos
export function deCorteza(mat, pino) {
  const n = pino ? 'cortezapino' : 'corteza'; mat.map = mapas[n].value; mat.normalMap = mapas[n + 'R'].value;
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#undef USE_NORMALMAP_TANGENTSPACE\nvec2 coN = (texture2D(normalMap, vNormalMapUv).xy * 2. - 1.) * normalScale; normal = normalize(tbn * vec3(coN, sqrt(max(.05, 1. - dot(coN, coN)))));\n#include <normal_fragment_maps>'); }; // el trozo de Three se queda para la nieve, como en muros.js
  return mat;
}
export const colorAsfalto = () => mapas.asfalto.value;
export const usarCampo = (s) => { for (const n of SUELOS) s.uniforms[n] = mapas[n]; };
export const usarGrano = (s) => { s.uniforms.grano = mapas.gastadoR; }; // el picado del asfalto viejo, que es el mismo que el del granito
export const usarGravilla = (s) => { s.uniforms.gravilla = mapas.gravilla; s.uniforms.gravillaR = mapas.gravillaR; };

// firme(): asfalto a dos escalas y giros, para que no se vea la repetición, y a manchas el gastado, con el árido al aire. Llena fmColor, fmRelieve (inclinación en el mundo) y fmRugoso
const PARS = /* glsl */`
uniform sampler2D asfalto, asfaltoR, gastado, gastadoR; vec3 fmColor; vec2 fmRelieve; float fmRugoso, fmGasto;
void firme(vec2 p, float gasto) {
  const mat2 G = mat2(.8, .6, -.6, .8), H = mat2(.28, .96, -.96, .28);
  vec2 a = p / 2., b = G * p / 2.7, c = H * p / 3.;
  float mz = smoothstep(.4, .6, sin(p.x * .83 + sin(p.y * .41) * 2.) * .25 + sin(p.y * .67 + p.x * .29) * .25 + .5);
  vec3 r1 = texture2D(asfaltoR, a).rgb, r2 = texture2D(asfaltoR, b).rgb, r3 = texture2D(gastadoR, c).rgb, g = texture2D(gastado, c).rgb;
  vec3 r = mix(r1, r2, mz); fmColor = mix(texture2D(asfalto, a).rgb, texture2D(asfalto, b).rgb, mz);
  vec2 n = mix(r1.xy * 2. - 1., (r2.xy * 2. - 1.) * G, mz);
  fmGasto = smoothstep(.0, 1., clamp(gasto * 1.6 - .3 + (dot(g, vec3(.33)) - .15) * 2., 0., 1.)); // el borde de la mancha lo recortan las piedras
  fmColor = mix(fmColor, g, fmGasto); fmRelieve = mix(n, (r3.xy * 2. - 1.) * H, fmGasto); fmRugoso = mix(r.b, r3.b, fmGasto);
}`;
const NORMAL = '#include <normal_fragment_maps>\nnormal = normalize(normal + mat3(viewMatrix) * vec3(fmRelieve.x, 0., fmRelieve.y) * FUERZA);';
export function usarAsfalto(s, fuerza = '1.') {
  for (const k of ['asfalto', 'asfaltoR', 'gastado', 'gastadoR']) s.uniforms[k] = mapas[k];
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <normal_fragment_maps>', NORMAL.replace('FUERZA', fuerza));
}
// Suelos sueltos de los cruces y calles: el mismo asfalto, el mismo grano más claro y menos marcado si es cemento, o la gravilla si es de tierra
export function deFirme(mat, ruido, tipo = 'asfalto') {
  const tierra = tipo === 'tierra', cemento = tipo === 'cemento'; mat.customProgramCacheKey = () => 'firme ' + tipo;
  mat.onBeforeCompile = (s) => {
    s.uniforms.ruido = { value: ruido };
    if (tierra) { usarGravilla(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D gravilla, gravillaR; vec2 fmRelieve;').replace('#include <normal_fragment_maps>', NORMAL.replace('FUERZA', '1.')); } else usarAsfalto(s, cemento ? '.5' : '1.');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSuelo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSuelo = (modelMatrix * vec4(position, 1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D ruido; varying vec2 vSuelo;').replace('#include <map_fragment>', /* glsl */`
      float mancha = texture2D(ruido, vSuelo * .013).r * .6 + texture2D(ruido, vSuelo.yx * .11).r * .4;
      ${tierra ? 'fmRelieve = texture2D(gravillaR, vSuelo / 3.).xy * 2. - 1.; diffuseColor.rgb *= texture2D(gravilla, vSuelo / 3.).rgb * vec3(1.5, 1.24, .9) * mix(.8, 1.12, mancha);' : `firme(vSuelo, ${cemento ? '0.' : 'smoothstep(.46, .62, mancha)'});
      ${cemento ? 'fmColor = mix(vec3(.117), fmColor, .6) * vec3(2.45, 2.36, 2.14);' : ''}
      diffuseColor.rgb *= fmColor * mix(vec3(.95, .95, .96), vec3(1.45, 1.43, 1.38), smoothstep(.28, .72, mancha));`}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (tierra ? '' : '\nroughnessFactor = clamp(.45 + .55 * fmRugoso, .55, 1.);'));
  };
  return mat;
}
