import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { Salas, ESTADO } from '../servidor/salas.js';
import { enchufar } from '../servidor/enchufar.js';
import { Red, Reloj, Rival, CAMPOS } from '../src/red.js';

const espera = (ms) => new Promise(r => setTimeout(r, ms));
function jugador(salas, nombre) { // uno de mentira, que se acuerda de lo que le llega
  const j = { l: [], pos: [], ult: (t) => j.l.filter(m => m.t === t).at(-1), cuantos: (t) => j.l.filter(m => m.t === t).length, yo: { nombre, modelo: 'civic', color: 'rojo' } };
  Object.assign(j, salas.conectar((m) => m instanceof Float32Array ? j.pos.push(m) : j.l.push(structuredClone(m)))); j.di = (t, o) => j.recibir({ t, ...o }); return j;
}
function juntar(salas, n) { const l = Array.from({ length: n }, (_, i) => jugador(salas, 'J' + (i + 1))); l[0].di('crear', { ruta: 'lomba', cielo: 'ocaso', yo: l[0].yo }); for (const j of l.slice(1)) j.di('unirse', { codigo: l[0].ult('sala').codigo.toLowerCase(), yo: j.yo }); return l; }
const pos = (t = 0) => { const p = new Float32Array(ESTADO); p[0] = t; return p; };

test('los campos que se envían son los que espera el servidor', () => assert.equal(CAMPOS.length + 1, ESTADO));

test('una sala admite a cuatro y avisa a quien no puede entrar', () => {
  const s = new Salas(), l = juntar(s, 4), q = jugador(s, 'Otro'); assert.deepEqual(l[0].ult('sala').gente.map(j => j.nombre), ['J1', 'J2', 'J3', 'J4']); assert.equal(l[3].ult('sala').cielo, 'ocaso');
  q.di('unirse', { codigo: l[0].ult('sala').codigo, yo: q.yo }); assert.equal(q.ult('error').que, 'llena'); q.di('unirse', { codigo: 'ZZ', yo: q.yo }); assert.equal(q.ult('error').que, 'no-existe');
  for (const j of l) j.irse();
});

test('una sala vacía aguanta una recarga de la página y luego se borra', async () => {
  const s = new Salas({ olvido: 40 }), [a] = juntar(s, 1), { codigo } = a.ult('sala'); a.irse(); const b = jugador(s, 'B'); b.di('unirse', { codigo, yo: b.yo }); assert.equal(b.ult('sala').codigo, codigo);
  await espera(80); assert.equal(s.salas.size, 1, 'con alguien dentro no se borra'); b.irse(); await espera(80); assert.equal(s.salas.size, 0);
});

test('la carrera empieza cuando todos están listos y cargados, a la misma hora para todos', () => {
  const s = new Salas({ ahora: () => 1000 }), [a, b] = juntar(s, 2); a.di('listo', { v: true }); assert.equal(a.cuantos('preparar'), 0); b.di('listo', { v: true });
  assert.deepEqual(a.ult('preparar').parrilla, b.ult('preparar').parrilla); a.di('cargado'); assert.equal(a.cuantos('salida'), 0); b.di('cargado'); assert.equal(a.ult('salida').en, 1000 + s.cuenta); assert.equal(b.ult('salida').en, a.ult('salida').en);
  a.di('volver'); b.irse(); a.irse();
});

test('uno solo no puede salir, y quien se va no deja a los demás esperando', () => {
  const s = new Salas(), [a, b, c] = juntar(s, 3); a.di('listo', { v: true }); b.di('listo', { v: true }); c.irse(); assert.equal(a.cuantos('preparar'), 1, 'al irse el que faltaba se sale');
  a.di('cargado'); b.irse(); assert.equal(a.cuantos('salida'), 1); a.di('volver'); a.di('listo', { v: true }); assert.equal(a.cuantos('preparar'), 1); a.irse();
});

test('a quien tarda en cargar no se le espera siempre y entra con el reloj en marcha', async () => {
  const s = new Salas({ espera: 20 }), [a, b] = juntar(s, 2); for (const j of [a, b]) j.di('listo', { v: true }); a.di('cargado'); await espera(50); assert.equal(a.cuantos('salida'), 1); assert.equal(b.cuantos('salida'), 0);
  b.di('cargado'); assert.equal(b.ult('salida').en, a.ult('salida').en); a.irse(); b.irse();
});

test('la llegada ordena por tiempo, no se fía de tiempos imposibles y cierra la carrera', async () => {
  let h = 0; const s = new Salas({ ahora: () => h, cuenta: 1000, cierre: 30 }), [a, b, c] = juntar(s, 3); for (const j of [a, b, c]) j.di('listo', { v: true }); for (const j of [a, b, c]) j.di('cargado');
  h = 201000; a.di('meta', { tiempo: 199.9 }); assert.equal(a.ult('sala').llegadas[0].tiempo, 199.9); assert.equal(b.ult('ultimos').quien, 'J1');
  h = 211000; b.di('meta', { tiempo: 3 }); assert.equal(b.ult('sala').llegadas[1].tiempo, 210, 'vale el del servidor');
  await espera(60); assert.equal(c.cuantos('cierre'), 1); assert.equal(a.ult('sala').llegadas[2].tiempo, null);
  for (const j of [a, b, c]) { j.di('volver'); j.di('listo', { v: true }); } assert.equal(a.cuantos('preparar'), 2, 'y se puede repetir'); assert.notEqual(a.l.filter(m => m.t === 'preparar')[0].parrilla[0], a.ult('preparar').parrilla[0], 'sale delante otro'); for (const j of [a, b, c]) j.irse();
});

test('las posiciones solo llegan a los demás de la carrera y se descartan las rotas', () => {
  const s = new Salas(), [a, b] = juntar(s, 2), [c] = juntar(s, 1); a.posicion(pos()); assert.equal(b.pos.length, 0, 'en la sala no'); for (const j of [a, b]) j.di('listo', { v: true }); for (const j of [a, b]) j.di('cargado');
  a.posicion(pos(7)); assert.equal(b.pos.length, 1); assert.equal(a.pos.length + c.pos.length, 0); assert.deepEqual([...b.pos[0].slice(0, 2)], [a.ult('sala').yo, 7]);
  const mala = pos(); mala[4] = NaN; a.posicion(mala); a.posicion(new Float32Array(3)); assert.equal(b.pos.length, 1); for (const j of [a, b, c]) j.irse();
});

test('los mensajes raros no tumban el servidor', () => {
  const s = new Salas(), a = jugador(s, 'A'); for (const m of [null, 5, 'x', [], { t: 'listo' }, { t: 'unirse' }, { t: 'unirse', codigo: {} }, { t: '__proto__' }]) a.recibir(m);
  a.di('crear', { ruta: {}, cielo: 7, yo: { nombre: '  <b>muy\n largo de verdad</b>', modelo: '../x', color: 3 } }); const j = a.ult('sala').gente[0]; assert.ok(j.nombre.length <= 16 && !j.nombre.includes('\n')); assert.equal(j.modelo, 'fotos'); a.irse();
});

test('el reloj común se queda con la respuesta más rápida', () => { const r = new Reloj(); r.anota(0, 5100, 200); assert.equal(r.desfase, 5000); r.anota(1000, 6020, 1010); assert.equal(r.desfase, 5015); r.anota(2000, 7300, 2400); assert.equal(r.desfase, 5015); });

const en = (t, x, o = {}) => [t, ...CAMPOS.map(c => ({ x, ...o })[c] ?? 0)];
test('un rival avanza suave aunque sus posiciones lleguen a tirones', () => {
  const r = new Rival({ x: 0 }), v = 30, cola = []; for (let t = 0; t < 6000; t += 50) cola.push([t + 20 + (t * 7919 % 41), en(t, v * t / 1000)]); cola.sort((a, b) => a[0] - b[0]);
  let x = null, peor = 0; for (let t = 0; t < 5900; t += 1000 / 60) { while (cola.length && cola[0][0] <= t) { const [c, p] = cola.shift(); r.llega(p, c); } const n = r.en(t).x; if (x !== null && t > 1500) peor = Math.max(peor, Math.abs((n - x) / (v / 60) - 1)); x = n; }
  assert.ok(peor < .15, `salta un ${(peor * 100).toFixed(0)} %`); assert.ok(x > v * 5.9 - 30 * .25, 'y no se queda atrás');
});
test('un rival devuelto a la carretera salta, y el rumbo gira por el lado corto', () => {
  const r = new Rival({}); r.usa = r.retraso = 100; r.llega(en(0, 0, { rumbo: 3.1 }), 0); r.llega(en(50, 1, { rumbo: -3.1 }), 50); r.usa = r.retraso = 100; assert.ok(Math.abs(Math.abs(r.en(125).rumbo) - Math.PI) < .03);
  r.llega(en(100, 60), 100); r.usa = r.retraso = 100; assert.equal(r.en(170).x, 1); r.usa = 100; r.retraso = 100; assert.equal(r.en(205).x, 60);
});
test('si se corta la señal, sigue un cuarto de segundo y se para', () => { const r = new Rival({}); for (let t = 0; t <= 500; t += 50) r.llega(en(t, t / 50), t); r.usa = r.retraso = 100; const a = r.en(5000).x; assert.ok(a > 14 && a < 15.1, String(a)); });

test('dos jugadores de verdad corren por la red', async () => {
  const http = createServer(); enchufar(http, () => ['http://192.168.1.2:5173/']); await new Promise(r => http.listen(0, '127.0.0.1', r)); globalThis.location = { href: `http://127.0.0.1:${http.address().port}/?sala=ABCD` };
  const uno = async () => { const j = { l: [] }; j.red = new Red((m) => j.l.push(m)); await j.red.abrir(); j.cuando = async (t) => { for (let i = 0; i < 200; i++) { const m = j.l.filter(m => m.t === t).at(-1); if (m) return m; await espera(10); } throw new Error('no llega ' + t); }; return j; };
  const a = await uno(), b = await uno(); a.red.manda({ t: 'crear', ruta: 'lomba', cielo: 'seca', yo: { nombre: 'A' } }); const { codigo } = await a.cuando('sala'); assert.deepEqual((await a.cuando('hola')).direcciones, ['http://192.168.1.2:5173/']); b.red.manda({ t: 'unirse', codigo, yo: { nombre: 'B' } }); await b.cuando('sala');
  for (const j of [a, b]) j.red.manda({ t: 'listo', v: true }); for (const j of [a, b]) { await j.cuando('preparar'); j.red.manda({ t: 'cargado' }); } const { en } = await a.cuando('salida'); await b.cuando('salida'); const falta = en - a.red.ahora(); assert.ok(falta > 3500 && falta < 4300, `faltan ${falta} ms`);
  a.red.posicion(Object.fromEntries(CAMPOS.map((c, i) => [c, i])), 77, -100); const { p } = await b.cuando('posicion'); assert.equal(p[0], -100); assert.equal(p[1], 77); assert.equal(p[12], 11);
  a.red.cerrar(); for (let i = 0; i < 100 && b.l.filter(m => m.t === 'sala').at(-1).gente.length > 1; i++) await espera(10); assert.equal(b.l.filter(m => m.t === 'sala').at(-1).gente.length, 1); http.close(); b.red.cerrar(); delete globalThis.location;
});
