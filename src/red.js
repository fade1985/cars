// Conexión con las salas (servidor/): mensajes, reloj común y posiciones de los rivales. Sin nada de pantalla, para poder probarlo aparte.
export const CAMPOS = ['s', 'x', 'y', 'z', 'rumbo', 'pend', 'peralte', 'cabeceo', 'balanceo', 'volante', 'rodado', 'freno']; // lo que se envía del coche, detrás del instante
const CADA = 50, ANGULOS = new Set(['rumbo']); // ms entre posiciones
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), tope = (v, a, b) => Math.min(b, Math.max(a, v));

// Cuánto va adelantado el reloj del servidor. Manda la respuesta más rápida de las últimas, que es la que menos engaña
export class Reloj {
  constructor() { this.l = []; this.desfase = 0; }
  anota(enviado, servidor, recibido) { const ida = recibido - enviado; this.l.push({ ida, d: servidor - (enviado + ida / 2) }); if (this.l.length > 12) this.l.shift(); this.desfase = this.l.reduce((a, b) => b.ida < a.ida ? b : a).d; }
}

// Un rival: guarda sus últimas posiciones y dice dónde dibujarlo, algo en el pasado para que siempre haya una posición a cada lado
export class Rival {
  constructor(pose) { this.l = []; this.pose = { ...pose }; this.retraso = this.usa = 110; }
  llega(p, ahora) { // p: [instante, ...CAMPOS]; ahora: en el mismo reloj
    const u = this.l.at(-1); if (u && p[0] <= u[0]) return; this.l.push(p); if (this.l.length > 24) this.l.shift();
    const tarda = tope(ahora - p[0] + CADA * 1.3, 90, 500); this.retraso = tarda > this.retraso ? tarda : this.retraso + (tarda - this.retraso) * .02; // si la red va a tirones, se aleja enseguida y se acerca despacio
  }
  en(ahora) {
    this.usa += (this.retraso - this.usa) * .06; const { l, pose } = this, t = ahora - this.usa; if (!l.length) return pose;
    let i = l.length - 1; while (i > 0 && l[i][0] > t) i--;
    const a = l[i], b = l[i + 1]; if (b && t > a[0]) return this.#entre(a, b, (t - a[0]) / (b[0] - a[0]));
    if (b || i === 0) return this.#entre(a, a, 0);
    return this.#entre(l[i - 1], a, 1 + tope(t - a[0], 0, 250) / (a[0] - l[i - 1][0])); // no ha llegado nada más: sigue un poco como iba
  }
  #entre(a, b, k) {
    const salto = Math.hypot(b[2] - a[2], b[4] - a[4]) > 4 + (b[0] - a[0]) * .07; if (salto) k = k < 1 ? 0 : 1; // lo han devuelto a la carretera: no cruza el campo
    CAMPOS.forEach((c, i) => { const u = a[i + 1], v = b[i + 1]; this.pose[c] = ANGULOS.has(c) ? u + ang(v - u) * k : u + (v - u) * k; });
    return this.pose;
  }
}

export class Red {
  // avisa: recibe cada mensaje del servidor, y { t: 'posicion', id, p } y { t: 'corte' }
  constructor(avisa) { this.avisa = avisa; this.reloj = new Reloj(); this.ws = null; this.ult = 0; }
  get abierta() { return this.ws?.readyState === 1; }
  ahora() { return performance.now() + this.reloj.desfase; }
  abrir() {
    if (this.abierta) return Promise.resolve(); this.cerrar(); this.reloj = new Reloj();
    return new Promise((si, no) => {
      const u = new URL('./salas', location.href); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; u.search = u.hash = '';
      const ws = this.ws = new WebSocket(u); ws.binaryType = 'arraybuffer'; let lista = false; const plazo = setTimeout(() => ws.close(), 8000);
      ws.onopen = () => { lista = true; clearTimeout(plazo); for (let i = 0; i < 6; i++) setTimeout(() => this.#hora(), i * 90); this.pulso = setInterval(() => this.#hora(), 5000); si(); };
      ws.onclose = () => { clearTimeout(plazo); if (this.ws !== ws) return; clearInterval(this.pulso); this.ws = null; if (lista) this.avisa({ t: 'corte' }); else no(new Error('sin salas')); };
      ws.onmessage = ({ data }) => {
        if (typeof data !== 'string') { const p = new Float32Array(data); this.avisa({ t: 'posicion', id: p[0], p: p.slice(1) }); return; }
        const m = JSON.parse(data); if (m.t === 'hora') this.reloj.anota(m.c, m.s, performance.now()); else this.avisa(m);
      };
    });
  }
  cerrar() { const ws = this.ws; this.ws = null; clearInterval(this.pulso); ws?.close(); }
  #hora() { this.manda({ t: 'hora', c: performance.now() }); }
  manda(m) { if (this.abierta) this.ws.send(JSON.stringify(m)); }
  // f: el coche tal como se dibuja; s: metros de ruta; t: ms desde la salida
  posicion(f, s, t) { if (!this.abierta || t - this.ult < CADA - 4 && t >= this.ult) return; this.ult = t; this.ws.send(new Float32Array([t, ...CAMPOS.map(c => c === 's' ? s : f[c])])); }
}
