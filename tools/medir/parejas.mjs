// Enlaces para comparar a ras de suelo: el mismo punto y el mismo rumbo en Street View y en el juego (hace falta `npm run dev`).
// Uso, desde la raíz: node tools/medir/parejas.mjs lomba 640 1700 3040     (zona y metros desde el principio de la vía)
// Los dos salen con el mismo ángulo, 55°, el del vuelo; con --fov=80, los dos a 80.
import { readFileSync } from 'node:fs';
import { Mundo } from '../../src/mundo.js';

const args = process.argv.slice(2), fov = +(args.find(a => a.startsWith('--fov='))?.slice(6) ?? 55), [zona, ...sitios] = args.filter(a => !a.startsWith('--')), m = new Mundo(JSON.parse(readFileSync(new URL(`../../public/datos/${zona}/mundo.json`, import.meta.url)))), { via, id } = m.rutas[0];
function geo(x, z) { // UTM 29N a grados, serie de Krüger
  const a = 6378137, f = 1 / 298.257222101, k0 = .9996, n = f / (2 - f), A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64), xi = (4660500 - z) / (k0 * A), et = (x + 193500) / (k0 * A); let u = xi, v = et;
  [n / 2 - 2 * n * n / 3 + 37 * n ** 3 / 96, n * n / 48 + n ** 3 / 15, 17 * n ** 3 / 480].forEach((c, j) => { const q = 2 * (j + 1); u -= c * Math.sin(q * xi) * Math.cosh(q * et); v -= c * Math.cos(q * xi) * Math.sinh(q * et); });
  const c = Math.asin(Math.sin(u) / Math.cosh(v)); let la = c; [2 * n - 2 * n * n / 3 - 2 * n ** 3, 7 * n * n / 3 - 8 * n ** 3 / 5, 56 * n ** 3 / 15].forEach((d, j) => la += d * Math.sin(2 * (j + 1) * c));
  return [la * 180 / Math.PI, -9 + Math.atan2(Math.sinh(v), Math.cos(u)) * 180 / Math.PI];
}
for (const s of sitios.map(Number)) {
  const p = m.punto(via, s, 1), rumbo = (Math.atan2(p.tx, -p.tz) * 180 / Math.PI + 360) % 360;
  console.log(`${s}\n  https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${geo(p.x, p.z).map(e => e.toFixed(6))}&heading=${rumbo.toFixed(0)}&pitch=-8&fov=${fov}\n  http://localhost:5173/?volar=${id},${p.x.toFixed(1)},${p.z.toFixed(1)},2.5,${Math.atan2(-p.tx, -p.tz).toFixed(3)},-0.14${fov === 55 ? '' : ',' + fov}`);
}
