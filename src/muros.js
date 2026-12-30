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
