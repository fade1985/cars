// Lo que refleja el coche: el paisaje visto desde él en un cubo pequeño, del que se redibuja una cara cada tres fotogramas. En el móvil sigue reflejando solo el cielo.
import * as THREE from 'three';

const FINO = typeof matchMedia === 'undefined' || !matchMedia('(pointer: coarse)').matches, LADO = 256;
const u = { rfCubo: { value: null }, rfHay: { value: 0 } };
export const sinReflejo = () => { u.rfHay.value = 0; }; // en el garaje y en el retrato, donde se refleja el plató

// La chapa, las lunas y las ópticas leen el cubo en vez del cielo liso; cuanto más áspero el material, más borroso
export function conReflejo(mat) {
  if (!FINO || !mat.isMeshStandardMaterial || mat.userData.reflejo) return; mat.userData.reflejo = true;
  const antes = mat.onBeforeCompile, clave = mat.customProgramCacheKey() + '|reflejo';
  mat.onBeforeCompile = (s, r) => {
    antes.call(mat, s, r); Object.assign(s.uniforms, u);
    s.fragmentShader = '#define REFLEJO\n' + s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', /* glsl */`#include <envmap_physical_pars_fragment>
      uniform samplerCube rfCubo; uniform float rfHay;
      vec3 reflejoCoche(vec3 v, vec3 n, float aspero) {
        vec3 r = inverseTransformDirection(normalize(mix(reflect(-v, n), n, aspero * aspero * aspero * aspero)), viewMatrix);
        vec3 c = min(textureLod(rfCubo, r, ${(Math.log2(LADO) - .5).toFixed(1)} * pow(aspero, .8)).rgb, vec3(6.)) * envMapIntensity;
        c *= 1. + 1.6 * (1. - smoothstep(.10, .45, aspero)) * (1. - smoothstep(.12, .75, dot(c, vec3(.33)))); // árboles y casas reflejan poca luz: se realzan para que se distingan del cielo
        return rfHay > 0. ? c : getIBLRadiance(v, n, aspero);
      }`).replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replaceAll('getIBLRadiance(', 'reflejoCoche('));
  };
  mat.customProgramCacheKey = () => clave; mat.needsUpdate = true;
}

export class Reflejo {
  constructor(gl) {
    this.gl = gl; this.cara = 0; this.turno = 0; this.cubo = new THREE.WebGLCubeRenderTarget(LADO, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cam = new THREE.CubeCamera(.3, 400, this.cubo); this.cam.coordinateSystem = gl.coordinateSystem; this.cam.updateCoordinateSystem(); gl.initRenderTarget(this.cubo); u.rfCubo.value = this.cubo.texture;
  }
  // p: el centro del coche; veg: el bosque; ocultos: lo que no entra (el coche y lo que ya se ha recortado para la cámara). `caras`: cuántas se hacen de una vez
  dibujar(esc, p, veg, ocultos, caras = u.rfHay.value ? +(++this.turno % 3 === 0) : 6) {
    if (!caras) return;
    const { gl, cam, cubo } = this, vis = ocultos.map(o => o.visible), auto = gl.shadowMap.autoUpdate, ojo = veg.ojo?.value.x; cam.position.copy(p); cam.updateMatrixWorld();
    for (const o of ocultos) o.visible = false; gl.shadowMap.autoUpdate = false; if (veg.ojo) veg.ojo.value.x = 1e9; // los árboles, todos con su lámina, también los de al lado
    for (; caras > 0; caras--) { gl.setRenderTarget(cubo, this.cara); gl.render(esc, cam.children[this.cara]); this.cara = (this.cara + 1) % 6; }
    gl.setRenderTarget(null); gl.shadowMap.autoUpdate = auto; if (veg.ojo) veg.ojo.value.x = ojo; ocultos.forEach((o, i) => { o.visible = vis[i]; }); u.rfHay.value = 1;
  }
}
