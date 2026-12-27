// Menú con el mapa, perfiles de altitud y marcadores en marcha.
const $ = (i) => document.getElementById(i);
export const km = (m) => (m / 1000).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const crono = (t) => { const d = Math.floor(t * 10 + 1e-6), m = Math.floor(d / 600); return `${m}:${String(Math.floor(d % 600 / 10)).padStart(2, '0')},${d % 10}`; };
const traza = (r, tol = 8) => { const v = r.via, l = []; for (let i = Math.round(r.ini / v.paso); i < r.fin / v.paso; i += tol) l.push(`${v.x[i].toFixed(0)} ${v.z[i].toFixed(0)}`); return 'M' + l.join('L'); };
const alturas = (r, n = 120) => Array.from({ length: n + 1 }, (_, i) => r.via.y[Math.min(r.via.n - 1, Math.round((r.ini + (r.fin - r.ini) * i / n) / r.via.paso))]);

// Quién gira: 'yo' o 'piloto'. Cada modo guarda sus propios tiempos.
export const volante = {
  get modo() { try { return localStorage.getItem('sanabria.volante') === 'piloto' ? 'piloto' : 'yo'; } catch { return this.m || 'yo'; } },
  set modo(v) { this.m = v; try { localStorage.setItem('sanabria.volante', v); } catch {} },
};
const clave = (id) => 'sanabria.mejor.' + id + (volante.modo === 'piloto' ? '.piloto' : '.yo');
const AYUDA = {
  yo: 'Flechas o WASD para conducir, espacio para el freno de mano. La señal junto al coche te dice a cuánto pasar la curva. R te devuelve a la carretera, C cambia la vista y arrastrar la gira. También funciona con mando.',
  piloto: 'El piloto gira y tú pones la velocidad: flecha arriba acelera, flecha abajo frena. Si entras pasado en una curva, te sales. C cambia la vista y arrastrar la gira. También funciona con mando.',
};
export const marcas = {
  leer(id) { try { return +localStorage.getItem(clave(id)) || 0; } catch { return 0; } },
  poner(id, t) { try { localStorage.setItem(clave(id), t); } catch {} },
};

export function crearMenu(mundo, mapa, conducir) {
  let sel = 0; const svg = $('mapa'), ancha = matchMedia('(max-width: 760px)');
  const PUEBLOS = [['San Martín de Castañeda', 520, -1150, 'start'], ['Ribadelago', -1500, 1740, 'middle'], ['Vigo', 2950, -950, 'start'], ['Alto de los Peces', 860, -2010, 'start']];
  const pintar = () => {
    const r = mundo.rutas[sel], a = mundo.punto(r.via, r.ini), b = mundo.punto(r.via, r.fin), sx = a.x, sz = a.z; mundo.punto(r.via, r.fin, 0, b);
    svg.setAttribute('viewBox', ancha.matches ? '-2650 -2300 6500 4300' : '-6300 -2950 10250 5700'); svg.setAttribute('preserveAspectRatio', ancha.matches ? 'xMidYMid meet' : 'xMaxYMid slice');
    svg.innerHTML = `<path class="fina" d="${mapa.curvas.finas}"/><path class="maestra" d="${mapa.curvas.maestras}"/><path class="lago" d="${mapa.lago}"/>`
      + mundo.vias.map(v => `<path class="otra" d="${traza({ via: v, ini: 0, fin: v.largo })}"/>`).join('')
      + `<path class="funda" d="${traza(r, 3)}"/><path class="ruta" d="${traza(r, 3)}"/><circle cx="${sx}" cy="${sz}" r="75"/><circle cx="${b.x}" cy="${b.z}" r="75"/>`
      + `<text class="rotulo" x="900" y="330" text-anchor="middle">Lago de Sanabria</text>` + PUEBLOS.map(([t, x, y, k]) => `<text x="${x}" y="${y}" text-anchor="${k}">${t}</text>`).join('');
    const h = alturas(r), mi = Math.min(...h), ma = Math.max(...h), W = $('perfil').clientWidth || 340, H = 74, y = (v) => 60 - (v - mi) / Math.max(80, ma - mi) * 44, l = h.map((v, i) => `${(i / 120 * W).toFixed(1)} ${y(v).toFixed(1)}`).join('L');
    $('perfil').innerHTML = `<path class="a" d="M0 ${H}L${l}L${W} ${H}Z"/><path class="l" d="M${l}"/><text x="0" y="${Math.max(12, y(h[0]) - 8)}">${Math.round(h[0])} m</text><text x="${W}" y="${Math.max(12, y(h[120]) - 8)}" text-anchor="end">${Math.round(h[120])} m</text>`;
    const m = marcas.leer(r.id); $('datos').textContent = `${r.ref}. Desde ${r.desde} hasta ${r.hasta}. Sube ${r.sube} m y baja ${r.baja} m.` + (m ? ` Tu mejor tiempo: ${crono(m)}.` : '');
    [...$('postes').children].forEach((e, i) => { e.setAttribute('aria-checked', i === sel); e.tabIndex = i === sel ? 0 : -1; });
  };
  mundo.rutas.forEach((r, i) => { const b = document.createElement('button'); b.className = 'flecha'; b.setAttribute('role', 'radio'); b.innerHTML = `<span><b>${r.nombre}</b><em>${km(r.fin - r.ini)} km</em></span>`; b.onclick = () => { sel = i; pintar(); }; $('postes').append(b); });
  $('postes').addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); sel = (sel + d + mundo.rutas.length) % mundo.rutas.length; pintar(); $('postes').children[sel].focus(); });
  const modos = [...$('volante').children], elegir = (v) => { volante.modo = v; $('teclas').textContent = AYUDA[volante.modo]; for (const b of modos) { const on = b.dataset.v === volante.modo; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; } pintar(); };
  for (const b of modos) b.onclick = () => elegir(b.dataset.v);
  $('volante').addEventListener('keydown', (e) => { if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); elegir(volante.modo === 'yo' ? 'piloto' : 'yo'); modos.find(b => b.tabIndex === 0).focus(); });
  $('salir').onclick = () => conducir(mundo.rutas[sel]);
  addEventListener('resize', () => { if (!$('menu').hidden) pintar(); }); elegir(volante.modo);
  return { mostrar(v) { $('menu').hidden = !v; if (v) pintar(); } };
}

// Cuadro de agujas: cuentavueltas a la izquierda, velocidad a la derecha
function crearCuadro() {
  const A0 = -130, A1 = 130, en = (cx, cy, r, a) => { a = (a - 90) * Math.PI / 180; return `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`; };
  const esfera = (cx, cy, r, max, cada, rojo, id) => {
    const a = (v) => A0 + (A1 - A0) * v / max; let h = `<circle class="caja" cx="${cx}" cy="${cy}" r="${r}"/>`;
    if (rojo) h += `<path class="rojo" d="M${en(cx, cy, r - 6, a(rojo))}A${r - 6} ${r - 6} 0 0 1 ${en(cx, cy, r - 6, A1)}"/>`;
    for (let v = 0; v <= max; v += cada / 2) { const g = Number.isInteger(v / cada); h += `<path class="${g ? 'g' : 'p'}" d="M${en(cx, cy, r - 4, a(v))}L${en(cx, cy, r - (g ? 12 : 8), a(v))}"/>`; if (g) { const [x, y] = en(cx, cy, r - 22, a(v)).split(' '); h += `<text x="${x}" y="${+y + 4}">${v}</text>`; } }
    return h + `<path id="${id}" class="aguja" style="transform-origin:${cx}px ${cy}px" d="M${cx - 2.2} ${cy + 10}L${cx - .8} ${cy - r + 12}H${cx + .8}L${cx + 2.2} ${cy + 10}Z"/><circle class="eje" cx="${cx}" cy="${cy}" r="6"/>`;
  };
  $('cuadro').innerHTML = esfera(82, 88, 72, 8, 1, 6.4, 'aRpm') + `<text id="marcha" x="82" y="136">1</text>` + esfera(248, 84, 82, 220, 20, 0, 'aVel') + `<text id="vel" x="248" y="134">0</text><text class="ud" x="248" y="148">km/h</text>`;
  const pon = (id, v, max) => { $(id).style.transform = `rotate(${(A0 + (A1 - A0) * Math.min(1, v / max)).toFixed(1)}deg)`; };
  return (rpm, kmh) => { pon('aRpm', rpm / 1000, 8); pon('aVel', kmh, 220); };
}
export function crearHud(mundo, mapa) {
  const agujas = crearCuadro(); let ruta, perfil, ultV = -1, ultT = '', ultM = '', ultD = '', ultS = '', gl = 0, gt = 0;
  return {
    ruta(r) {
      ruta = r; const h = alturas(r, 80), mi = Math.min(...h), ma = Math.max(...h), l = perfil = h.map((v, i) => [i / 80 * 100, 36 - (v - mi) / Math.max(80, ma - mi) * 26]);
      const d = 'M0 44L' + l.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'L100 44Z', a = $('avance'); a.setAttribute('viewBox', '0 0 100 46'); a.setAttribute('preserveAspectRatio', 'none');
      a.innerHTML = `<defs><clipPath id="rec"><rect x="0" y="0" width="0" height="46"/></clipPath></defs><path class="f" d="${d}"/><path class="h" d="${d}" clip-path="url(#rec)"/>`;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let s = r.ini; s < r.fin; s += 20) { const p = mundo.punto(r.via, s); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
      const L = Math.max(x1 - x0, z1 - z0), t = traza(r, 3); $('mini').setAttribute('viewBox', `${(x0 + x1 - L) / 2} ${(z0 + z1 - L) / 2} ${L} ${L}`);
      $('mini').innerHTML = `<path class="f" d="${t}"/><path class="l" d="${t}"/><circle r="${L * .035}" stroke-width="${L * .012}"/>`;
      const m = marcas.leer(r.id); $('record').textContent = m ? `Mejor ${crono(m)}` : ''; ultT = '';
    },
    actualizar(f, s, t, vista) {
      const v = Math.round(Math.abs(f.velocidad) * 3.6), T = crono(t), M = f.velocidad < -.5 ? 'R' : String(f.marcha + 1);
      if (v !== ultV) $('vel').textContent = ultV = v; if (T !== ultT) $('tiempo').textContent = ultT = T; if (M !== ultM) $('marcha').textContent = ultM = M;
      agujas(f.rpm, v);
      gl += (f.axLargo / 9.81 - gl) * .15; gt += (-f.velocidad * f.giro / 9.81 - gt) * .15; const g = Math.hypot(gl, gt), q = 40 / Math.max(1.1, g);
      $('bola').setAttribute('transform', `translate(${(-gt * q).toFixed(1)} ${(gl * q).toFixed(1)})`); $('fuerza').classList.toggle('limite', Math.abs(gt) > .62); const G = g.toFixed(1).replace('.', ',') + ' g'; if ($('ge').textContent !== G) $('ge').textContent = G;
      const D = `${ruta.ref}, km ${km(Math.max(0, s - ruta.ini))}. ${vista}`; if (D !== ultD) $('donde').textContent = ultD = D;
      $('rec').firstElementChild.setAttribute('width', Math.max(0, Math.min(100, (s - ruta.ini) / (ruta.fin - ruta.ini) * 100)).toFixed(1));
      const c = $('mini').lastElementChild; c.setAttribute('cx', f.x.toFixed(0)); c.setAttribute('cy', f.z.toFixed(0));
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
