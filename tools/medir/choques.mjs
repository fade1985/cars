// Busca lo que está mal puesto en un tramo: lo que pisa la calzada, las casas pegadas a ella o a una calle lateral, los edificios que se pisan y los golpes al cruzarlo en los dos sentidos.
// Es lo que comprueba `npm test`, pero dice todo de una vez y dónde está.
// Uso, desde la raíz: node tools/medir/choques.mjs lomba 360 660
import { cargar, casasDe, esquinas } from './mundo.mjs';
import { Fisica } from '../../src/fisica.js';
import { pilotar } from '../../src/piloto.js';
import { chocarVia } from '../../src/via.js';

const [zona, ...n] = process.argv.slice(2), [s0, s1] = n.map(Number); if (!zona || !(s1 > s0)) { console.error('node tools/medir/choques.mjs lomba 360 660'); process.exit(1); }
const { m, v } = cargar(zona), casas = casasDe(m, v, s0, s1), calles = m.calles.filter(c => c.v === v), q = {}, f = (x, d = 1) => x.toFixed(d); let males = 0;
const dice = (t, l, aviso) => { if (!aviso) males += l.length; console.log(`\n${t}: ${l.length || 'nada'}`); for (const k of l) console.log('  ' + k); };
const cerca = (x, z) => { let d = 1e9, s = 0; for (const p of m.cerca(x, z, 60)) if (p.v === v && p.d < d) { d = p.d; s = p.s; } return { d, s }; }, enTramo = (x, z) => { const c = cerca(x, z); return c.d < 90 && c.s >= s0 && c.s <= s1; };
const quien = (e) => casas.find(c => c.caja.x === e.x && c.caja.z === e.z)?.id || (e.escalera ? 'escalera' : e.objeto ? 'muro u objeto' : e.hecha ? `casa${e.bloque ? ' de ' + e.bloque : ''}` : 'casa de los datos') + ` en ${f(e.x)}, ${f(e.z)} (${f(e.a)} × ${f(e.b)})`;

// La calzada de todas las vías, cada medio metro y de lado a lado, hasta 10 cm más allá de cada borde. En un atajo las casas hacen de bordillo: ahí, 10 cm menos
const pisan = new Map(), palos = new Map(), peor = (M, k, d, o) => { if (d > (M.get(k)?.d ?? -1)) M.set(k, { d, ...o }); };
for (const w of [...m.vias, ...m.atajos]) { const aire = w.madre ? -.1 : .1; for (let s = 0; s < w.largo; s += .5) for (let k = -10; k <= 10; k++) {
  const lat = k / 10 * (m.semi(w, s) + aire); m.punto(w, s, lat, q); if (w === v ? s < s0 || s > s1 : !enTramo(q.x, q.z)) continue; const o = { donde: `${w.ref} metro ${f(s, 0)}, a ${f(lat)} del eje` };
  for (const e of m.casasCerca(q.x, q.z)) if (e.hecha) { const c = Math.cos(e.ang), n = Math.sin(e.ang), dx = q.x - e.x, dz = q.z - e.z, d = Math.min(e.a / 2 - Math.abs(dx * c + dz * n), e.b / 2 - Math.abs(-dx * n + dz * c)); if (d >= 0) peor(pisan, e, d, o); }
  for (const c of calles) for (const p of c.palos) { const d = p[2] + (w.madre ? 0 : .2) - Math.hypot(q.x - p[0], q.z - p[1]); if (d >= 0) peor(palos, p, d, o); }
} }
dice('Pisan la calzada', [...[...pisan].map(([e, o]) => `${quien(e)}: ${f(o.d, 2)} m dentro, ${o.donde}`), ...[...palos].map(([p, o]) => `poste, pilar o tronco en ${f(p[0])}, ${f(p[1])}: le faltan ${f(o.d, 2)} m, ${o.donde}`)]);

// Aviso, que puede ser así de verdad: las paredes, a menos de 80 cm de una carretera o metidas en una calle lateral. Las de más de 8 m de ancho son soleras y plazas, y las casas se apoyan en ellas
const aSenda = (k, x, z) => { let d = 1e9; k.puntos.forEach(([ax, az], i) => { if (!i) return; const [bx, bz] = k.puntos[i - 1], ex = bx - ax, ez = bz - az, u = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); d = Math.min(d, Math.hypot(x - ax - ex * u, z - az - ez * u)); }); return d - k.ancho / 2; };
dice('Para mirar en la foto, casas muy cerca de la calzada o encima de una calle lateral', casas.flatMap(({ id, pies }) => {
  let a = 9, s = 0, b = 9, cual = ''; pies.forEach((p, i) => { const r = pies[(i + 1) % pies.length]; for (let t = 0; t < 1; t += .05) { const x = p[0] + (r[0] - p[0]) * t, z = p[1] + (r[1] - p[1]) * t; for (const c of m.cerca(x, z, 9)) if (c.d - c.m < a) { a = c.d - c.m; s = c.s; } for (const c of calles) c.sendas.forEach((k, j) => { if (k.ancho > 8) return; const d = aSenda(k, x, z); if (d < b) { b = d; cual = `${c.D.nombre}, calles[${j}]`; } }); } });
  const c = cerca(...pies[0]); if (c.s < s0 || c.s > s1) return []; return [a < .8 && `${id}: a ${f(a, 2)} m de la calzada, metro ${f(s, 0)}`, b < -.1 && `${id}: se mete ${f(-b, 2)} m en ${cual}`].filter(Boolean);
}), true);

// Cuánto se mete una huella en otra; las del mismo `bloque` pueden tocarse
const pisa = (A, B) => Math.min(...[A, B].flatMap(E => [0, Math.PI / 2].map(k => { const c = Math.cos(E.ang + k), n = Math.sin(E.ang + k), a = esquinas(A).map(p => p[0] * c + p[1] * n), b = esquinas(B).map(p => p[0] * c + p[1] * n); return Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)); })));
const E = m.edificios.filter(e => enTramo(e.x, e.z)), juntas = []; E.forEach((A, i) => E.forEach((B, j) => { if (j <= i || !(A.hecha || B.hecha) || A.objeto && B.objeto && !A.escalera && !B.escalera || A.bloque && A.bloque === B.bloque || Math.hypot(A.x - B.x, A.z - B.z) > 60) return; const d = pisa(A, B); if (d >= (A.objeto && B.objeto ? .15 : .6)) juntas.push(`${f(d, 2)} m: ${quien(A)} y ${quien(B)}`); }));
dice('Se pisan', juntas);

// Conducirlo entero: cada sentido por su carril, desde 20 m antes hasta 20 m después
for (const vuelta of [false, true]) {
  const ini = Math.max(v === m.rutas[0].via ? m.rutas[0].ini : 0, s0 - 20), fin = Math.min(m.rutas[0].fin, s1 + 20), c = new Fisica(m), golpes = []; let s = vuelta ? fin : ini, ultimo = -9, t = 0;
  const p = m.punto(v, s, vuelta ? -1.6 : 1.6), g = vuelta ? -1 : 1, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)); c.colocar(p.x, p.z, Math.atan2(-p.tx * g, -p.tz * g));
  c.obstaculos = (x, z, r, da) => chocarVia(m, x, z, r, (...a) => { if (t - ultimo > .5) golpes.push(`metro ${f(s, 0)}, en ${f(x)}, ${f(z)}: ${f(a[2], 2)} m`); ultimo = t; da(...a); });
  for (; (vuelta ? s > ini : s < fin) && t < 120; t += 1 / 60) {
    let mando; if (!vuelta) mando = pilotar(c, m, v, s); else { const d = s - 4 - Math.max(0, c.velocidad) * .42, o = m.punto(v, d, -.47 * m.semi(v, d)); mando = { giro: Math.max(-1, Math.min(1, ang(Math.atan2(-(o.x - c.x), -(o.z - c.z)) - c.rumbo) * 2.6)), gas: c.velocidad < 11 ? .6 : 0, freno: c.velocidad > 13 ? .3 : 0, mano: false, fino: true }; } // el piloto solo sabe ir hacia delante: la vuelta se hace a 40 km/h
    c.avanzar(1 / 60, mando); for (const k of m.cerca(c.x, c.z)) if (k.v === v && Math.abs(k.s - s) < 40) s = k.s;
  }
  if (vuelta ? s > ini : s < fin) golpes.push(`no llega: se queda en el metro ${f(s, 0)}`); dice(`Golpes cruzándolo ${vuelta ? 'de vuelta' : 'de ida'}`, golpes);
}
process.exitCode = males ? 1 : 0;
