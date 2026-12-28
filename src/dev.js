// Modo dev: volar por el mapa, saltar a cualquier punto de una ruta y medir dónde está cada cosa.
// Sale con `npm run dev` y también en la versión publicada si la dirección lleva ?volar. main.js lo carga aparte para que no pese al jugar.
import * as THREE from 'three';
import './dev.css';

const MIN = 2.5, MAX = 2500, HASTA = 6000; // altura de vuelo y alcance de la mirada, en metros
const tope = (v, a, b) => Math.min(b, Math.max(a, v)), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const num = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d + 0).toFixed(d); // sin «-0»
const TECLAS = { KeyW: 'ad', ArrowUp: 'ad', KeyS: 'at', ArrowDown: 'at', KeyA: 'iz', ArrowLeft: 'iz', KeyD: 'de', ArrowRight: 'de', KeyE: 'su', PageUp: 'su', KeyQ: 'ba', PageDown: 'ba' };

// juego: { J, cam, esc, lienzo, rutas, mundo, elegida(), ir(ruta), conducir(ruta, s), salir() }
export function crearDev(juego) {
  const { J, cam, esc, lienzo, rutas } = juego, V = { x: 0, z: 0, alto: 60, rumbo: 0, cab: -.5 }, pulsa = {};
  const foco = new THREE.Vector3(), dir = new THREE.Vector3(), giro = new THREE.Euler(0, 0, 0, 'YXZ'), p = {};
  let suelo = 0, cenital = false, paseo = null, elegido = null, reloj = 0, mover = false;

  const marca = new THREE.Group(); marca.visible = false; esc.add(marca);
  { const m = new THREE.MeshBasicMaterial({ color: 0xff2fa0 }), palo = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 6), m), bola = new THREE.Mesh(new THREE.SphereGeometry(.45, 12, 8), m); palo.position.y = 3; bola.position.y = 6; marca.add(palo, bola); }

  const caja = document.createElement('section'); caja.id = 'dev'; caja.hidden = true; caja.setAttribute('aria-label', 'Modo dev');
  caja.innerHTML = `<select aria-label="Ruta">${rutas.map((r, i) => `<option value="${i}">${r.nombre}</option>`).join('')}</select>
    <input type="range" min="0" step="5" aria-label="Punto de la ruta"><div class="sitios"></div>
    <div class="modos"><button data-a="cenital" aria-pressed="false">Desde arriba (T)</button><button data-a="paseo" aria-pressed="false">Recorrer (espacio)</button></div>
    <pre class="aqui"></pre><div class="punto" hidden><pre></pre><button data-a="copiar">Copiar punto</button></div>
    <button class="fuerte" data-a="conducir">Conducir desde aquí</button><button data-a="salir">Salir (F)</button>
    <p>WASD para moverte, Q y E para bajar y subir, Mayús para ir rápido. Arrastrar mira, la rueda acerca y un clic mide un punto.</p>`;
  document.body.append(caja);
  const $ = (s) => caja.querySelector(s), barra = $('input'), lista = $('select'), botonCenital = $('[data-a=cenital]'), botonPaseo = $('[data-a=paseo]');
  const entrar = document.createElement('button'); entrar.id = 'volar'; entrar.textContent = 'Ver la ruta volando (dev)'; entrar.onclick = () => juego.ir(juego.elegida()); document.getElementById('salir').after(entrar);

  // Punto de la ruta más próximo, a cualquier distancia. lat: metros a la derecha
  function enRuta(x, z) {
    const v = J.ruta.via; let m = 1e18, k = 0; for (let i = 0; i < v.n; i++) { const d = (x - v.x[i]) ** 2 + (z - v.z[i]) ** 2; if (d < m) { m = d; k = i; } }
    let s = k * v.paso; juego.mundo.punto(v, s, 0, p); s = tope(s + (x - p.x) * p.tx + (z - p.z) * p.tz, 0, v.largo); juego.mundo.punto(v, s, 0, p);
    return { s, lat: (z - p.z) * p.tx - (x - p.x) * p.tz };
  }
  const metros = (r, s) => `${((s - r.ini) / 1000).toFixed(2).replace('.', ',')} km`;
  const altura = (x, z) => Math.max(juego.mundo.altura(x, z), juego.mundo.nivelEn(x, z));
  // Dónde toca el suelo una mirada desde la cámara, o null si se va al cielo
  function toca(d) {
    const o = cam.position; let a = 0;
    for (let l = 1; l < HASTA; l += Math.max(1, l * .02)) {
      if (o.y + d.y * l < altura(o.x + d.x * l, o.z + d.z * l)) { let b = l; for (let i = 0; i < 12; i++) { const c = (a + b) / 2; if (o.y + d.y * c < altura(o.x + d.x * c, o.z + d.z * c)) b = c; else a = c; } return b; }
      a = l;
    }
    return null;
  }
  const poner = () => { cam.position.set(V.x, suelo + V.alto, V.z); cam.quaternion.setFromEuler(giro.set(V.cab, V.rumbo, 0)); cam.fov = 55; cam.near = tope(V.alto * .04, .3, 8); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.getWorldDirection(dir); };

  // Lleva la cámara a mirar el punto s de la ruta desde detrás (o desde arriba)
  function ira(s, { rumbo = null, lejos = 65, cab = -.5 } = {}) {
    const v = J.ruta.via, a = juego.mundo.punto(v, s); V.rumbo = cenital ? 0 : rumbo ?? Math.atan2(-a.tx, -a.tz); if (!cenital) V.cab = cab;
    const h = cenital ? 0 : Math.cos(V.cab) * lejos; V.x = a.x + Math.sin(V.rumbo) * h; V.z = a.z + Math.cos(V.rumbo) * h; suelo = altura(V.x, V.z);
    if (!cenital) V.alto = Math.max(MIN, a.y - suelo - Math.sin(V.cab) * lejos);
  }
  function pasear(on) {
    paseo = null; if (on) { const s = enRuta(foco.x, foco.z).s; juego.mundo.punto(J.ruta.via, s, 0, p); paseo = { s: s >= J.ruta.fin - 5 ? J.ruta.ini : Math.max(J.ruta.ini, s), rumbo: Math.atan2(-p.tx, -p.tz), giro: 0, cab: cenital ? -.5 : tope(V.cab, -1.3, -.2), lejos: tope(cam.position.distanceTo(foco), 25, 300) }; }
    botonPaseo.setAttribute('aria-pressed', !!paseo);
  }
  function verDesdeArriba(on) {
    if (on === cenital) return; const f = foco.clone(); cenital = on; botonCenital.setAttribute('aria-pressed', on);
    if (paseo) { if (on) { V.alto = Math.max(60, paseo.lejos); V.rumbo = 0; V.cab = -Math.PI / 2; } return; } // al volver, ira() recoloca la cámara
    if (on) { V.alto = Math.max(60, cam.position.distanceTo(f)); V.x = f.x; V.z = f.z; V.rumbo = 0; V.cab = -Math.PI / 2; } // norte arriba, como la ortofoto
    else { const l = V.alto; V.cab = -.6; V.z += Math.cos(V.cab) * l; V.alto = -Math.sin(V.cab) * l; }
    suelo = altura(V.x, V.z);
  }
  function acercar(k) {
    if (paseo) { paseo.lejos = tope(paseo.lejos * k, 12, 1500); if (cenital) V.alto = tope(V.alto * k, MIN, MAX); return; }
    const l = toca(dir); if (l && l < 3000) { const y = cam.position.y + dir.y * l * (1 - k); V.x += dir.x * l * (1 - k); V.z += dir.z * l * (1 - k); suelo = altura(V.x, V.z); V.alto = tope(y - suelo, MIN, MAX); } else V.alto = tope(V.alto * k, MIN, MAX);
  }

  // Clic: el primer objeto que toca (casa, muro, suelo). Los árboles son miles de copias y se saltan.
  const rayo = new THREE.Raycaster();
  function medir(px, py) {
    rayo.setFromCamera({ x: px / innerWidth * 2 - 1, y: 1 - py / innerHeight * 2 }, cam); rayo.far = HASTA;
    const l = toca(rayo.ray.direction), mallas = []; J.ruta.zona.escena.g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.visible) mallas.push(o); });
    const t = rayo.intersectObjects(mallas, false)[0], d = Math.min(l ?? Infinity, t?.distance ?? Infinity); if (d === Infinity) return;
    const q = rayo.ray.at(d, new THREE.Vector3()), r = enRuta(q.x, q.z); elegido = { x: q.x, y: q.y, z: q.z, ...r }; marca.position.copy(q); marca.visible = true;
    elegido.texto = `${J.ruta.id}: s ${num(r.s)}, lat ${num(r.lat)}, x ${num(q.x)}, z ${num(q.z)}, altitud ${num(q.y)}`;
    $('.punto').hidden = false; $('.punto pre').textContent = `Punto  s ${num(r.s)}  lat ${num(r.lat)}\nx ${num(q.x)}  z ${num(q.z)}\naltitud ${num(q.y)} m (${num(q.y - altura(q.x, q.z))} sobre el suelo)`; $('[data-a=copiar]').textContent = 'Copiar punto';
  }
  const olvidar = () => { elegido = null; marca.visible = false; $('.punto').hidden = true; };

  const vuela = () => J.estado === 'volar';
  const acciones = {
    cenital: () => verDesdeArriba(!cenital), paseo: () => pasear(!paseo), salir: () => juego.salir(),
    conducir: () => { const r = J.ruta; juego.conducir(r, tope(enRuta(foco.x, foco.z).s, r.ini, r.fin - 60)); },
    copiar: async (b) => { try { await navigator.clipboard.writeText(elegido.texto); b.textContent = 'Copiado'; } catch { b.textContent = 'No se ha podido copiar'; } },
  };
  caja.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (e.detail) b.blur(); if (b.dataset.s) { pasear(false); ira(+b.dataset.s); } else acciones[b.dataset.a]?.(b); });
  barra.addEventListener('input', () => { pasear(false); mover = true; ira(+barra.value); }); barra.addEventListener('change', () => { mover = false; barra.blur(); });
  lista.addEventListener('change', () => { lista.blur(); juego.ir(rutas[lista.value]); });
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyF' && !e.repeat) { if (vuela()) juego.salir(); else if (['menu', 'marcha', 'cuenta', 'pausa'].includes(J.estado)) juego.ir(J.estado === 'menu' ? juego.elegida() : J.ruta); return; }
    if (!vuela() || e.target.closest?.('#dev')) return;
    if (TECLAS[e.code]) { e.preventDefault(); pulsa[TECLAS[e.code]] = 1; if (paseo) pasear(false); }
    else if (e.code === 'KeyT' && !e.repeat) acciones.cenital(); else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) acciones.paseo(); }
    pulsa.ya = e.shiftKey;
  });
  addEventListener('keyup', (e) => { if (TECLAS[e.code]) pulsa[TECLAS[e.code]] = 0; pulsa.ya = e.shiftKey; }); addEventListener('blur', () => { for (const k in pulsa) pulsa[k] = 0; });
  let raton = null;
  lienzo.addEventListener('pointerdown', (e) => { if (vuela()) raton = { x: e.clientX, y: e.clientY, l: 0 }; });
  lienzo.addEventListener('pointermove', (e) => {
    if (!raton || !vuela()) return; const dx = e.clientX - raton.x, dy = e.clientY - raton.y; raton.x = e.clientX; raton.y = e.clientY; raton.l += Math.abs(dx) + Math.abs(dy); if (raton.l < 5) return;
    if (cenital) { if (paseo) pasear(false); const k = 2 * V.alto * Math.tan(cam.fov * Math.PI / 360) / innerHeight; V.x -= dx * k; V.z -= dy * k; }
    else if (paseo) { paseo.giro -= dx * .005; paseo.cab = tope(paseo.cab - dy * .004, -1.5, -.05); }
    else { V.rumbo += dx * .003; V.cab = tope(V.cab + dy * .003, -1.55, 1.2); }
  });
  lienzo.addEventListener('pointerup', (e) => { if (raton && raton.l < 5 && vuela()) medir(e.clientX, e.clientY); raton = null; }); lienzo.addEventListener('pointercancel', () => { raton = null; });
  lienzo.addEventListener('wheel', (e) => { if (vuela()) { e.preventDefault(); acercar(Math.exp(tope(e.deltaY, -240, 240) * .0012)); } }, { passive: false });

  // La dirección guarda dónde estás: al recargar (Vite lo hace con cada cambio) se vuelve al mismo sitio, y sirve de enlace
  const apuntar = (t) => { const u = new URL(location.href); if (t) u.searchParams.set('volar', t); else u.searchParams.delete('volar'); u.search = u.search.replaceAll('%2C', ','); if (u.href !== location.href) history.replaceState(null, '', u); };
  function sitios(r) {
    const l = (r.zona.detalle || []).filter(d => d.ruta === r.id && d.nombre).map(d => [d.nombre, Math.max(r.ini, d.tramo[0])]);
    if (!l.length) for (const [id, s, t] of r.zona.letreros) if (id === r.id) l.push([t, r.ini + s]);
    l.sort((a, b) => a[1] - b[1]); if (!l.length || l[0][1] > r.ini + 30) l.unshift(['Salida', r.ini]); l.push(['Meta', r.fin]);
    $('.sitios').innerHTML = l.map(([t, s]) => `<button data-s="${s}">${t}</button>`).join('');
  }

  return {
    foco, get sombra() { return tope(Math.ceil(cam.position.distanceTo(foco) / 90) * 90, 90, 270); },
    // Lo pedido en la dirección: ?volar, ?volar=lomba, ?volar=lomba,3400 o el sitio exacto que apunta el propio modo
    pedido() { const t = new URLSearchParams(location.search).get('volar'); if (t === null) return null; const [id, ...n] = t.split(','), l = n.map(Number); return { ruta: rutas.find(r => r.id === id) || rutas[0], en: l.length && l.every(Number.isFinite) ? l : null }; },
    abrir(en) {
      const r = J.ruta; pasear(false); olvidar(); if (cenital) { cenital = false; botonCenital.setAttribute('aria-pressed', false); } for (const k in pulsa) pulsa[k] = 0; raton = null; mover = false;
      lista.value = rutas.indexOf(r); barra.min = Math.ceil(r.ini / 5) * 5; barra.max = r.fin; sitios(r);
      if (en?.length === 5) { [V.x, V.z, V.alto, V.rumbo, V.cab] = en; if (V.cab < -1.56) { cenital = true; botonCenital.setAttribute('aria-pressed', true); V.cab = -Math.PI / 2; } suelo = altura(V.x, V.z); } else ira(en?.[0] ?? r.ini);
      poner(); reloj = 0;
    },
    mostrar(v) { caja.hidden = !v; if (!v) { marca.visible = false; } },
    cerrar() { apuntar(null); },
    mover(dt) {
      if (paseo) {
        paseo.s += (pulsa.ya ? 110 : 32) * dt; if (paseo.s >= J.ruta.fin) { paseo.s = J.ruta.fin; }
        juego.mundo.punto(J.ruta.via, paseo.s, 0, p); paseo.rumbo += ang(Math.atan2(-p.tx, -p.tz) - paseo.rumbo) * (1 - Math.exp(-dt * 1.6));
        const antes = suelo; ira(paseo.s, { rumbo: paseo.rumbo + paseo.giro, lejos: paseo.lejos, cab: paseo.cab }); if (cenital) suelo = antes + (suelo - antes) * (1 - Math.exp(-dt * 3));
        if (paseo.s >= J.ruta.fin) pasear(false);
      } else {
        const v = tope(V.alto * 1.1, 9, 500) * (pulsa.ya ? 4 : 1) * dt, ad = (pulsa.ad || 0) - (pulsa.at || 0), la = (pulsa.de || 0) - (pulsa.iz || 0), s = Math.sin(V.rumbo), c = Math.cos(V.rumbo);
        V.x += (-s * ad + c * la) * v; V.z += (-c * ad - s * la) * v; V.alto = tope(V.alto * Math.exp(((pulsa.su || 0) - (pulsa.ba || 0)) * dt * (pulsa.ya ? 2.4 : 1.1)), MIN, MAX);
        const m = juego.mundo.medio - 60; V.x = tope(V.x, -m, m); V.z = tope(V.z, -m, m); suelo += (altura(V.x, V.z) - suelo) * (1 - Math.exp(-dt * 6)); // sigue el relieve
      }
      poner(); if (cam.position.y < altura(V.x, V.z) + 1.5) { cam.position.y = altura(V.x, V.z) + 1.5; cam.updateMatrixWorld(); }
      // El detalle se carga donde se mira; si se mira al horizonte, un poco por delante
      const l = toca(dir), lim = Math.max(80, V.alto * 2.5), h = Math.hypot(dir.x, dir.z), k = l && l * h < lim ? l : lim / Math.max(.2, h);
      foco.set(cam.position.x + dir.x * k, 0, cam.position.z + dir.z * k); foco.y = altura(foco.x, foco.z);
      if ((reloj -= dt) > 0) return; reloj = .25;
      const r = enRuta(foco.x, foco.z); if (!mover) barra.value = r.s;
      $('.aqui').textContent = `${metros(J.ruta, r.s)}  s ${num(r.s, 0)}  lat ${num(r.lat, 0)}\nx ${num(foco.x, 0)}  z ${num(foco.z, 0)}\naltitud ${num(foco.y)} m, vuelo a ${num(V.alto, 0)} m`;
      apuntar([J.ruta.id, ...[V.x, V.z, V.alto].map(n => +n.toFixed(1)), ...[ang(V.rumbo), V.cab].map(n => +n.toFixed(3))].join(','));
    },
  };
}
