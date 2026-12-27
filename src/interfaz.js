// Menú con el mapa, perfiles de altitud y marcadores en marcha.
const $ = (i) => document.getElementById(i);
export const km = (m) => (m / 1000).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const crono = (t) => { const d = Math.floor(t * 10 + 1e-6), m = Math.floor(d / 600); return `${m}:${String(Math.floor(d % 600 / 10)).padStart(2, '0')},${d % 10}`; };
const traza = (r, tol = 8) => { const v = r.via, l = []; for (let i = Math.round(r.ini / v.paso); i < r.fin / v.paso; i += tol) l.push(`${v.x[i].toFixed(0)} ${v.z[i].toFixed(0)}`); return 'M' + l.join('L'); };
const alturas = (r, n = 120) => Array.from({ length: n + 1 }, (_, i) => r.via.y[Math.min(r.via.n - 1, Math.round((r.ini + (r.fin - r.ini) * i / n) / r.via.paso))]);

export const marcas = {
  leer(id) { try { return +localStorage.getItem('sanabria.mejor.' + id) || 0; } catch { return 0; } },
  poner(id, t) { try { localStorage.setItem('sanabria.mejor.' + id, t); } catch {} },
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
  $('salir').onclick = () => conducir(mundo.rutas[sel]);
  addEventListener('resize', () => { if (!$('menu').hidden) pintar(); }); pintar();
  return { mostrar(v) { $('menu').hidden = !v; if (v) pintar(); } };
}

export function crearHud(mundo, mapa) {
  let ruta, perfil, ultV = -1, ultT = '', ultM = '';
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
    actualizar(f, s, t) {
      const v = Math.round(Math.abs(f.velocidad) * 3.6), T = crono(t), M = f.velocidad < -.5 ? 'R' : String(f.marcha + 1);
      if (v !== ultV) $('vel').textContent = ultV = v; if (T !== ultT) $('tiempo').textContent = ultT = T; if (M !== ultM) $('marcha').textContent = ultM = M;
      $('rpm').firstElementChild.style.transform = `scaleX(${Math.min(1, f.rpm / 6900).toFixed(3)})`; $('rpm').classList.toggle('corte', f.rpm > 6100);
      $('rec').firstElementChild.setAttribute('width', Math.max(0, Math.min(100, (s - ruta.ini) / (ruta.fin - ruta.ini) * 100)).toFixed(1));
      const c = $('mini').lastElementChild; c.setAttribute('cx', f.x.toFixed(0)); c.setAttribute('cy', f.z.toFixed(0));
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
