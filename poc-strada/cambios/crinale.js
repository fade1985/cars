// El paisaje del fondo: sustituye a src/crinale.js de Strada. Ellos prolongan la ladera de su carretera; aquí es el relieve real de 8 x 8 km alrededor del tramo.
import * as T from 'three';
import { highland, crinaleMaterial } from '../strada/src/crinale.js';
import { groundPoint, lejos, LENGTH } from './route.js';
export { highland };

export async function loadCrinale(u) {
  const { lado, n, y } = lejos, medio = (n - 1) / 2 * lado, pos = new Float32Array(n * n * 3), idx = [];
  const celdas = new Set(), marca = (x, z) => celdas.add(Math.round((x + medio) / lado) + n * Math.round((z + medio) / lado)); // lo que ya dibuja la ladera de detalle
  for (let d = -460; d <= LENGTH + 900; d += 20) for (let l = -440; l <= 440; l += 20) { const p = groundPoint(d, l); marca(p.x, p.z); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; pos.set([i * lado - medio, y[k] - (celdas.has(k) ? 7 : 0), j * lado - medio], k * 3); if (i && j) idx.push(k - n - 1, k - 1, k, k - n - 1, k, k - n); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = crinaleMaterial(u), root = new T.Mesh(geo, mat);
  mat.vertexShader = /* glsl */`varying vec3 P, N; varying float station; void main() { P = position; N = normal; station = 0.; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (P - cameraPosition), 1.); }`;
  // Su bruma borra todo lo que hay a 3 km (allí empieza el lago); aquí a esa distancia están las lomas de enfrente, y se ven
  mat.fragmentShader = mat.fragmentShader.replace('if(P.y<.3)discard;', '').replace('vec3 c=mix(ground,fogTint(v/dist),fog);', 'float lejos=smoothstep(700.,2600.,dist);vec3 c=mix(ground,fogTint(v/dist)*mix(vec3(1.),vec3(.8,.86,.9),lejos),min(fog,mix(1.,.76,lejos)+.2*rainCloud));');
  root.name = 'Relieve lejano'; root.layers.set(7); root.frustumCulled = false; root.renderOrder = 9;
  return { root, update(d, vista) { u.terrainReach.value.set(vista.ahead, vista.back); } };
}
