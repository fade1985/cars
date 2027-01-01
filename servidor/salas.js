// Salas para correr con amigos: quién está, quién está listo, la salida a la vez para todos y el orden de llegada.
// No sabe nada de la red: cada jugador entra con una función para enviarle cosas, así se puede probar sin abrir conexiones (la parte de red está en enchufar.js).
// Cada uno calcula su propio coche; aquí solo se reparten las posiciones.
export const MAXIMO = 4, ESTADO = 13; // jugadores por sala y números de cada posición (ver CAMPOS, en src/red.js)
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ', LARGO = 4, CIELOS = ['seca', 'ocaso', 'nevada']; // sin I, L ni O, que se confunden
const EN_CARRERA = ['cargando', 'cargado', 'corre'];

const ficha = (o = {}) => { // lo que dice un jugador de sí mismo, limpio
  const id = (v, si) => typeof v === 'string' && /^[a-z]{1,20}$/.test(v) ? v : si;
  return { nombre: String(o?.nombre ?? '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 16) || 'Sin nombre', modelo: id(o?.modelo, 'fotos'), color: id(o?.color, 'azul') };
};

export class Salas {
  // En milisegundos. espera: lo que se aguarda a quien tarda en cargar; cuenta: de estar todos a la salida; cierre: lo que queda de carrera desde que llega el primero; olvido: lo que aguanta una sala vacía, por si alguien solo ha recargado la página
  constructor({ ahora = () => performance.now(), espera = 60000, cuenta = 4200, cierre = 120000, olvido = 120000 } = {}) { Object.assign(this, { ahora, espera, cuenta, cierre, olvido }); this.salas = new Map(); }

  // `enviar` recibe un objeto o, si es una posición, un Float32Array
  conectar(enviar) {
    const j = { enviar, sala: null };
    return { recibir: (m) => this.#orden(j, m), posicion: (p) => this.#posicion(j, p), irse: () => this.#irse(j) };
  }

  #orden(j, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hora') return j.enviar({ t: 'hora', c: m.c, s: this.ahora() });
    if (m.t === 'crear') { this.#irse(j); return this.#meter(j, this.#nueva(m), m.yo); }
    if (m.t === 'unirse') {
      const s = this.salas.get(String(m.codigo ?? '').trim().toUpperCase()); if (s && s === j.sala) return;
      if (!s || s.gente.length >= MAXIMO) return j.enviar({ t: 'error', que: s ? 'llena' : 'no-existe' });
      this.#irse(j); return this.#meter(j, s, m.yo);
    }
    const s = j.sala; if (!s) return;
    if (m.t === 'salir') { this.#irse(j); return; }
    if (m.t === 'yo') Object.assign(j, ficha(m.yo));
    else if (m.t === 'cielo' && CIELOS.includes(m.v)) s.cielo = m.v;
    else if (m.t === 'listo' && ['sala', 'listo'].includes(j.estado)) j.estado = m.v ? 'listo' : 'sala';
    else if (m.t === 'cargado' && j.estado === 'cargando') { j.estado = 'cargado'; if (s.en) { j.estado = 'corre'; j.enviar({ t: 'salida', en: s.en }); } } // quien llega tarde sale con el reloj ya en marcha
    else if (m.t === 'meta' && j.estado === 'corre') this.#llega(s, j, m.tiempo);
    else if (m.t === 'volver' && j.estado !== 'sala') { if (EN_CARRERA.includes(j.estado)) s.llegadas.push({ id: j.id, nombre: j.nombre, tiempo: null }); j.estado = 'sala'; }
    else return;
    this.#revisar(s);
  }

  #nueva({ ruta, cielo }) {
    let codigo; do codigo = Array.from({ length: LARGO }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join(''); while (this.salas.has(codigo));
    const s = { codigo, ruta: /^[a-z]{1,20}$/.test(ruta) ? ruta : '', cielo: CIELOS.includes(cielo) ? cielo : 'seca', gente: [], turno: 0, carrera: 0, en: 0, cierra: 0, llegadas: [], reloj: null };
    this.salas.set(codigo, s); return s;
  }
  #meter(j, s, yo) { Object.assign(j, ficha(yo), { sala: s, id: ++s.turno, estado: 'sala' }); s.gente.push(j); this.#revisar(s); }
  #irse(j) {
    const s = j.sala; if (!s) return; j.sala = null; s.gente = s.gente.filter(o => o !== j);
    if (EN_CARRERA.includes(j.estado)) s.llegadas.push({ id: j.id, nombre: j.nombre, tiempo: null });
    if (!s.gente.length) { clearTimeout(s.reloj); s.reloj = setTimeout(() => this.salas.delete(s.codigo), this.olvido); s.reloj.unref?.(); } else this.#revisar(s);
  }

  // Tras cada cambio: avanza la carrera si toca y cuenta a todos cómo queda la sala
  #revisar(s) {
    const corren = s.gente.filter(j => EN_CARRERA.includes(j.estado));
    if (!corren.length) { clearTimeout(s.reloj); s.en = s.cierra = 0; if (s.gente.length > 1 && s.gente.every(j => j.estado === 'listo')) return this.#preparar(s); }
    else if (!s.en && corren.every(j => j.estado === 'cargado')) return this.#salida(s);
    this.#contar(s);
  }
  #contar(s) { for (const j of s.gente) j.enviar({ t: 'sala', codigo: s.codigo, ruta: s.ruta, cielo: s.cielo, yo: j.id, llegadas: s.llegadas, gente: s.gente.map(({ id, nombre, modelo, color, estado }) => ({ id, nombre, modelo, color, estado })) }); }
  #preparar(s) {
    s.llegadas = []; for (const j of s.gente) j.estado = 'cargando'; this.#contar(s);
    const n = s.gente.length, parrilla = s.gente.map((_, i) => s.gente[(i + s.carrera) % n].id); s.carrera++; // cada carrera sale delante uno distinto
    for (const j of s.gente) j.enviar({ t: 'preparar', parrilla }); s.reloj = setTimeout(() => this.#salida(s), this.espera);
  }
  #salida(s) {
    clearTimeout(s.reloj); s.en = this.ahora() + this.cuenta; for (const j of s.gente) if (j.estado === 'cargado') { j.estado = 'corre'; j.enviar({ t: 'salida', en: s.en }); } this.#contar(s);
  }
  #llega(s, j, tiempo) {
    const aqui = (this.ahora() - s.en) / 1000; // vale el tiempo del jugador si cuadra con el de aquí, que lleva de más lo que tarda el mensaje
    j.estado = 'meta'; s.llegadas.push({ id: j.id, nombre: j.nombre, tiempo: Number.isFinite(tiempo) && Math.abs(tiempo - aqui) < 2 ? tiempo : aqui });
    if (s.cierra || !s.gente.some(o => EN_CARRERA.includes(o.estado))) return;
    s.cierra = this.ahora() + this.cierre; for (const o of s.gente) if (EN_CARRERA.includes(o.estado)) o.enviar({ t: 'ultimos', quien: j.nombre, quedan: this.cierre / 1000 });
    s.reloj = setTimeout(() => { for (const o of s.gente) if (EN_CARRERA.includes(o.estado)) { o.estado = 'meta'; s.llegadas.push({ id: o.id, nombre: o.nombre, tiempo: null }); o.enviar({ t: 'cierre' }); } this.#revisar(s); }, this.cierre);
  }

  #posicion(j, p) {
    if (!j.sala || !['corre', 'meta'].includes(j.estado) || p.length !== ESTADO || !p.every(Number.isFinite)) return;
    const q = new Float32Array(ESTADO + 1); q[0] = j.id; q.set(p, 1); for (const o of j.sala.gente) if (o !== j && ['corre', 'meta'].includes(o.estado)) o.enviar(q);
  }
}
