// Levanta las casas, suelos y vallas de una zona y los guarda ya hechos. Lo llama tools/publicar.mjs. Uso: node tools/calles.mjs lomba/ destino.bin
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MeshoptEncoder } from 'meshoptimizer';
import { Mundo } from '../src/mundo.js';
import { ZONAS } from '../src/zonas.js';
import { asentar } from '../src/asentar.js';
import { levantar } from '../src/calle.js';
import { empaquetar } from '../src/hechas.js';

const [, , dir, destino] = process.argv, { detalle, medidos } = ZONAS.find(z => z.dir === dir);
const lee = (f, T) => { const b = readFileSync(new URL(`../public/datos/${dir}${f}`, import.meta.url)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const mundo = new Mundo(JSON.parse(Buffer.from(lee('mundo.json', Uint8Array))), lee('relieve.bin', Uint16Array), lee('mascaras.bin', Uint8Array), medidos && lee('franja.bin', Int16Array), medidos && lee('cuneta.bin', Int16Array));
for (const d of detalle) asentar(mundo, d);
await MeshoptEncoder.ready; const temporal = destino + '.' + process.pid; writeFileSync(temporal, gzipSync(empaquetar(levantar(mundo), MeshoptEncoder), { level: 9 })); renameSync(temporal, destino); // de una vez, por si hay otro servidor leyendo
