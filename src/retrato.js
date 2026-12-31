// El coche elegido, en el menú: aparcado sobre el perfil de la ruta, que le hace de carretera. Al cambiar de modelo entra rodando.
// Se dibuja con la escena del garaje, a ras de suelo para que las cuatro ruedas caigan en la línea, y se copia a un lienzo transparente.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { nieve } from './nieve.js';
import { sinNubes } from './nubes.js';
import { sinLejanas } from './lejanas.js';
import { sinReflejo } from './reflejo.js';

const $ = (i) => document.getElementById(i), tope = (v, a, b) => Math.min(b, Math.max(a, v));
const GIRO = Math.PI / 2 + .46, LARGO = 5.2, ALTO = 1.9, OJO = .3, LEJOS = 13, PIE = 10, EJES = 1.26; // metros, salvo PIE: píxeles que se dejan bajo las ruedas
const POSE = { x: 0, y: 0, z: 0, rumbo: 0, pend: 0, peralte: 0, cabeceo: 0, balanceo: 0, volante: 0, rodado: 0, freno: 0 };

export function crearRetrato(gl, coche, garaje, abrir) {
  const lienzo = $('retrato'), g = lienzo.getContext('2d'), boton = $('escena'), quieto = matchMedia('(prefers-reduced-motion: reduce)'), cam = new THREE.PerspectiveCamera(10, 1, 1, 40), fondo = new THREE.Color();
  const luz = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), foto = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const revelar = new FullScreenQuad(new THREE.RawShaderMaterial({ uniforms: { t: { value: luz.texture }, toneMappingExposure: { value: 1 } }, depthTest: false, depthWrite: false, // el tono final de la pantalla, conservando la transparencia
    vertexShader: 'attribute vec3 position; attribute vec2 uv; varying vec2 u; void main(){ u = vec2(uv.x, 1. - uv.y); gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'precision highp float; uniform sampler2D t; varying vec2 u;\n#include <tonemapping_pars_fragment>\n#include <colorspace_pars_fragment>\nvoid main(){ vec4 c = texture2D(t, u); gl_FragColor = sRGBTransferOETF(vec4(NeutralToneMapping(c.rgb / max(c.a, .001)), clamp(c.a, 0., 1.))); }' }));
  let visto = false, linea = null, w = 0, h = 0, k = 1, giro = GIRO, atras = 0, anima = 0, imagen = null; // atras: píxeles que le faltan para llegar a su sitio

  function medir({ W, H }) {
    const alto = $('menu').clientHeight, ancho = Math.round(W > alto ? Math.min(W * .33, alto * .6, 580) : Math.min(W * .62, alto * .28)), r = Math.min(devicePixelRatio, 2); if (ancho === w && lienzo.width === Math.round(w * r)) return false;
    w = ancho; k = w / LARGO; h = Math.round(ALTO * k) + PIE; lienzo.width = Math.round(w * r); lienzo.height = Math.round(h * r); for (const e of [lienzo, boton]) { e.style.width = w + 'px'; e.style.height = h + 'px'; }
    lienzo.style.transformOrigin = `50% ${h - PIE}px`; luz.setSize(lienzo.width, lienzo.height); foto.setSize(lienzo.width, lienzo.height); imagen = new ImageData(lienzo.width, lienzo.height);
    cam.aspect = w / (2 * h); cam.fov = 2 * Math.atan(h / (k * LEJOS)) * 180 / Math.PI; cam.setViewOffset(w, 2 * h, 0, OJO * k + PIE, w, h); return true; // mira en horizontal y se queda con lo que hay por encima del suelo
  }
  function pintar() {
    if (!visto || !w) return; const { esc, suelo } = garaje, { raiz } = coche, padre = raiz.parent, antes = [esc.background, nieve.value, gl.getClearAlpha()]; gl.getClearColor(fondo);
    sinNubes(); sinLejanas(); sinReflejo(); coche.actualizar({ ...POSE, rodado: -atras / k / .3, volante: atras ? 0 : .3 }); esc.add(raiz); esc.background = null; suelo.visible = false; nieve.value = 0; gl.setClearColor(0, 0);
    cam.position.set(Math.sin(giro) * LEJOS, OJO, .2 + Math.cos(giro) * LEJOS); cam.lookAt(0, OJO, .2);
    gl.setRenderTarget(luz); gl.render(esc, cam); gl.setRenderTarget(foto); revelar.render(gl); gl.readRenderTargetPixels(foto, 0, 0, foto.width, foto.height, imagen.data); gl.setRenderTarget(null); g.putImageData(imagen, 0, 0);
    [esc.background, nieve.value] = antes; gl.setClearColor(fondo, antes[2]); suelo.visible = true; if (padre) padre.add(raiz); else raiz.removeFromParent();
  }
  function apoyar() { // las dos ruedas en la línea, con la cuesta que haya debajo
    if (!linea || !w) return; const { x, y, W } = linea.guia, { forma } = linea, n = forma.length - 1, x0 = x(0), x1 = x(1), alza = (px) => { const i = tope((px - x0) / (x1 - x0), 0, 1) * n, j = Math.min(n - 1, Math.floor(i)); return y(forma[j] + (forma[j + 1] - forma[j]) * (i - j)); };
    const sitio = W > $('menu').clientHeight ? Math.min(W * .79, x1 - 46 - w * .4) : W / 2, cx = sitio - atras, e = EJES * k * Math.abs(Math.sin(GIRO)), a = alza(cx - e), b = alza(cx + e), pie = (a + b) / 2 - 1;
    lienzo.style.transform = `translate(${(cx - w / 2).toFixed(1)}px, ${(pie - h + PIE).toFixed(1)}px) rotate(${Math.atan2(b - a, 2 * e).toFixed(4)}rad)`; boton.style.transform = `translate(${(sitio - w / 2).toFixed(1)}px, ${(pie - h).toFixed(1)}px)`;
  }
  function entrar() {
    cancelAnimationFrame(anima); anima = 0; giro = GIRO; atras = 0; if (!visto) return; if (quieto.matches) { pintar(); apoyar(); return; }
    const lejos = w * .9, t0 = performance.now(); let ini = 0;
    const paso = (t) => { ini ||= t; const f = Math.min(1, (t - ini) / 1100); atras = lejos * (1 - f) ** 3; if (f === 1) atras = 0; lienzo.style.opacity = Math.min(1, f * 4); pintar(); apoyar(); anima = f < 1 && visto ? requestAnimationFrame(paso) : 0; };
    paso(t0); ini = 0; // el primer cuadro compila la pintura: el tiempo cuenta desde el siguiente
  }

  // Arrastrar lo gira; un toque abre el garaje
  let dedo = null, movido = false, pide = 0;
  boton.addEventListener('pointerdown', (e) => { if (dedo) return; dedo = { id: e.pointerId, x: e.clientX, l: 0 }; movido = false; });
  boton.addEventListener('pointermove', (e) => {
    if (!dedo || e.pointerId !== dedo.id) return; const dx = e.clientX - dedo.x; dedo.x = e.clientX; dedo.l += Math.abs(dx); if (dedo.l < 5) return;
    if (!movido) { movido = true; try { boton.setPointerCapture(e.pointerId); } catch {} } giro -= dx * .009; pide ||= requestAnimationFrame(() => { pide = 0; pintar(); });
  });
  for (const t of ['pointerup', 'pointercancel']) boton.addEventListener(t, () => { dedo = null; });
  boton.onclick = () => { if (movido) movido = false; else abrir(); };

  return { pintar, entrar,
    seguir(guia, forma) { linea = { guia, forma }; if (medir(guia)) pintar(); apoyar(); }, // el menú avisa cada vez que cambia el perfil
    esperar(si) { boton.setAttribute('aria-busy', si); lienzo.classList.toggle('espera', si); },
    mostrar(v) { if (v === visto) return; const primera = !w || !anima && !lienzo.dataset.ya; visto = v; if (!v) { cancelAnimationFrame(anima); anima = atras = 0; lienzo.style.opacity = 1; return; } lienzo.dataset.ya = 1; if (primera) entrar(); else { pintar(); apoyar(); } },
  };
}
