// Aligera los coches (.glb) y las fotos (.jpg) para publicarlos. No toca los originales: lo llama tools/publicar.mjs al compilar.
import sharp from 'sharp';
import { MeshoptEncoder as M } from 'meshoptimizer';

// `dato`: relieve, rugosidad y máscaras, donde un error se nota más que en el color
export const foto = (b, dato) => sharp(b).avif({ quality: dato ? 75 : 66, chromaSubsampling: '4:4:4', effort: 2 }).toBuffer();

const BITS = { POSITION: 17, NORMAL: 14, TEXCOORD_0: 17 }, PARTES = { VEC2: 2, VEC3: 3 }; // precisión de cada atributo: 17 bits son centésimas de milímetro en un coche y un cuarto de punto en una textura de 4096
export async function coche(b) {
  await M.ready; const n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), vistas = [], accesos = [], trozos = []; let pos = 0, libre = 0;
  if (j.extensionsUsed?.length || j.animations || j.skins) throw new Error('trae cosas que tools/comprimir.mjs no sabe comprimir');
  const guarda = (d) => { const o = pos; trozos.push(d, Buffer.alloc(-d.length & 3)); pos += d.length + (-d.length & 3); return o; };
  const lee = (k, T, w) => { const a = j.accessors[k], v = j.bufferViews[a.bufferView], lado = v.byteStride || w * T.BYTES_PER_ELEMENT, o = (v.byteOffset || 0) + (a.byteOffset || 0), d = new T(a.count * w), m = new DataView(bin.buffer, bin.byteOffset + o), f = { Float32Array: 'getFloat32', Uint16Array: 'getUint16', Uint32Array: 'getUint32' }[T.name];
    for (let i = 0; i < a.count; i++) for (let c = 0; c < w; c++) d[i * w + c] = m[f](i * lado + c * T.BYTES_PER_ELEMENT, true); return d; };
  const vista = (d, count, ancho, mode, filter) => { const l = count * ancho, o = libre; libre += l + (-l & 3); vistas.push({ buffer: 1, byteOffset: o, byteLength: l, ...(mode === 'ATTRIBUTES' ? { byteStride: ancho } : {}), extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: guarda(d), byteLength: d.length, byteStride: ancho, count, mode, ...(filter ? { filter } : {}) } } }); return vistas.length - 1; };
  for (const p of j.meshes.flatMap(m => m.primitives)) {
    const { componentType: ct } = j.accessors[p.indices]; if (![5123, 5125].includes(ct) || (p.mode ?? 4) !== 4) throw new Error('triángulos en un formato que no se esperaba');
    const tri = Uint32Array.from(lee(p.indices, ct === 5125 ? Uint32Array : Uint16Array, 1)), [sitio, v] = M.reorderMesh(tri, true, true); // solo quedan los vértices que usa esta pieza
    for (const [k, a] of Object.entries(p.attributes)) {
      const { type, componentType } = j.accessors[a], w = PARTES[type]; if (!BITS[k] || componentType !== 5126) throw new Error('atributo inesperado: ' + k);
      const de = lee(a, Float32Array, w), d = new Float32Array(v * w); for (let i = 0; i < sitio.length; i++) if (sitio[i] !== 0xffffffff) for (let c = 0; c < w; c++) d[sitio[i] * w + c] = de[i * w + c];
      const lim = k === 'POSITION' ? [0, 1, 2].map(c => { let x = Infinity, y = -Infinity; for (let i = c; i < d.length; i += 3) { x = Math.min(x, d[i]); y = Math.max(y, d[i]); } return [x, y]; }) : null;
      accesos.push({ bufferView: vista(M.encodeVertexBuffer(M.encodeFilterExp(d, v, w * 4, BITS[k]), v, w * 4), v, w * 4, 'ATTRIBUTES', 'EXPONENTIAL'), componentType: 5126, count: v, type, ...(lim ? { min: lim.map(l => l[0]), max: lim.map(l => l[1]) } : {}) }); p.attributes[k] = accesos.length - 1;
    }
    const corto = v < 65536, T = corto ? Uint16Array : Uint32Array, idx = T.from(tri); accesos.push({ bufferView: vista(M.encodeIndexBuffer(new Uint8Array(idx.buffer), idx.length, T.BYTES_PER_ELEMENT), idx.length, T.BYTES_PER_ELEMENT, 'TRIANGLES'), componentType: corto ? 5123 : 5125, count: idx.length, type: 'SCALAR' }); p.indices = accesos.length - 1;
  }
  const color = new Set(j.materials.flatMap(m => [m.pbrMetallicRoughness?.baseColorTexture, m.emissiveTexture]).filter(Boolean).map(t => j.textures[t.index].source));
  const fotos = await Promise.all((j.images || []).map((im, i) => { const v = j.bufferViews[im.bufferView]; return foto(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), !color.has(i)); }));
  fotos.forEach((f, i) => { vistas.push({ buffer: 0, byteOffset: guarda(f), byteLength: f.length }); Object.assign(j.images[i], { bufferView: vistas.length - 1, mimeType: 'image/avif' }); });
  for (const t of j.textures || []) { t.extensions = { EXT_texture_avif: { source: t.source } }; delete t.source; }
  Object.assign(j, { bufferViews: vistas, accessors: accesos, buffers: [{ byteLength: pos }, { byteLength: libre, extensions: { EXT_meshopt_compression: { fallback: true } } }] }); j.extensionsUsed = j.extensionsRequired = ['EXT_meshopt_compression', ...(fotos.length ? ['EXT_texture_avif'] : [])];
  let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc(-t.length & 3, 32)]); const cab = Buffer.alloc(20), med = Buffer.alloc(8); cab.writeUInt32LE(0x46546c67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(28 + t.length + pos, 8); cab.writeUInt32LE(t.length, 12); cab.writeUInt32LE(0x4e4f534a, 16); med.writeUInt32LE(pos, 0); med.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([cab, t, med, ...trozos]);
}
