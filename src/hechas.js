// Las casas, suelos y vallas de los pueblos, ya levantados. tools/calles.mjs los construye con calle.js y los guarda en calles.bin; aquí está el formato, para escribirlo y para leerlo.
// Cada lote es una malla: { k: material, p, n, u, c: posición, normal, uv y color de cada vértice, i: triángulos }.
const FINO = 1024, ANCHOS = [12, 8, 8, 12]; // partes de metro a las que se redondean posición y uv, y bytes por vértice de cada tira

export function empaquetar(lotes, codec) { // codec: MeshoptEncoder
  const tiras = [], indice = lotes.map(({ k, p, n, u, c, i }) => {
    const v = p.length / 3, N = new Int16Array(v * 4); for (let j = 0; j < v; j++) for (let d = 0; d < 3; d++) N[j * 4 + d] = Math.round(n[j * 3 + d] * 32767);
    const t = [Int32Array.from(p, x => Math.round(x * FINO)), N, Int32Array.from(u, x => Math.round(x * FINO)), c].map((a, j) => codec.encodeVertexBuffer(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), v, ANCHOS[j]));
    t.push(codec.encodeIndexBuffer(new Uint8Array(i.buffer, i.byteOffset, i.byteLength), i.length, 4)); tiras.push(...t); return { k, v, i: i.length, t: t.map(x => x.length) };
  });
  const cab = new TextEncoder().encode(JSON.stringify(indice)), todo = new Uint8Array(4 + cab.length + tiras.reduce((a, t) => a + t.length, 0)); new DataView(todo.buffer).setUint32(0, cab.length, true); todo.set(cab, 4);
  let o = 4 + cab.length; for (const t of tiras) { todo.set(t, o); o += t.length; } return todo;
}
const metros = (b) => { const e = new Int32Array(b), m = new Float32Array(e.length); for (let i = 0; i < e.length; i++) m[i] = e[i] / FINO; return m; }; // con un `from` y su función tarda diez veces más
export function desempaquetar(datos, codec) { // codec: MeshoptDecoder
  const n = new DataView(datos.buffer, datos.byteOffset).getUint32(0, true); let o = 4 + n;
  return JSON.parse(new TextDecoder().decode(datos.subarray(4, o))).map(({ k, v, i, t }) => {
    const lee = (j, veces, ancho, f) => { const d = new Uint8Array(veces * ancho); codec[f](d, veces, ancho, datos.subarray(o, o += t[j])); return d.buffer; };
    const [P, N, U, C] = ANCHOS.map((a, j) => lee(j, v, a, 'decodeVertexBuffer')), q = new Int16Array(N), nor = new Float32Array(v * 3); for (let j = 0; j < v; j++) for (let d = 0; d < 3; d++) nor[j * 3 + d] = q[j * 4 + d] / 32767;
    return { k, p: metros(P), n: nor, u: metros(U), c: new Float32Array(C), i: new Uint32Array(lee(4, i, 4, 'decodeIndexBuffer')) };
  });
}
// Si no está o no se puede leer, devuelve null y las calles se levantan en el momento, que tarda más pero sale lo mismo
export async function traerCalles(dir) {
  try {
    const [r, { MeshoptDecoder }] = await Promise.all([fetch(`./datos/${dir}calles.bin`), import('three/addons/libs/meshopt_decoder.module.js')]); if (r.status !== 200) return null; await MeshoptDecoder.ready;
    return desempaquetar(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), MeshoptDecoder);
  } catch (e) { console.warn('Las calles se levantan en el momento:', e); return null; }
}
