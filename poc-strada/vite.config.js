// Sirve Strada tal cual lo publica su autor, cambiando por el camino la ruta y lo que depende de ella (cambios/ y parches.js).
import { existsSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APAGADOS, parchear } from './parches.js';

const aqui = dirname(fileURLToPath(import.meta.url)).replaceAll('\\', '/'), strada = aqui + '/strada/src/', three = aqui + '/strada/node_modules/three';
const injerto = () => ({
  name: 'injerto', enforce: 'pre',
  resolveId(de, quien) {
    if (!quien || !de.startsWith('./') || !quien.replaceAll('\\', '/').startsWith(strada)) return null;
    const [ruta, cola] = de.split('?'), n = basename(ruta), nuestro = APAGADOS.includes(n.replace('.js', '')) ? 'apagados.js' : n;
    return existsSync(`${aqui}/cambios/${nuestro}`) ? `${aqui}/cambios/${nuestro}${cola ? '?' + cola : ''}` : null;
  },
  transform(codigo, id) { const ruta = id.split('?')[0].replaceAll('\\', '/'); return ruta.startsWith(strada) && !/[?&]worker/.test(id) ? { code: parchear(basename(ruta), codigo), map: null } : null; },
});
export default {
  root: aqui, base: './', publicDir: resolve(aqui, 'strada/public'), plugins: [injerto()], worker: { format: 'es', plugins: () => [injerto()] },
  resolve: { alias: [{ find: /^three$/, replacement: three + '/build/three.module.js' }, { find: /^three\/addons\//, replacement: three + '/examples/jsm/' }] },
  server: { port: 5174, strictPort: true, fs: { allow: [resolve(aqui, '..')] } }, optimizeDeps: { include: [], noDiscovery: true }, cacheDir: resolve(aqui, 'strada/.vite'),
  build: { outDir: resolve(aqui, 'dist'), emptyOutDir: true, assetsInlineLimit: 0 },
};
