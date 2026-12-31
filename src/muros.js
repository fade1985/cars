// Paredes de las casas: sobre la textura de cada material, manchas anchas, chorretones y la humedad que sube del suelo.
// Hace falta que las coordenadas de la textura sean metros: x a lo largo de la pared, y desde el suelo; `lado` son los metros de cada repetición.
// Sillares de foto (tools/firmes.py). La foto tiene cuatro hiladas: cada una se corre a lo largo lo suyo, cortando por la junta, para que no se repita la pared.
// La x lleva además la casa: 64 repeticiones por cada una. El relieve viene con la normal en RG y la rugosidad en B. Se pone después de deMuro.
export const SILLAR = 2; // metros de cada repetición
export function deSillar(mat) {
  const antes = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    antes.call(mat, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', /* glsl */`
      float casa = floor(vMapUv.x / 64. + .5), fv = fract(vMapUv.y), hilada = floor(vMapUv.y) * 4. + step(.173, fv) + step(.428, fv) + step(.6875, fv) + step(.93, fv);
      vec2 azar = fract(sin(vec2(hilada * 12.99 + casa * 78.23, hilada * 39.35 + casa * 11.13)) * 4375.85), slUv = vec2(vMapUv.x - casa * 64. + azar.x, vMapUv.y), slX = dFdx(vMapUv), slY = dFdy(vMapUv);
      diffuseColor.rgb *= textureGrad(map, slUv, slX, slY).rgb * mix(.92, 1.08, azar.y); vec3 slR = textureGrad(normalMap, slUv, slX, slY).rgb;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(.4 + .6 * slR.b, .6, 1.);')
      .replace('#include <normal_fragment_maps>', '#undef USE_NORMALMAP_TANGENTSPACE\nvec2 slN = (slR.xy * 2. - 1.) * normalScale; normal = normalize(tbn * vec3(slN, sqrt(max(.05, 1. - dot(slN, slN)))));\n#include <normal_fragment_maps>'); // el trozo de Three se queda, ya sin efecto: detrás se engancha la nieve
  };
  return mat;
}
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
