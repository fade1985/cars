// Complemento de Vite: deja hechas las calles (calles.bin) y, al compilar, añade a dist/ los coches y las fotos comprimidos junto a los originales.
// Lo ya hecho se guarda en node_modules/.cache/sanabria y solo se repite si cambia el archivo, los datos o el código del que sale.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { enchufar } from '../servidor/enchufar.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..'), CACHE = join(RAIZ, 'node_modules/.cache/sanabria'), DATOS = join(RAIZ, 'public/datos'), ZONAS = ['lomba/']; // las que tienen calles modeladas
const huella = (...l) => { const h = createHash('sha1'); for (const x of l) h.update(x); return h.digest('hex').slice(0, 16); };
const guardado = (nombre, h) => { mkdirSync(CACHE, { recursive: true }); return join(CACHE, `${nombre}-${h}`); };
const limpia = (nombre, queda) => { for (const f of readdirSync(CACHE)) if (f.startsWith(nombre + '-') && f.length === nombre.length + 17 && f !== basename(queda)) unlinkSync(join(CACHE, f)); }; // versiones viejas

function codigo(f, vistos = new Set()) { // un módulo de src/ y todos los que importa
  if (vistos.has(f)) return vistos; vistos.add(f); for (const [, g] of readFileSync(f, 'utf8').matchAll(/from '(\.[^']+)'/g)) codigo(resolve(dirname(f), g), vistos); return vistos;
}
const enMarcha = new Map();
function calles(dir) { // { f: archivo, hecho: promesa si aún se está haciendo }
  const fuentes = [...codigo(join(RAIZ, 'tools/calles.mjs'))].sort(), datos = ['mundo.json', 'relieve.bin', 'mascaras.bin', 'franja.bin', 'cuneta.bin'].map(f => join(DATOS, dir, f)), nombre = 'calles-' + dir.replace('/', ''), f = guardado(nombre, huella(...[...fuentes, ...datos].map(x => readFileSync(x))));
  if (existsSync(f)) return { f }; if (enMarcha.has(f)) return { f, hecho: enMarcha.get(f) };
  const hecho = new Promise((si, no) => { // aparte, para leer siempre el código de ahora y no parar el servidor
    const p = spawn(process.execPath, [join(RAIZ, 'tools/calles.mjs'), dir, f], { stdio: ['ignore', 'inherit', 'pipe'] }); let mal = ''; p.stderr.on('data', d => { mal += d; }); p.on('error', no); p.on('close', c => { if (c) return no(new Error('No se han podido levantar las calles:\n' + mal)); limpia(nombre, f); si(); });
  }).finally(() => enMarcha.delete(f)); enMarcha.set(f, hecho); return { f, hecho };
}
async function hecho(origen, nombre, como, hacer) { // el archivo comprimido, de la caché si no ha cambiado
  const b = readFileSync(origen), f = guardado(nombre, huella(b, como)); if (!existsSync(f)) { const t = f + '.' + process.pid; writeFileSync(t, await hacer(b)); renameSync(t, f); limpia(nombre, f); } return readFileSync(f);
}

// Las salas para correr con amigos van en el mismo servidor que la página. Las direcciones, primero las de casa: las demás suelen ser de máquinas virtuales
const conSalas = (s) => { if (s.httpServer) enchufar(s.httpServer, () => [...s.resolvedUrls?.network || []].sort((a, b) => b.includes('//192.168.') - a.includes('//192.168.'))); };

export function publicar() {
  let salida, avisa;
  return {
    name: 'sanabria:publicar',
    configResolved(c) { salida = resolve(c.root, c.build.outDir); avisa = c.logger; },
    configureServer(s) { // jugando en local: si las calles cambian, se rehacen por detrás y mientras tanto las levanta el navegador
      conSalas(s); const pide = (dir) => { const { f, hecho } = calles(dir); hecho?.catch(e => avisa.warn(e.message)); return hecho ? null : f; };
      for (const z of ZONAS) try { pide(z); } catch (e) { avisa.warn(e.message); }
      s.middlewares.use((q, r, sigue) => {
        const dir = ZONAS.find(z => q.url.split('?')[0].endsWith(`/datos/${z}calles.bin`)); if (dir === undefined) return sigue();
        let f = null; try { f = pide(dir); } catch (e) { avisa.warn(e.message); } r.setHeader('Cache-Control', 'no-store'); if (!f) { r.statusCode = 204; return r.end(); }
        r.setHeader('Content-Type', 'application/octet-stream'); r.end(readFileSync(f));
      });
    },
    configurePreviewServer: conSalas,
    async writeBundle() {
      const { coche, foto } = await import('./comprimir.mjs'), como = readFileSync(join(RAIZ, 'tools/comprimir.mjs')), t0 = Date.now(); let antes = 0, luego = 0;
      const pon = (f, b, de) => { writeFileSync(join(salida, 'datos', f), b); if (de) { antes += statSync(de).size; luego += b.length; } };
      const obras = ZONAS.map(async (z) => { const { f, hecho } = calles(z); await hecho; pon(z + 'calles.bin', readFileSync(f)); });
      const glb = readdirSync(DATOS).filter(f => f.endsWith('.glb')).map(f => ({ de: join(DATOS, f), a: f.replace('.glb', '.min.glb'), hacer: coche })), jpg = readdirSync(join(DATOS, 'firmes')).filter(f => f.endsWith('.jpg')).map(f => ({ de: join(DATOS, 'firmes', f), a: 'firmes/' + f.replace('.jpg', '.avif'), hacer: b => foto(b, f.includes('-relieve')) }));
      const cola = [...glb, ...jpg], obrero = async () => { for (let x; (x = cola.shift());) { const { de, a, hacer } = x; let c; try { c = await hecho(de, basename(a), como, hacer); } catch (e) { avisa.warn(`${basename(de)} se publica sin comprimir: ${e.message}`); c = readFileSync(de); } pon(a, c, de); } }; // de tres en tres, que cada una ya usa varios núcleos
      await Promise.all([...obras, obrero(), obrero(), obrero()]); avisa.info(`calles hechas; coches y fotos: ${(antes / 1e6).toFixed(1)} → ${(luego / 1e6).toFixed(1)} MB (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    },
  };
}
