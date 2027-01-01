// La sala en el menú: crear una o entrar con un código, quién está y quién está listo. Ocupa el sitio de la lista de rutas.
import { MODELOS } from './modelos.js';
import { COCHES } from './garaje.js';

const $ = (i) => document.getElementById(i), CLAVE = 'sanabria.apodo', PUESTA = 'sanabria.sala', // la sala en la que está esta pestaña, para volver a ella si se recarga
  recordar = (c) => { try { if (c) sessionStorage.setItem(PUESTA, c); else sessionStorage.removeItem(PUESTA); } catch {} }, ESTADOS = { cargando: 'En carrera', cargado: 'En carrera', corre: 'En carrera', meta: 'En la meta', listo: 'Listo', sala: '' };
export const modeloDe = (id) => MODELOS.find(m => m.id === id) || MODELOS[0], colorDe = (id) => COCHES.find(c => c.id === id) || COCHES[0], css = (c) => '#' + c.color.toString(16).padStart(6, '0');
const ERRORES = { 'no-existe': 'No hay ninguna sala con ese código. Comprueba que todos habéis abierto el juego en la misma dirección.', llena: 'Esa sala está llena: caben cuatro.', red: 'No se ha podido conectar. Comprueba la conexión y vuelve a intentarlo.', corte: 'Se ha perdido la conexión con la sala.' };

// alEntrar(codigo o null para crear una), alSalir(), alListo(si)
export function crearPanel({ alEntrar, alSalir, alListo }) {
  const nombre = $('apodo'), codigo = $('codigo'); let listo = false, clave = '', enlace = ''; try { nombre.value = localStorage.getItem(CLAVE) || ''; } catch {}
  const recado = (t) => { $('recado').textContent = t; };
  const ver = (abierto, dentro = false) => { $('sala').hidden = !abierto; $('menu').classList.toggle('junto', abierto); $('entrada').hidden = dentro; $('dentro').hidden = !dentro; $('apunto').hidden = !dentro; $('salir').hidden = dentro; $('dejar').textContent = dentro ? 'Salir de la sala' : 'Volver a las rutas'; if (!dentro) { clave = ''; listo = false; } };
  const ocupado = (v) => { for (const b of [$('crear'), $('unirse')]) b.disabled = v; };
  const entrar = (c) => {
    if (!nombre.value.trim()) { recado('Escribe tu nombre para que los demás sepan quién eres.'); nombre.focus(); return; } if (c !== null && c.length !== 4) { recado('El código tiene cuatro letras.'); codigo.focus(); return; }
    try { localStorage.setItem(CLAVE, nombre.value.trim()); } catch {} recado('Conectando…'); ocupado(true); alEntrar(c);
  };
  codigo.addEventListener('input', () => { codigo.value = codigo.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); });
  $('crear').onclick = () => entrar(null); $('entrada').addEventListener('submit', (e) => { e.preventDefault(); entrar(codigo.value); });
  $('juntos').onclick = () => { ver(true); recado(''); (nombre.value ? $('crear') : nombre).focus(); };
  $('dejar').onclick = () => { if (!$('dentro').hidden) alSalir(); recordar(''); ver(false); ocupado(false); $('juntos').focus(); };
  $('apunto').onclick = () => alListo(!listo);
  $('copiar').onclick = async () => { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Rutas de Sanabria', url: enlace }); else { await navigator.clipboard.writeText(enlace); $('copiar').textContent = 'Copiado'; setTimeout(() => { $('copiar').textContent = 'Copiar enlace'; }, 2000); } } catch {} };

  function invitar(redes) { // desde «localhost» el enlace no le serviría a nadie más: se da el de la red de casa
    const aqui = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname), base = aqui ? redes[0] : location.origin + location.pathname; enlace = base ? `${base}?sala=${clave}` : '';
    $('enlace').textContent = enlace || 'Ahora solo se puede entrar desde este ordenador. Para abrir la sala a otros de tu wifi, arranca el juego con «npm run movil».'; $('copiar').hidden = !enlace || !(navigator.clipboard || navigator.share); // sin https el navegador no deja copiar: el enlace se marca entero al pulsarlo
    $('enlace').classList.toggle('largo', !!enlace);
  }
  return {
    get nombre() { return nombre.value.trim(); },
    abrir(c) { ver(true); codigo.value = c; codigo.dispatchEvent(new Event('input')); recado(nombre.value ? '' : 'Escribe tu nombre y entra en la sala.'); }, // desde un enlace de invitación
    volver() { let c = ''; try { c = sessionStorage.getItem(PUESTA); } catch {} if (!c) return false; ver(true); codigo.value = c; entrar(c); return true; }, // tras recargar la página
    error(que) { if (que !== 'red' && que !== 'corte') recordar(''); ver(true); ocupado(false); recado(ERRORES[que]); },
    pintar(s, redes) {
      ver(true, true); ocupado(false); const yo = s.gente.find(j => j.id === s.yo); listo = yo.estado === 'listo'; if (clave !== s.codigo) { clave = s.codigo; recordar(clave); $('clave').textContent = clave; invitar(redes); }
      $('gente').replaceChildren(...s.gente.map((j) => { const li = document.createElement('li'), i = document.createElement('i'), b = document.createElement('b'), c = document.createElement('span'), e = document.createElement('em'); i.style.background = css(colorDe(j.color)); b.textContent = j.nombre + (j === yo ? ' (tú)' : ''); c.textContent = modeloDe(j.modelo).nombre; e.textContent = ESTADOS[j.estado] ?? ''; li.classList.toggle('listo', j.estado === 'listo'); li.append(i, b, c, e); return li; }));
      const faltan = s.gente.filter(j => j.estado !== 'listo'), corren = s.gente.some(j => ['cargando', 'cargado', 'corre'].includes(j.estado));
      $('apunto').textContent = listo ? 'Esperar' : 'Listo'; $('apunto').setAttribute('aria-pressed', listo);
      recado(corren ? 'Hay una carrera en marcha. Entras en la siguiente.' : s.gente.length < 2 ? 'Falta alguien más para correr.' : !listo ? 'La carrera empieza cuando todos estéis listos.' : faltan.length === 1 ? `Falta ${faltan[0].nombre}.` : `Faltan ${faltan.length} por estar listos.`);
    },
  };
}
