// Garaje: el coche solo, de cerca, para elegir modelo y color. Arrastrar lo rodea; rueda del ratón o pellizco, acerca.
import * as THREE from 'three';
import { lienzo, textura } from './texturas.js';
import { MODELOS } from './modelos.js';
import { nieve } from './nieve.js';

// Colores que se pueden elegir; los modelos están en modelos.js
export const COCHES = [
  { id: 'azul', nombre: 'Azul grisáceo', color: 0x6a7f9c },
  { id: 'plata', nombre: 'Plateado', color: 0xa4abb0 },
  { id: 'blanco', nombre: 'Blanco', color: 0xe6e6e0 },
  { id: 'rojo', nombre: 'Rojo', color: 0x9e1b1e },
  { id: 'verde', nombre: 'Verde oscuro', color: 0x1f4a38 },
  { id: 'negro', nombre: 'Negro', color: 0x15171a },
];
const CLAVE = 'sanabria.coche', CLAVE_MODELO = 'sanabria.modelo.2'; // la clave cambió al cambiar el coche principal, para que quien tenía guardado uno de los antiguos vea el nuevo
export const elegido = {
  // el color vale para todos los coches, menos para los que traen uno de serie, que guardan el suyo
  colores: {}, color(m) { const k = CLAVE + (m.color ? '.' + m.id : ''); let id = this.colores[k]; try { id = localStorage.getItem(k) || id; } catch {} return COCHES.find(c => c.id === (id || m.color)) || COCHES[0]; },
  pintar(m, c) { const k = CLAVE + (m.color ? '.' + m.id : ''); this.colores[k] = c.id; try { localStorage.setItem(k, c.id); } catch {} },
  get modelo() { let id = this.idModelo; try { id = localStorage.getItem(CLAVE_MODELO) || id; } catch {} return MODELOS.find(m => m.id === id) || MODELOS[0]; },
  set modelo(m) { this.idModelo = m.id; try { localStorage.setItem(CLAVE_MODELO, m.id); } catch {} },
};

const VISTAS = { delante: [Math.PI - .62, .17], costado: [Math.PI / 2, .1], detras: [.62, .2] }; // giro y altura de la cámara; el morro mira a -z
const POSE = { x: 0, y: -.03, z: 0, rumbo: 0, pend: 0, peralte: 0, cabeceo: 0, balanceo: 0, volante: .32, rodado: 0, freno: 0 };
const CERCA = 3.5, FOV = 28;
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), tope = (v, a, b) => Math.min(b, Math.max(a, v));

// Plató: sala oscura con paneles de luz. No se ve; es lo que se refleja en la chapa y los cristales
function plato(gl) {
  const e = new THREE.Scene(), luz = (color, fuerza, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(fuerza), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, .6, 0); e.add(m); };
  e.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float y = normalize(d).y; gl_FragColor = vec4(mix(vec3(.13, .14, .135), mix(vec3(.20, .25, .23), vec3(.07, .10, .09), smoothstep(0., .7, y)), smoothstep(-.06, .03, y)), 1.); }' })));
  luz(0xfff8ec, 11, 3, 8, 0, 6.5, 0); // panel cenital, a lo largo del coche
  luz(0xffeedb, 7, 13, 1.5, 9, 2.3, -1); luz(0xdce9ff, 5.5, 13, 1.5, -9, 2.3, 1); // bandas a los costados: cálida y fría
  luz(0xffffff, 6, 7, 1.3, 1, 2.6, -10); luz(0xffffff, 6, 7, 1.3, -1, 2.6, 10);
  const p = new THREE.PMREMGenerator(gl), t = p.fromScene(e, .008).texture; p.dispose(); e.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}

export function crearGaraje(gl, coche, suaves) { // suaves: si las sombras llevan penumbra (sombrasSuaves, en nieve.js)
  const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, .1, 80), centro = new THREE.Vector3(0, .6, .33), el = gl.domElement, panel = document.querySelector('#garaje > div');
  esc.background = new THREE.Color(0x17432f); esc.environment = plato(gl); esc.environmentIntensity = 1.15;
  const luz = new THREE.DirectionalLight(0xfff1de, 2); luz.position.set(3.5, 9, -3); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); luz.shadow.normalBias = .02; luz.shadow.radius = suaves ? 22.5 : 9;
  Object.assign(luz.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); esc.add(luz);
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: 0xc4c8c4, roughness: .95, envMapIntensity: .3, transparent: true, depthWrite: false, map: textura(lienzo(512, 512, (g) => { // asfalto que se funde con el fondo
    const f = g.createRadialGradient(256, 256, 60, 256, 256, 254); f.addColorStop(0, 'rgba(104,110,108,1)'); f.addColorStop(.45, 'rgba(92,100,96,.85)'); f.addColorStop(1, 'rgba(60,80,70,0)'); g.fillStyle = f; g.fillRect(0, 0, 512, 512);
  }), { repetir: false }) }));
  suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; suelo.renderOrder = -1; esc.add(suelo);

  let abierto = false, lejos = 9; const es = { giro: 0, alza: 0, zoom: 1 }, va = { ...es }, dedos = new Map();
  const vista = (v) => { [va.giro, va.alza] = VISTAS[v]; va.zoom = 1; };
  const acercar = (k) => { va.zoom = tope(va.zoom * k, Math.min(1, CERCA / lejos), 1.35); };
  const separa = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  el.addEventListener('pointerdown', (e) => { if (abierto) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  el.addEventListener('pointermove', (e) => {
    const d = dedos.get(e.pointerId); if (!abierto || !d) return;
    const antes = dedos.size === 2 && separa(), dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    if (antes) acercar(antes / Math.max(1, separa())); else if (dedos.size === 1) { va.giro -= dx * .008; va.alza = tope(va.alza + dy * .005, .03, 1.35); }
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => dedos.delete(e.pointerId));
  el.addEventListener('wheel', (e) => { if (!abierto) return; e.preventDefault(); acercar(Math.exp(tope(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * .0016)); }, { passive: false });

  return { esc, cam, suelo, vista, acercar,
    abrir() { abierto = true; esc.add(coche.raiz); coche.actualizar(POSE); vista('delante'); Object.assign(es, va, { giro: va.giro + .5 }); },
    cerrar() { abierto = false; dedos.clear(); },
    dibujar(dt) {
      const k = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 1 - Math.exp(-dt * 9);
      es.giro += (dedos.size ? va.giro - es.giro : ang(va.giro - es.giro)) * k; es.alza += (va.alza - es.alza) * k; es.zoom += (va.zoom - es.zoom) * k;
      // el coche se centra en el hueco que deja libre el panel
      const w = innerWidth, h = innerHeight, p = panel.getBoundingClientRect(), lado = p.width < w * .7, W = lado ? w - p.right : w, H = lado ? h : p.top, t = 2 * Math.tan(FOV * Math.PI / 360);
      lejos = Math.max(5.1 / (t * W / h), 2.9 / (t * H / h)); const d = Math.max(CERCA, lejos * es.zoom), c = Math.cos(es.alza) * d;
      cam.position.set(centro.x + Math.sin(es.giro) * c, centro.y + Math.sin(es.alza) * d, centro.z + Math.cos(es.giro) * c); cam.lookAt(centro);
      cam.aspect = w / h; cam.setViewOffset(w, h, lado ? -p.right / 2 : 0, lado ? 0 : (h - p.top) / 2, w, h);
      const nv = nieve.value; nieve.value = 0; gl.render(esc, cam); nieve.value = nv; // aquí dentro no nieva
    } };
}

// Panel del garaje y mandos del coche en el menú
export function crearSelector(coche, garaje, retrato, abrir, cerrar, falla, alCambiar = () => {}) { // alCambiar: al elegir otro coche u otro color
  const $ = (i) => document.getElementById(i), css = (c) => '#' + c.color.toString(16).padStart(6, '0');
  const flechas = (caja, l) => caja.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const b = l[(l.indexOf(document.activeElement) + d + l.length) % l.length]; b.focus(); b.click(); });
  // Un botón por opción en cada caja (la del menú y la del garaje); devuelve cómo marcar la elegida
  const grupo = (cajas, datos, dibuja, elige) => {
    const todos = cajas.map((caja) => { const l = datos.map((d) => { const b = document.createElement('button'); b.setAttribute('role', 'radio'); dibuja(b, d, caja); b.onclick = () => elige(d); return b; }); caja.append(...l); flechas(caja, l); return l; });
    return (d) => { for (const l of todos) l.forEach((b, i) => { const on = datos[i] === d; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }); };
  };
  const marcaModelo = grupo([$('coche').lastElementChild, $('modelos')], MODELOS, (b, m) => { b.textContent = m.nombre; }, cambiar);
  const marcaColor = grupo([$('tinte').lastElementChild, $('colores')], COCHES, (b, c, caja) => { b.innerHTML = `<i style="background:${css(c)}"></i>`; if (caja.id) b.append(c.nombre); else { b.title = c.nombre; b.setAttribute('aria-label', c.nombre); } }, elegir);
  const puesto = () => { const m = coche.modelo; marcaModelo(m); $('nombre').textContent = m.nombre; $('motor').textContent = coche.ficha.texto; pinta(elegido.color(m)); };
  let pedido = null;
  async function cambiar(m) {
    const antes = coche.modelo; pedido = m; marcaModelo(m); $('nombre').textContent = antes === m ? m.nombre : 'Cargando…'; retrato.esperar(true);
    try { if (await coche.usar(m)) { elegido.modelo = m; puesto(); alCambiar(); } } catch (e) { console.warn(e); if (pedido === m) { puesto(); $('nombre').textContent = 'No se ha podido cargar'; if ($('garaje').hidden) falla(m); } }
    if (pedido !== m) return; retrato.esperar(false); if (coche.modelo !== antes) retrato.entrar(); // si mientras baja se elige otro, avisa el último
  }
  function pinta(c) { coche.pintar(c.color); marcaColor(c); $('pintura').textContent = c.nombre; }
  function elegir(c) { elegido.pintar(coche.modelo, c); pinta(c); retrato.pintar(); alCambiar(); }
  for (const b of $('vistas').children) b.onclick = () => b.dataset.v ? garaje.vista(b.dataset.v) : garaje.acercar(+b.dataset.z);
  $('cerca').onclick = abrir;
  $('listo').onclick = cerrar; puesto(); retrato.pintar();
  return { mostrar(v) { const e = $('garaje'), antes = !e.hidden; if (v === antes) return; e.hidden = !v; if (v) $('colores').querySelector('[tabindex="0"]').focus(); else $('escena').focus({ focusVisible: false }); } };
}
