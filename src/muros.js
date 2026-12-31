// Paredes y tejados de foto (tools/firmes.py). El relieve viene con la normal en RG y la rugosidad en B. Se pone después de deMuro.
// Los sillares y la pizarra van por hiladas: cada una se corre a lo largo lo suyo, cortando por la junta, para que no se repita la pared.
// En las casas la x lleva además cuál es: 64 repeticiones por cada una, y cada casa empieza en otro punto de la foto.
export const LADO = { sillar: 2, piedra: 2.8, laja: 2, seca: 2.2, revoco: 1.8, pizarra: [3.6, 3] }; // metros de cada repetición
const HILADA = { sillar: 'floor(vMapUv.y) * 4. + step(.173, fv) + step(.428, fv) + step(.6875, fv) + step(.93, fv)', pizarra: 'floor(vMapUv.y * 24.)' };
export function deFoto(mat, tipo) {
  const antes = mat.onBeforeCompile, h = HILADA[tipo];
  mat.onBeforeCompile = (s, r) => {
    antes.call(mat, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', /* glsl */`
      float casa = floor(vMapUv.x / 64. + .5), fv = fract(vMapUv.y), hilada = ${h || '0.'};
      vec2 azar = fract(sin(vec2(hilada * 12.99 + casa * 78.23, hilada * 39.35 + casa * 11.13)) * 4375.85), ftUv = vMapUv - vec2(casa * 64., 0.) + ${h ? 'vec2(azar.x, 0.)' : 'azar'}, ftX = dFdx(vMapUv), ftY = dFdy(vMapUv);
      diffuseColor.rgb *= textureGrad(map, ftUv, ftX, ftY).rgb${h ? ' * mix(.92, 1.08, azar.y)' : ''}; vec3 ftR = textureGrad(normalMap, ftUv, ftX, ftY).rgb;`)
      .replace('#include <normal_fragment_maps>', '#undef USE_NORMALMAP_TANGENTSPACE\nvec2 ftN = (ftR.xy * 2. - 1.) * normalScale; normal = normalize(tbn * vec3(ftN, sqrt(max(.05, 1. - dot(ftN, ftN)))));\n#include <normal_fragment_maps>'); // el trozo de Three se queda, ya sin efecto: detrás se engancha la nieve
    if (tipo !== 'pizarra') s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(.4 + .6 * ftR.b, .6, 1.);');
  };
  return mat;
}
// Paredes de las casas: sobre la textura de cada material, manchas anchas, chorretones y la humedad que sube del suelo.
// Hace falta que las coordenadas de la textura sean metros: x a lo largo de la pared, y desde el suelo; `lado` son los metros de cada repetición.
export function deMuro(mat, ruido, lado, sucio = 1) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.ruido = { value: ruido };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D ruido;').replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
      { vec2 w = vMapUv * ${lado.toFixed(2)}; float ancha = texture2D(ruido, w * .043).r, media = texture2D(ruido, w.yx * .19 + .3).g, chorro = texture2D(ruido, vec2(w.x * .37, w.y * .021)).g;
        float pie = 1. - smoothstep(.05, 1.1, w.y + (ancha - .5) * 2.2 + (media - .5) * .8), mugre = clamp(pie * .55 + smoothstep(.54, .76, chorro) * .22, 0., 1.) * ${sucio.toFixed(2)};
        diffuseColor.rgb *= mix(.88, 1.10, smoothstep(.25, .75, ancha)) * mix(.95, 1.05, media); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.60, .57, .50), mugre); }`);
  };
  return mat;
}
