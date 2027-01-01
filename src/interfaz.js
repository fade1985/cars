// Menú con el mapa, perfiles de altitud y marcadores en marcha.
import { sombrear } from './mapa.js';
import { crearCuadroSamurai } from './samurai.js';
import { crearCuadroCivic } from './pantallas.js';
const $ = (i) => document.getElementById(i);
export const km = (m) => (m / 1000).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const crono = (t) => { const d = Math.floor(t * 10 + 1e-6), m = Math.floor(d / 600); return `${m}:${String(Math.floor(d % 600 / 10)).padStart(2, '0')},${d % 10}`; };
const traza = (r, tol = 8) => { const v = r.via, l = []; for (let i = Math.round(r.ini / v.paso); i < r.fin / v.paso; i += tol * v.cada) l.push(`${v.x[i].toFixed(0)} ${v.z[i].toFixed(0)}`); return 'M' + l.join('L'); };
const alturas = (r, n = 120) => Array.from({ length: n + 1 }, (_, i) => r.via.y[Math.min(r.via.n - 1, Math.round((r.ini + (r.fin - r.ini) * i / n) / r.via.paso))]);

// Tiempo que hace: 'seca' (despejado), 'ocaso' (atardecer) o 'nevada'. Solo cambia lo que se ve, no el agarre
export const estacion = {
  get modo() { try { const v = localStorage.getItem('sanabria.estacion'); return ['ocaso', 'nevada'].includes(v) ? v : 'seca'; } catch { return this.m || 'seca'; } },
  set modo(v) { this.m = v; try { localStorage.setItem('sanabria.estacion', v); } catch {} },
};
const clave = (id) => 'sanabria.mejor.' + id + '.yo';
const TACTIL = matchMedia('(pointer: coarse)').matches;
const AYUDA = TACTIL
  ? 'Desliza el pulgar izquierdo por la banda para girar: cuanto más lejos del centro, más gira. A la derecha, gas, freno y freno de mano. La señal junto al coche te dice a cuánto pasar la curva. Arriba, los botones cambian la vista y te devuelven a la carretera. Arrastra el paisaje para girar la cámara.'
  : 'Flechas o WASD para conducir, espacio para el freno de mano. La señal junto al coche te dice a cuánto pasar la curva. R te devuelve a la carretera, C cambia la vista y arrastrar la gira. También funciona con mando.';
export const marcas = {
  leer(id) { try { return +localStorage.getItem(clave(id)) || 0; } catch { return 0; } },
  poner(id, t) { try { localStorage.setItem(clave(id), t); } catch {} },
};

// Menú: el mapa a toda pantalla y, abajo, el perfil de la ruta elegida, que hace de suelo para los mandos
export function crearMenu(zonas, conducir, alPerfil = () => {}, alCielo = () => {}) { // alPerfil: quien va subido al perfil se entera de cada cambio; alCielo: al elegir otro tiempo
  const todas = zonas.flatMap(z => z.mundo.rutas), rutas = todas.filter(r => !r.pronto), svg = $('mapa'), perfil = $('perfil'), estrecho = matchMedia('(max-width: 760px) and (min-height: 521px), (max-width: 1100px) and (orientation: portrait)'), quieto = matchMedia('(prefers-reduced-motion: reduce)');
  let sel = 0, zona = null, forma = null, anima = 0, guia = null;
  svg.innerHTML = '<g class="base"></g><g class="viva"></g>'; const [base, viva] = svg.children;
  // Fondo de la zona: relieve, curvas, agua, carreteras y nombres. Solo cambia al pasar de una zona a otra
  function pintarZona(z) {
    zona = z; const { mundo, mapa, rotulos } = z, M = mundo.medio, orilla = [260, 170, 95, 40].map(d => `<path class="onda" d="${mapa.lago}" stroke-width="${2 * d + 9}"/><path class="hondo" d="${mapa.lago}" stroke-width="${2 * d - 9}"/>`).join('');
    base.innerHTML = `<image x="${-M}" y="${-M}" width="${2 * M}" height="${2 * M}" preserveAspectRatio="none"/><path class="fina" d="${mapa.curvas.finas}"/><path class="maestra" d="${mapa.curvas.maestras}"/>`
      + (mapa.rios ? mapa.rios.map(d => `<path class="rio" d="${d}"/>`).join('') : `<clipPath id="cLago"><path d="${mapa.lago}"/></clipPath><path class="lago" d="${mapa.lago}"/><g clip-path="url(#cLago)">${orilla}</g>`)
      + mundo.vias.map(v => `<path class="otra" d="${traza({ via: v, ini: 0, fin: v.largo })}"/>`).join('') + rotulos.map(([t, x, y, k, c = '']) => `<text class="${c}" x="${x}" y="${y}" text-anchor="${k}">${t}</text>`).join('');
    if (z.fondo) return; // la foto la pone encajar
    z.sombra ??= sombrear(z).catch((e) => { console.warn(e); return ''; }); z.sombra.then((u) => { if (u && zona === z) base.firstElementChild.setAttribute('href', u); });
  }
  // --u: metros de mapa por píxel, para que letras y trazos midan lo mismo en cualquier pantalla
  function encajar() {
    if (zona.fondo) { const [f, x0, z0, x1, z1] = zona.fondo[+estrecho.matches], url = `./datos/${zona.dir}${f}`, e = base.firstElementChild; if (e.getAttribute('href') !== url) for (const [k, v] of Object.entries({ x: x0, y: z0, width: x1 - x0, height: z1 - z0, href: url })) e.setAttribute(k, v); }
    let v = zona.vista[+estrecho.matches], [, , w, h] = v.split(' ').map(Number), W = svg.clientWidth || 1, H = svg.clientHeight || 1;
    const franja = estrecho.matches && W / H > w / h * 1.12; // en un móvil bajo el mapa es una franja: se centra en la ruta para que se vea entera
    const mudo = franja && H < 112; svg.classList.toggle('mudo', mudo); // tan bajo no caben los nombres: solo la ruta, más grande
    if (franja) {
      const p = Array.from({ length: 41 }, (_, i) => punto(rutas[sel], i / 40)).map(({ x, z }) => [x, z]), [x0, x1, z0, z1] = [0, 0, 1, 1].map((c, i) => Math[i % 2 ? 'max' : 'min'](...p.map(q => q[c])));
      const u = Math.max((x1 - x0) / (W - 90), (z1 - z0) / (H - (mudo ? 30 : 56))); w = W * u; h = H * u; v = `${(x0 + x1 - w) / 2} ${(z0 + z1 - h) / 2} ${w} ${h}`;
    }
    svg.setAttribute('viewBox', v); svg.setAttribute('preserveAspectRatio', 'xMaxYMid slice'); svg.style.setProperty('--u', Math.min(w / W, h / H));
  }
  const punto = (r, f) => r.zona.mundo.punto(r.via, r.ini + (r.fin - r.ini) * f);
  function pintarRuta(r) {
    const d = traza(r, 3), a = punto(r, 0), b = punto(r, 1);
    viva.innerHTML = `<path class="funda" d="${d}" pathLength="1"/><path class="ruta" d="${d}" pathLength="1"/><circle class="ini" cx="${a.x}" cy="${a.z}"/><circle class="fin" cx="${b.x}" cy="${b.z}"/><circle class="guia" visibility="hidden"/>`;
  }
  // Perfil: todas las rutas a una escala parecida, para que se vea cuál sube de verdad
  const N = 160, medidas = () => { const W = perfil.clientWidth || 340, H = perfil.clientHeight || 120, m = parseFloat(getComputedStyle($('mandos')).paddingLeft) || 0; return { W, H, x: (f) => m + (W - 2 * m) * f, m }; };
  const alzado = (r) => { const h = alturas(r, N), mi = Math.min(...h), ma = Math.max(...h), e = Math.max(150, ma - mi); return h.map(v => (v - mi) / e); };
  function pintarPerfil(r) {
    const { W, H, x } = medidas(), y = (v) => H - 14 - v * (H - 14 - (estrecho.matches ? H * .62 : Math.min(38, H * .42))), l = forma.map((v, i) => `${x(i / N).toFixed(1)} ${y(v).toFixed(1)}`).join('L'), L = (r.fin - r.ini) / 1000, p0 = punto(r, 0).y, p1 = punto(r, 1).y;
    let h = `<path class="a" d="M0 ${H + 1}V${y(forma[0]).toFixed(1)}L${l}L${W} ${y(forma[N]).toFixed(1)}V${H + 1}Z"/><path class="l" d="M${l}"/>`;
    for (let k = 1; k < L; k++) { const i = k / L * N, v = forma[Math.round(i)]; h += `<path class="k" d="M${x(k / L).toFixed(1)} ${(y(v) + 5).toFixed(1)}v7"/>`; }
    perfil.setAttribute('viewBox', `0 0 ${W} ${H}`);
    perfil.innerHTML = h + `<text x="${x(0)}" y="${(y(forma[0]) - 11).toFixed(1)}">${metros(p0)}</text><text x="${x(1)}" y="${(y(forma[N]) - 11).toFixed(1)}" text-anchor="end">${metros(p1)}</text><g class="cursor" visibility="hidden"><path/><circle r="5"/><text text-anchor="middle"></text></g>`;
    guia = { x, y, H, W }; alPerfil(guia, forma);
  }
  const metros = (v) => Math.round(v).toLocaleString('es-ES') + ' m';
  // Al pasar por el perfil, el mismo punto se señala en el mapa
  function senalar(e) {
    const c = perfil.querySelector('.cursor'), m = viva.querySelector('.guia'); if (!c || !guia) return; const r = rutas[sel], x0 = guia.x(0), x1 = guia.x(1), px = e ? e.clientX - perfil.getBoundingClientRect().left : -1, f = (px - x0) / (x1 - x0), on = e && !anima && f >= 0 && f <= 1;
    c.setAttribute('visibility', on ? 'visible' : 'hidden'); m.setAttribute('visibility', on ? 'visible' : 'hidden'); perfil.classList.toggle('midiendo', !!on); if (!on) return;
    const p = punto(r, f), i = f * N, k = Math.min(N - 1, Math.floor(i)), y = guia.y(forma[k] + (forma[k + 1] - forma[k]) * (i - k)); m.setAttribute('cx', p.x); m.setAttribute('cy', p.z);
    c.children[0].setAttribute('d', `M${px} ${y}V${guia.H}`); c.children[1].setAttribute('cx', px); c.children[1].setAttribute('cy', y); const t = c.children[2]; t.textContent = `km ${km((r.fin - r.ini) * f)}, ${metros(p.y)}`; t.setAttribute('x', Math.min(guia.W - 70, Math.max(70, px))); t.setAttribute('y', y - 14);
  }
  perfil.addEventListener('pointermove', senalar); perfil.addEventListener('pointerdown', senalar); perfil.addEventListener('pointerleave', () => senalar(null));
  function moldear(r) { // el terreno pasa de la forma de una ruta a la de otra
    const a = forma, b = alzado(r); cancelAnimationFrame(anima); anima = 0; if (!a || quieto.matches) { forma = b; pintarPerfil(r); return; }
    const t0 = performance.now(), paso = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 420)), s = 1 - (1 - k) ** 3; forma = b.map((v, i) => a[i] + (v - a[i]) * s); anima = k < 1 ? requestAnimationFrame(paso) : 0; pintarPerfil(r); }; anima = requestAnimationFrame(paso);
  }
  function textos() {
    const r = rutas[sel], m = marcas.leer(r.id), e = document.createElement('b'); e.textContent = r.ref; $('datos').replaceChildren(e, ` Desde ${r.desde} hasta ${r.hasta}. Sube ${r.sube} m y baja ${r.baja} m.` + (m ? ` Tu mejor tiempo: ${crono(m)}.` : ''));
    [...$('postes').children].forEach((e, i) => { e.setAttribute('aria-checked', i === sel); e.tabIndex = i === sel ? 0 : -1; });
  }
  const pintar = () => { const r = rutas[sel]; if (zona !== r.zona) pintarZona(r.zona); encajar(); pintarRuta(r); textos(); moldear(r); };
  const escoger = (i) => { if (i === sel) return; sel = i; pintar(); };
  rutas.forEach((r, i) => { const b = document.createElement('button'); b.className = 'destino'; b.setAttribute('role', 'radio'); b.innerHTML = `<b>${r.nombre}</b><em>${km(r.fin - r.ini)} km</em>`; b.onclick = () => escoger(i); $('postes').append(b); });
  for (const r of todas) if (r.pronto) { const b = document.createElement('button'); b.className = 'destino'; b.disabled = true; b.setAttribute('role', 'radio'); b.innerHTML = `<b>${r.nombre}</b><em>Próximamente</em>`; $('postes').append(b); } // detrás de las abiertas
  $('postes').addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); escoger((sel + d + rutas.length) % rutas.length); $('postes').children[sel].focus(); });
  const cielos = [...$('estacion').querySelectorAll('button')], marcar = (v) => { for (const b of cielos) { const on = b.dataset.v === v; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; } }, hacer = (v) => { estacion.modo = v; marcar(v); };
  for (const b of cielos) { b.onclick = () => { hacer(b.dataset.v); alCielo(b.dataset.v); }; b.addEventListener('keydown', (e) => { if (!/^Arrow/.test(e.key)) return; e.preventDefault(); const o = cielos[(cielos.indexOf(b) + (/Right|Down/.test(e.key) ? 1 : cielos.length - 1)) % cielos.length]; o.focus(); o.click(); }); } hacer(estacion.modo); $('teclas').textContent = AYUDA;
  $('salir').onclick = () => conducir(rutas[sel]);
  const plegar = (menos) => { for (const d of $('ayuda').children) if (d !== menos) d.open = false; };
  $('menu').addEventListener('click', (e) => plegar(e.target.closest('#ayuda details'))); $('ayuda').addEventListener('keydown', (e) => { if (e.key === 'Escape') { const d = e.target.closest('details'); plegar(); d?.firstElementChild.focus(); } });
  addEventListener('resize', () => { if ($('menu').hidden) return; encajar(); if (!anima) pintarPerfil(rutas[sel]); });
  return { get ruta() { return rutas[sel]; }, get cielo() { return estacion.modo; },
    enSala(s) { marcar(s ? s.cielo : estacion.modo); const i = s ? rutas.findIndex(r => r.id === s.ruta) : -1; if (i >= 0) escoger(i); }, // en una sala la ruta y el tiempo son los mismos para todos
    mostrar(v) { const antes = !$('menu').hidden && zona; $('menu').hidden = !v; if (v && !antes) pintar(); } };
}

// Cuadro del Ford Orion, con las posiciones y los ángulos medidos sobre una foto del original (0° arriba).
// En pantalla táctil sale recortado a las dos esferas grandes y con la velocidad también en cifras.
const KM = 'sanabria.km', KM0 = 19210; // el cuentakilómetros arranca donde el de la foto y sigue entre partidas
const cambia = (e, k, v) => { if (e.getAttribute(k) !== v) e.setAttribute(k, v); }; // escribir lo mismo también obliga a repintar
function crearCuadro() {
  const corto = document.documentElement.classList.contains('tactil'), X = corto ? 336 : 490, W = X - 8;
  const en = (cx, cy, r, a) => { a = (a - 90) * Math.PI / 180; return `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`; };
  const raya = (c, cx, cy, r0, r1, a) => `<path class="${c}" d="M${en(cx, cy, r0, a)}L${en(cx, cy, r1, a)}"/>`;
  const sector = (c, cx, cy, r0, r1, a0, a1) => `<path class="${c}" d="M${en(cx, cy, r1, a0)}A${r1} ${r1} 0 0 ${+(a1 > a0)} ${en(cx, cy, r1, a1)}L${en(cx, cy, r0, a1)}A${r0} ${r0} 0 0 ${+(a1 < a0)} ${en(cx, cy, r0, a0)}Z"/>`;
  const escala = (cx, cy, r, rt, ini, fin, cada, ang) => { let h = ''; for (let v = ini; v <= fin; v += cada / 4) { const g = v % cada === 0; h += raya(g ? 'g' : v % (cada / 2) ? 'p' : 'm', cx, cy, r, r - (g ? 7 : 5), ang(v)); if (g) { const [x, y] = en(cx, cy, rt, ang(v)).split(' '); h += `<text x="${x}" y="${(+y + 3.6).toFixed(1)}">${v}</text>`; } } return h; };
  const aguja = (id, cx, cy, l, cola) => `<circle class="eje" cx="${cx}" cy="${cy}" r="${l > 40 ? 12 : 10}"/><g id="${id}"><path class="sombra" d="M${cx - 1} ${cy + cola + 2}L${cx + 1.6} ${cy - l + 2}H${cx + 2.6}L${cx + 4} ${cy + cola + 2}Z"/><path class="aguja" d="M${cx - 1.9} ${cy + cola}L${cx - .5} ${cy - l}H${cx + .5}L${cx + 1.9} ${cy + cola}Z"/></g>`;
  const tambor = (id, x, y, n) => Array.from({ length: n }, (_, i) => `<rect class="tambor" x="${x + i * 8.4}" y="${y}" width="7.8" height="11.5" rx="1"/>`).join('') + `<text id="${id}" class="cifras" y="${y + 9.2}"></text>`;
  const aRpm = (v) => -125 + 25.6 * v, aVel = (v) => Math.max(-121, -108 + .89 * (v - 20)), aGas = (v) => -132 + 87 * v, aTemp = (v) => 129 - 71 * v;
  const caja = `M10 150Q11 134 32 131Q${8 + W / 2} 113 ${X - 24} 131Q${X - 3} 134 ${X - 2} 150L${X} 298Q${X} 315 ${X - 18} 316H${X - 78}Q${X - 92} 316 ${X - 104} 311T${X - 128} 306H146Q134 306 122 311T96 316H26Q8 315 8 298Z`;
  const c = $('cuadro'); c.setAttribute('viewBox', `6 118 ${W + 4} 200`); c.setAttribute('class', corto ? 'orion corto' : 'orion');
  c.innerHTML = `<defs><linearGradient id="cFondo" x2="0" y2="1"><stop stop-color="#1b191c"/><stop offset=".1" stop-color="#423e43"/><stop offset=".7" stop-color="#343135"/><stop offset="1" stop-color="#242225"/></linearGradient><radialGradient id="cCara" cy=".45" r=".62"><stop stop-color="#566062"/><stop offset="1" stop-color="#434b4d"/></radialGradient>
    <pattern id="cRojo" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.2" height="2.2" fill="#c8362f"/><rect width=".5" height="2.2" fill="#eb8078"/></pattern><clipPath id="cCaja"><path d="${caja}"/></clipPath></defs>
    <path class="caja" d="${caja}"/><g clip-path="url(#cCaja)"><path class="bajo" d="M84 303L103 286Q106 283 111 283H${X - 8}V300H84Z"/><path class="negro" d="M6 312Q70 308 110 298T200 289H${X - 90}Q${X - 40} 290 ${X + 4} 300V320H6Z"/></g>
    <path class="cara" d="M${en(97, 240, 72, -134)}A72 72 0 1 1 ${en(97, 240, 72, 48)}Q156 196 156 202Q153 232 157 258Q157 262 153 262H114Q109 262 105 265L67 294Q60 299 54 296Z"/><path class="cara" d="M180 263Q176 263 ${en(243.5, 222, 80, -119)}A80 80 0 1 1 ${en(243.5, 222, 80, 119)}Q311 263 307 263Z"/>
    <circle class="testigo" cx="159" cy="160" r="10.5"/><circle class="testigo" cx="328" cy="162" r="10.5" ${corto ? 'visibility="hidden"' : ''}/><text id="marcha" x="159" y="165">1</text>`
    + sector('rojo', 97, 240, 48, 55, aRpm(6.5), aRpm(6.95)) + escala(97, 240, 55, 62, 0, 7, 1, aRpm) + '<text class="ud" x="136" y="253">x1000</text>' + aguja('aRpm', 97, 240, 52, 17)
    + escala(243.5, 222, 55, 66.5, 20, 245, 20, aVel) + '<text class="ud kmh" x="243.5" y="203">km/h</text>'
    + (corto ? '<text id="vel" x="283" y="257">0</text>' : tambor('total', 265, 231, 5) + '<text class="ud" x="299" y="256">km</text>' + tambor('parcial', 265, 268.5, 4) + '<path class="negro" d="M238.5 248H246.5L248 276H237Z"/><circle class="pomo" cx="242.5" cy="278" r="7"/><circle class="hueco" cx="242.5" cy="278" r="3.4"/>') + aguja('aVel', 243.5, 222, 48, 18)
    + (corto ? '' : `<circle class="cara" cx="371" cy="229" r="31.5"/><circle class="cara" cx="449" cy="230" r="32.5"/>` + sector('rojo', 386, 230, 31, 38, aGas(0), aGas(.1)) + [.25, .5, .75, 1].map(v => raya(v % .5 ? 'p' : 'g', 386, 230, 38, 31, aGas(v))).join('')
      + '<path class="icono" d="M383.5 217V206.5H390V217M382 217.5H391.5M384.8 208.3H388.7V211H384.8ZM390 212H391.6V215.3Q393 216.8 394 215V209L391.8 207"/>' + aguja('aGas', 386, 230, 27, 14)
      + sector('rojo', 432, 229, 34, 41, aTemp(1), aTemp(.88)) + sector('frio', 432, 229, 34, 41, aTemp(.1), aTemp(0)) + sector('banda', 432, 229, 34, 41, aTemp(.88), aTemp(.1)) + `<path id="cArco" d="M${en(432, 229, 36, aTemp(.86))}A36 36 0 0 1 ${en(432, 229, 36, aTemp(.12))}"/><text class="normal"><textPath href="#cArco" startOffset="50%">NORMAL</textPath></text>`
      + '<path class="icono" d="M433 214V205M434 207H437M434 210H437M425.5 214.5Q427 213 428.5 214.5T431 214.5M435.5 214.5Q437 213 438.5 214.5T441 214.5M425.5 218.5Q427.5 217 429.5 218.5T433.5 218.5T437.5 218.5T441 218.5"/><circle class="bulbo" cx="433" cy="213.6" r="2"/>' + aguja('aTemp', 432, 229, 34, 9));
  const cifras = (id, x, n) => $(id)?.setAttribute('x', Array.from({ length: n }, (_, i) => (x + 3.9 + i * 8.4).toFixed(1)).join(' ')); cifras('total', 265, 5); cifras('parcial', 265, 4);
  const gira = (id, cx, cy, a) => cambia($(id), 'transform', `rotate(${(corto ? Math.round(a * 2) / 2 : a).toFixed(1)} ${cx} ${cy})`);
  let km = 0, sAnt = 0, tAnt = 0, temp = .05, ultP = -1; try { km = +localStorage.getItem(KM) || 0; } catch {}
  return {
    empezar(s) { sAnt = s; tAnt = 0; ultP = -1; },
    // s y t: metros y segundos de ruta; m: metros desde la salida
    poner(rpm, kmh, s, t, m) {
      gira('aRpm', 97, 240, aRpm(Math.min(7.1, rpm / 1000))); gira('aVel', 243.5, 222, aVel(Math.min(245, kmh))); if (corto) return;
      km += Math.max(0, s - sAnt) / 1000; sAnt = s; temp += (.5 - temp) * Math.min(1, Math.max(0, t - tAnt) / 45); tAnt = t;
      const P = Math.floor(Math.max(0, m) / 100); if (P === ultP) { gira('aTemp', 432, 229, aTemp(temp)); return; }
      ultP = P; const p = String(P % 10000).padStart(4, '0'); $('parcial').innerHTML = `${p.slice(0, 3)}<tspan>${p[3]}</tspan>`; $('total').textContent = String(Math.floor(KM0 + km) % 100000).padStart(5, '0');
      gira('aGas', 386, 230, aGas(1 - (KM0 + km) * .08 % 45 / 55)); gira('aTemp', 432, 229, aTemp(temp)); // 8 l/100 km, depósito de 55 l; reposta al gastar 45
      try { localStorage.setItem(KM, km.toFixed(2)); } catch {}
    },
  };
}
const CUADROS = { orion: crearCuadro, samurai: () => crearCuadroSamurai(cambia), civic: () => crearCuadroCivic(cambia) };
export function crearHud() {
  let cuadro, puesto, ruta, perfil, ultV = -1, ultT = '', ultM = '', ultD = '', ultS = '', gl = 0, gt = 0;
  return {
    ruta(r, tipo = 'orion', desde = r.ini) { // `tipo`: el cuadro del coche, de `cuadro` en modelos.js; `desde`: dónde arranca, para no contar lo que no se ha recorrido
      if (tipo !== puesto) { puesto = tipo; cuadro = CUADROS[tipo](); ultV = -1; ultM = ''; } cuadro.empezar(desde); ruta = r; const h = alturas(r, 80), mi = Math.min(...h), ma = Math.max(...h), l = perfil = h.map((v, i) => [i / 80 * 100, 36 - (v - mi) / Math.max(80, ma - mi) * 26]);
      const d = 'M0 44L' + l.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'L100 44Z', a = $('avance'); a.setAttribute('viewBox', '0 0 100 46'); a.setAttribute('preserveAspectRatio', 'none');
      a.innerHTML = `<defs><clipPath id="rec"><rect x="0" y="0" width="0" height="46"/></clipPath></defs><path class="f" d="${d}"/><path class="h" d="${d}" clip-path="url(#rec)"/>`;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let s = r.ini; s < r.fin; s += 20) { const p = r.zona.mundo.punto(r.via, s); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
      const L = Math.max(x1 - x0, z1 - z0), t = traza(r, 3); $('mini').setAttribute('viewBox', `${(x0 + x1 - L) / 2} ${(z0 + z1 - L) / 2} ${L} ${L}`);
      $('mini').innerHTML = `<path class="f" d="${t}"/><path class="l" d="${t}"/><g></g><circle r="${L * .035}" stroke-width="${L * .012}"/>`;
      const m = marcas.leer(r.id); $('record').textContent = m ? `Mejor ${crono(m)}` : ''; ultT = '';
    },
    actualizar(f, s, t, vista) {
      const v = Math.round(Math.abs(f.velocidad) * 3.6), T = crono(t), M = f.velocidad < -.5 ? 'R' : String(f.marcha + 1);
      if (v !== ultV) { ultV = v; if ($('vel')) $('vel').textContent = v; } if (T !== ultT) $('tiempo').textContent = ultT = T; if (M !== ultM) $('marcha').textContent = ultM = M;
      cuadro.poner(f.rpm, Math.abs(f.velocidad) * 3.6, s, t, s - ruta.ini, f.mano, f.gas);
      gl += (f.axLargo / 9.81 - gl) * .15; gt += (-f.velocidad * f.giro / 9.81 - gt) * .15; const g = Math.hypot(gl, gt), q = 40 / Math.max(1.1, g);
      cambia($('bola'), 'transform', `translate(${(-gt * q).toFixed(1)} ${(gl * q).toFixed(1)})`); $('fuerza').classList.toggle('limite', Math.abs(gt) > .62); const G = g.toFixed(1).replace('.', ',') + ' g'; if ($('ge').textContent !== G) $('ge').textContent = G;
      const D = `${ruta.ref}, km ${km(Math.max(0, s - ruta.ini))}. ${vista}`; if (D !== ultD) $('donde').textContent = ultD = D;
      cambia($('rec').firstElementChild, 'width', Math.max(0, Math.min(100, (s - ruta.ini) / (ruta.fin - ruta.ini) * 100)).toFixed(1));
      const c = $('mini').lastElementChild; cambia(c, 'cx', f.x.toFixed(0)); cambia(c, 'cy', f.z.toFixed(0));
    },
    // Con amigos: el puesto, en el sitio del mejor tiempo, y los demás en el mapa pequeño. l: [{ x, z, color }]
    puesto(t) { $('crono').classList.toggle('puesto', !!t); if (t && $('record').textContent !== t) $('record').textContent = t; },
    rivales(l) {
      const g = $('mini').querySelector('g'); if (!g) return; const propio = $('mini').lastElementChild; while (g.children.length > l.length) g.lastElementChild.remove();
      l.forEach((r, i) => { const c = g.children[i] || g.appendChild(propio.cloneNode()); cambia(c, 'cx', r.x.toFixed(0)); cambia(c, 'cy', r.z.toFixed(0)); if (c.style.fill !== r.color) c.style.fill = r.color; });
    },
    // señal de velocidad junto al coche cuando toca frenar
    senal(a, x, y) {
      const e = $('senal'); e.hidden = !a; if (!a) { ultS = ''; return; }
      const S = a.kmh + '/' + a.lado; if (S !== ultS) { ultS = S; e.firstElementChild.textContent = a.kmh; e.classList.toggle('izq', a.lado < 0); }
      e.classList.toggle('urge', a.urge); e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    },
    aviso(t) { if ($('aviso').textContent !== t) $('aviso').textContent = t; },
    mostrar(v) { $('hud').hidden = !v; },
  };
}
export function cartel(titulo, texto, botones) {
  const c = $('cartel'); if (!titulo) { c.hidden = true; return; }
  c.querySelector('h2').textContent = titulo; c.querySelector('p').textContent = texto; const b = c.querySelector('.botones'); b.replaceChildren(...botones.map(([t, f]) => { const e = document.createElement('button'); e.textContent = t; e.onclick = () => { c.hidden = true; f(); }; return e; })); c.hidden = false; b.firstElementChild.focus();
}
export function carga(p, t) { const c = $('carga'); c.hidden = p >= 1; c.lastElementChild.firstElementChild.style.transform = `scaleX(${p})`; if (t) c.firstElementChild.textContent = t; }
