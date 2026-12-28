// Lo propio del teléfono: pantalla completa, que no se apague la pantalla y cortar los gestos del navegador.
const instalado = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;

export function crearMovil(alSalir) {
  let candado = null, quiere = false; const pedir = async () => { // la pantalla solo se queda encendida mientras se conduce
    if (!quiere || candado || document.hidden) return; try { const c = await navigator.wakeLock?.request('screen'); if (!c) return; if (!quiere) { c.release(); return; } candado = c; c.addEventListener('release', () => { candado = null; }); } catch {}
  };
  document.addEventListener('visibilitychange', pedir);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) alSalir(); }); // el gesto «atrás» de Android sale de la pantalla completa
  for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false }); // iOS no hace caso a user-scalable=no
  return {
    // Hay que llamarla dentro de un toque. En el iPhone no existe: allí se consigue añadiendo el juego a la pantalla de inicio
    completa() { if (document.fullscreenElement || instalado()) return; try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); } catch {} },
    despierta(v) { quiere = v; if (v) pedir(); else candado?.release().catch(() => {}); },
  };
}
