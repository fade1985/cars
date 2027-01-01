// Correr con amigos: sigue lo que dice la sala, pone a los rivales en la carretera y lleva la clasificación.
// Los rivales solo se dibujan: no hay choques entre coches, así que se atraviesan.
import * as THREE from 'three';
import { Fisica } from './fisica.js';
import { Red, Rival } from './red.js';
import { crearPanel, modeloDe, colorDe, css } from './sala.js';
import { reserva } from './modelos.js';
import { cartel, crono } from './interfaz.js';

const FILA = 8, LEJOS = 260; // metros entre filas de la parrilla y hasta donde se ven los nombres
const $ = (i) => document.getElementById(i), suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const sitio = (r, i, lado) => ({ s: r.ini - FILA * (i >> 1), lado: i % 2 ? -lado : lado }); // de dos en dos, el primero en el carril derecho

// yo(): modelo y color elegidos. empezar(ruta, sitio): prepara la carretera; devuelve si ha podido. salir(): todos listos, a la cuenta atrás. parar(): se acabó el tiempo. alMenu(): deja la carrera
export function crearCarrera({ J, flota, esc, cam, maq, menu, hud, rutas, yo, empezar, salir, parar, alMenu }) {
  let sala = null, codigo = '', redes = [], corre = false, parrilla = [], en = 0, borra = 0, enMeta = false, montando = false; const rivales = new Map(), pt = new THREE.Vector3();
  const quien = () => ({ nombre: panel.nombre, ...yo() });
  const red = new Red((m) => ({ hola, sala: cambia, error, preparar, salida, posicion, ultimos, cierre, corte })[m.t]?.(m));
  const panel = crearPanel({
    async alEntrar(c) { try { await red.abrir(); } catch { panel.error('red'); return; } red.manda(c === null ? { t: 'crear', ruta: menu.ruta.id, cielo: menu.cielo, yo: quien() } : { t: 'unirse', codigo: c, yo: quien() }); },
    alSalir() { red.manda({ t: 'salir' }); dejar(); }, alListo(v) { red.manda({ t: 'listo', v }); },
  });
  const dejar = () => { sala = null; red.cerrar(); menu.enSala(null); };
  const falta = () => (en - red.ahora()) / 1000;

  function hola(m) { redes = m.direcciones; }
  function error(m) { red.cerrar(); panel.error(m.que); }
  function cambia(m) {
    sala = m; codigo = m.codigo; menu.enSala(m); panel.pintar(m, redes); if (!corre) return;
    for (const [id, r] of rivales) { const j = m.gente.find(j => j.id === id); if (!j || ['sala', 'listo'].includes(j.estado)) quitar(id, r); } if (enMeta) clasificacion(false);
  }
  async function preparar(m) {
    corre = true; enMeta = false; en = Infinity; parrilla = m.parrilla; const r = rutas.find(r => r.id === sala.ruta) || rutas[0], i = parrilla.indexOf(sala.yo);
    montando = true; const bien = await empezar(r, sitio(r, i, J.lado)); montando = false; if (!corre) { soltar(); alMenu(); } else if (bien) red.manda({ t: 'cargado' }); else retirarse();
  }
  function salida(m) { if (!corre) return; en = m.en; salir(); }
  function posicion(m) { if (corre) rivales.get(m.id)?.r.llega(m.p, -falta() * 1000); }
  function ultimos(m) { avisar(`${m.quien} ha llegado. Quedan ${Math.round(m.quedan / 60)} minutos para terminar.`); }
  function cierre() { if (!corre) return; enMeta = true; parar(); clasificacion(true); }
  function corte() {
    const c = codigo; sala = null; menu.enSala(null); panel.error('corte'); if (!corre) return; corre = false; if (montando) return; // al acabar de cargar vuelve solo al menú
    soltar(); alMenu(); cartel('Sin conexión', 'Se ha perdido la conexión con la sala. Si los demás siguen en ella, puedes volver a entrar.', [['Volver a entrar', () => { panel.abrir(c); $('unirse').click(); }], ['Ir al menú', () => {}]]);
  }

  const avisar = (t) => { hud.aviso(t); clearTimeout(borra); borra = setTimeout(() => { if ($('aviso').textContent === t) hud.aviso(''); }, 4500); };
  const quitar = (id, r) => { flota.devolver(r.n); r.nombre.remove(); rivales.delete(id); };
  const soltar = () => { for (const [id, r] of [...rivales]) quitar(id, r); maq.rivales = []; cartel(); hud.puesto(''); hud.rivales([]); };
  function retirarse() { corre = false; soltar(); red.manda({ t: 'volver' }); alMenu(); }

  // Los rivales de esta carrera, cada uno en su puesto de la parrilla
  async function alinear(r) {
    await Promise.all(parrilla.map(async (id, i) => {
      const j = sala?.gente.find(j => j.id === id); if (!j || id === sala.yo) return; const m = modeloDe(j.modelo), n = await flota.otro(m).catch(() => flota.otro(reserva(m))).catch(() => null);
      if (!n) { console.warn('Sin coche para', j.nombre); return; } if (!corre || !sala?.gente.some(j => j.id === id)) { flota.devolver(n); return; } // se ha ido mientras bajaba
      const f = new Fisica(r.zona.mundo), { s, lado } = sitio(r, i, J.lado), p = f.m.punto(r.via, s, lado * f.m.semi(r.via, s)); f.colocar(p.x, p.z, Math.atan2(-p.tx, -p.tz)); f.s = s;
      const nombre = document.createElement('span'), c = colorDe(j.color); nombre.textContent = j.nombre; nombre.hidden = true; $('nombres').append(nombre); n.coche.pintar(c.color); n.presencia.value = 1; n.coche.actualizar(f); esc.add(n.coche.raiz);
      rivales.set(id, { id, n, nombre, color: css(c), r: new Rival({ s, x: f.x, y: f.y, z: f.z, rumbo: f.rumbo, pend: f.pend, peralte: f.peralte, cabeceo: 0, balanceo: 0, volante: 0, rodado: 0, freno: 0 }) });
    }));
  }

  // En cada fotograma, con la cámara ya puesta. f: el coche propio tal como se dibuja
  function cuadro(f) {
    const ahora = -falta() * 1000; red.posicion(f, J.s, ahora); cam.updateMatrixWorld(); const mundos = [];
    for (const r of rivales.values()) {
      const p = r.r.en(ahora), { raiz } = r.n.coche, s = Math.sin(p.rumbo), c = Math.cos(p.rumbo), hueco = (x, z, ancho, largo) => { const dx = x - p.x, dz = z - p.z; return Math.hypot((dx * c - dz * s) / ancho, (dx * s + dz * c) / largo); };
      // pegado a la cámara se desvanece, para que quien va detrás no tape la vista; y encima de tu coche se ve a medias
      const ve = (cam.position.y > p.y + 5 ? 1 : suave(.85, 1.35, hueco(cam.position.x, cam.position.z, 1.5, 3.2))) * (.35 + .65 * suave(.75, 1.05, hueco(f.x, f.z, 1.75, 4.4)));
      r.n.coche.actualizar(p); r.n.presencia.value = ve; raiz.visible = ve > .02; raiz.updateMatrixWorld(); if (raiz.visible) mundos.push(raiz.matrixWorld);
      pt.set(p.x, p.y + 2, p.z); const d = pt.distanceTo(cam.position), o = ve * (1 - suave(LEJOS * .7, LEJOS, d)); pt.project(cam); const oculto = o < .05 || pt.z > 1 || Math.abs(pt.x) > 1.05 || Math.abs(pt.y) > 1.05; if (r.nombre.hidden !== oculto) r.nombre.hidden = oculto;
      if (!oculto) { r.nombre.style.opacity = o.toFixed(2); r.nombre.style.transform = `translate(${((pt.x * .5 + .5) * innerWidth).toFixed(1)}px, ${((.5 - pt.y * .5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`; }
    }
    maq.rivales = mundos; hud.rivales([...rivales.values()].map(r => ({ x: r.r.pose.x, z: r.r.pose.z, color: r.color })));
    if (!enMeta) { const llegados = sala ? sala.llegadas.filter(l => l.tiempo !== null).map(l => l.id) : [], delante = new Set(llegados); for (const r of rivales.values()) if (r.r.pose.s > J.s) delante.add(r.id); hud.puesto(`${delante.size + 1}.º de ${new Set([...rivales.keys(), ...llegados]).size + 1}`); }
  }

  function llegar(t) { enMeta = true; red.manda({ t: 'meta', tiempo: t }); setTimeout(() => { if (corre && enMeta) clasificacion(true); }, 1600); }
  function clasificacion(abrir) { // se rehace según van llegando los demás
    if (!sala) return; const { llegadas, gente, yo } = sala, hechos = llegadas.filter(l => l.tiempo !== null).sort((a, b) => a.tiempo - b.tiempo), n = hechos.findIndex(l => l.id === yo);
    const filas = [...hechos.map((l, i) => `${i + 1}.º ${l.nombre}, ${crono(l.tiempo)}`), ...gente.filter(j => ['cargando', 'cargado', 'corre'].includes(j.estado)).map(j => `${j.nombre}, en carrera`), ...llegadas.filter(l => l.tiempo === null).map(l => `${l.nombre}, sin terminar`)].join('\n'), titulo = n < 0 ? 'Se acabó el tiempo' : n === 0 ? 'Has ganado' : `Has quedado ${n + 1}.º`;
    if (abrir) cartel(titulo, filas, [['Volver a la sala', retirarse], ['Salir de la sala', () => { retirarse(); $('dejar').click(); }]]); else if (!$('cartel').hidden) { $('cartel').querySelector('h2').textContent = titulo; $('cartel').querySelector('p').textContent = filas; }
  }

  const invitado = new URLSearchParams(location.search).get('sala'); if (!panel.volver() && invitado) panel.abrir(invitado);
  return {
    get corre() { return corre; }, get dentro() { return !!sala; }, get cielo() { return sala?.cielo; }, get raices() { return [...rivales.values()].map(r => r.n.coche.raiz); }, falta, alinear, cuadro, llegar, retirarse, red, rivales,
    cambiar() { if (sala) red.manda({ t: 'yo', yo: quien() }); }, ponerCielo(v) { if (sala) red.manda({ t: 'cielo', v }); },
  };
}
