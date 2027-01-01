// Cuelga las salas de un servidor web, en la dirección /salas, por WebSocket. Lo usa Vite al jugar en local (tools/publicar.mjs).
import { WebSocketServer } from 'ws';
import { Salas, ESTADO } from './salas.js';

const LATIDO = 10000; // ms: a quien no contesta entre dos latidos se le da por ido

// `direcciones`: por dónde se entra desde otros aparatos de la red, para el enlace de invitación
export function enchufar(http, direcciones = () => []) {
  const salas = new Salas(), wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  http.on('upgrade', (q, s, cabeza) => { if (q.url.split('?')[0].endsWith('/salas')) wss.handleUpgrade(q, s, cabeza, (c) => wss.emit('connection', c)); }); // las demás son del propio Vite
  wss.on('connection', (c) => {
    c.vivo = true; c.on('pong', () => { c.vivo = true; }); c.on('error', () => {});
    const j = salas.conectar((m) => { if (c.readyState !== c.OPEN) return; if (m instanceof Float32Array) { if (c.bufferedAmount < 8192) c.send(m); } else c.send(JSON.stringify(m)); }); // a quien va atascado se le saltan posiciones: ya llegarán otras más nuevas
    c.on('message', (d, binario) => {
      if (binario) { if (d.length === ESTADO * 4) j.posicion(new Float32Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.length))); return; }
      let m; try { m = JSON.parse(d); } catch { return; } j.recibir(m);
    });
    c.on('close', () => j.irse()); c.send(JSON.stringify({ t: 'hola', direcciones: direcciones() }));
  });
  const latido = setInterval(() => { for (const c of wss.clients) { if (!c.vivo) { c.terminate(); continue; } c.vivo = false; c.ping(); } }, LATIDO); latido.unref();
  http.on('close', () => { clearInterval(latido); for (const c of wss.clients) c.terminate(); });
  return salas;
}
