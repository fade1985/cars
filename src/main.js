import '@fontsource/overpass/latin-400.css'; import '@fontsource/overpass/latin-600.css'; import '@fontsource/overpass/latin-700.css'; import '@fontsource/overpass/latin-800.css';
import './estilo.css';
import * as THREE from 'three';
import { cargarZonas, cargarRelieve } from './mundo.js';
import { Fisica, COCHE } from './fisica.js';
import { Terreno, crearHorizonte } from './terreno.js';
import { Vegetacion, Hierba } from './vegetacion.js';
import { crearCielo, crearAgua, SOL, BRUMA } from './cielo.js';
import { crearVias, crearPueblos, arco, letrero, chocarVia } from './via.js';
import { asentar } from './asentar.js';
import { crearCalles } from './calle.js';
import { crearCoche } from './coche.js';
import { crearControles } from './controles.js';
import { Sonido } from './sonido.js';
import { ruido, hojas } from './texturas.js';
import { Maqueta, VISTAS } from './maqueta.js';
import { guiar, proximaFrenada } from './piloto.js';
import { crearMenu, crearHud, cartel, carga, crono, marcas, km, volante } from './interfaz.js';

const $ = (i) => document.getElementById(i);
const J = { estado: 'menu', ruta: null, s: 0, t: 0, cuenta: 0, camara: 1, lado: 1.6 }; // lado: carril derecho
const SOMBRA = 90, NVISTAS = VISTAS.length + 2, nombreVista = () => VISTAS[J.camara]?.nombre || ['Desde atrás', 'Desde dentro'][J.camara - VISTAS.length];
const espera = () => new Promise(r => setTimeout(r));

async function arrancar() {
  const gl = new THREE.WebGLRenderer({ canvas: $('lienzo'), antialias: true, powerPreference: 'high-performance' });
  const movil = matchMedia('(pointer: coarse)').matches; let pr = Math.min(devicePixelRatio, movil ? 1.4 : 1.75);
  gl.setPixelRatio(pr); gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;

  let hechos = 0; const suma = () => carga(++hechos / 11);
  const cargador = new THREE.TextureLoader(), tex = async (f) => { const t = await cargador.loadAsync('./datos/' + f); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const [zonas] = await Promise.all([cargarZonas(suma), document.fonts.load('800 84px Overpass').catch(() => {}), document.fonts.load('700 84px Overpass').catch(() => {})]);

  const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .25, 26000);
  esc.fog = new THREE.FogExp2(BRUMA, .00013);
  const cielo = crearCielo(); esc.add(cielo);
  { // reflejos del cielo para la pintura y las lunas
    const e = new THREE.Scene(), c = crearCielo(); c.material.uniforms.disco.value = 0; e.add(c); const s = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 12, 0, 6.3, Math.PI * .5, Math.PI * .5), new THREE.MeshBasicMaterial({ color: 0x39422a, side: THREE.BackSide })); e.add(s);
    const p = new THREE.PMREMGenerator(gl); esc.environment = p.fromScene(e, .01).texture; esc.environmentIntensity = .7;
  }
  esc.add(new THREE.HemisphereLight(0xd9dcd2, 0x9a8455, 2.3));
  const sol = new THREE.DirectionalLight(0xffdca6, 3.9); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -.0004; sol.shadow.normalBias = .05;
  Object.assign(sol.shadow.camera, { left: -SOMBRA, right: SOMBRA, top: SOMBRA, bottom: -SOMBRA, near: 10, far: 420 }); esc.add(sol, sol.target);
  const nz = ruido(), hoja = hojas(), rutas = zonas.flatMap(z => z.mundo.rutas);
  let mundo, agua, terreno, veg, hierba; // escenario de la zona activa
  // Cada zona se construye la primera vez que se conduce en ella y luego solo se muestra u oculta
  async function montar(z, avance = () => {}) {
    const m = z.mundo, g = new THREE.Group(), [, suelo, lejos] = await Promise.all([cargarRelieve(z, avance), tex(z.dir + 'suelo.webp'), tex(z.dir + 'horizonte.webp')]); avance(); await espera();
    for (const d of z.detalle || []) asentar(m, d);
    crearPueblos(m, g); crearCalles(m, g, hoja); await espera();
    const e = { agua: crearAgua(m, nz), terreno: new Terreno(m, g, suelo, nz), veg: new Vegetacion(m, g, gl, hoja, movil ? .6 : 1), hierba: new Hierba(m, g) }; g.add(crearHorizonte(m, lejos), e.agua);
    crearVias(m, g, e.terreno.mat); avance();
    for (const [id, s, t] of z.letreros) { const r = m.rutas.find(r => r.id === id); g.add(letrero(m, r.via, r.ini + s, t)); }
    g.visible = false; esc.add(g); z.escena = Object.assign(e, { g });
  }
  function activar(z) {
    for (const o of zonas) if (o.escena) o.escena.g.visible = o === z;
    mundo = z.mundo; ({ agua, terreno, veg, hierba } = z.escena); if (maq) maq.m = mundo; if (fis) fis.m = mundo;
  }
  let maq, fis; await montar(zonas[0], suma); activar(zonas[0]);
  maq = new Maqueta(gl, esc, cam, mundo, movil); await espera();
  const coche = crearCoche(); esc.add(coche.raiz); suma();

  fis = new Fisica(mundo); fis.obstaculos = (x, z, r, f) => { chocarVia(mundo, x, z, r, f); veg.chocar(x, z, r, f); };
  const son = new Sonido(), hud = crearHud(), arcos = new THREE.Group(); esc.add(arcos);
  const polvo = crearPolvo(esc), huellas = crearHuellas(esc);

  const estado = (e) => { J.estado = e; menu.mostrar(e === 'menu'); hud.mostrar(e !== 'menu' && e !== 'cargando'); $('tactil').hidden = !(ctl.tactil && (e === 'marcha' || e === 'cuenta')); };
  const colocar = (s) => { const p = mundo.punto(J.ruta.via, s, J.lado); fis.colocar(p.x, p.z, Math.atan2(-p.tx, -p.tz)); J.s = s; camReinicia = true; };
  let camReinicia = true;

  async function conducir(r) {
    son.iniciar(); J.ruta = r; J.manual = volante.modo === 'yo'; document.documentElement.classList.toggle('manual', J.manual); J.t = 0; estado('cargando'); carga(.05, 'Preparando la carretera…'); await espera();
    if (!r.zona.escena) { let n = 0; try { await montar(r.zona, () => carga(++n / 5 * .5)); } catch (e) { console.error(e); carga(1); estado('menu'); cartel('Sin carretera', 'No se han podido cargar los datos de esta ruta. Comprueba la conexión y vuelve a intentarlo.', [['Volver', () => {}]]); return; } }
    if (mundo !== r.zona.mundo) activar(r.zona);
    arcos.clear(); arcos.add(arco(mundo, r.via, r.ini + 8, 'Salida'), arco(mundo, r.via, r.fin, 'Meta'));
    colocar(r.ini); maq.reinicia = true; J.salida = 0; J.salidas = 0; J.freno = null; hud.senal(null); coche.actualizar(fis); const ojo = new THREE.Vector3(fis.x, fis.y + 2, fis.z);
    let max = 1; for (;;) { const t0 = performance.now(); let q; do q = terreno.actualizar(ojo, 4) + veg.actualizar(ojo, 0, 4) + hierba.actualizar(ojo, 8); while (q && performance.now() - t0 < 40); max = Math.max(max, q); if (!q) break; carga(Math.min(.98, 1 - q / max)); await espera(); }
    hud.ruta(r); hud.aviso(''); huellas.limpiar(); encuadrar(0); gl.compile(esc, cam); carga(1); estado('cuenta'); J.cuenta = 3.6; pitido = 4;
  }
  let pitido = 4;
  const accion = (a) => {
    const vivo = J.estado === 'marcha' || J.estado === 'cuenta';
    if (a === 'jugando') return vivo;
    if (a === 'volver' && J.estado === 'marcha') { J.salida = 0; colocar(J.s); }
    if (a === 'camara' && vivo) { J.camara = (J.camara + 1) % NVISTAS; camReinicia = true; }
    if (a === 'sonido') son.mudo = !son.mudo;
    if (a === 'pausa') { if (vivo) { const antes = J.estado; estado('pausa'); J.seguir = () => { cartel(); estado(antes); }; cartel('Pausa', `${J.ruta.nombre}, ${crono(J.t)}`, [['Seguir', J.seguir], ['Empezar de nuevo', () => conducir(J.ruta)], ['Cambiar de ruta', () => estado('menu')]]); } else if (J.estado === 'pausa') J.seguir(); }
  };
  const ctl = crearControles(accion); $('pausa').onclick = () => { accion('pausa'); };
  const menu = crearMenu(zonas, conducir);
  document.addEventListener('visibilitychange', () => { if (document.hidden && J.estado === 'marcha') accion('pausa'); });

  function llegada() {
    const id = J.ruta.id, antes = marcas.leer(id), mejor = !antes || J.t < antes; if (mejor) marcas.poner(id, J.t); son.pita(true); hud.senal(null); estado('meta');
    const med = ((J.ruta.fin - J.ruta.ini) / J.t * 3.6).toFixed(0);
    const txt = !antes ? `Media de ${med} km/h.\nEs tu primer tiempo en esta ruta.` : mejor ? `Media de ${med} km/h.\nMejoras tu tiempo en ${crono(antes - J.t)}.` : `Media de ${med} km/h.\nTe quedas a ${crono(J.t - antes)} de tu mejor tiempo.`;
    const fallos = J.salidas ? `\n${J.salidas === 1 ? 'Una salida' : J.salidas + ' salidas'} de carretera.` : '\nSin salirte ni una vez.';
    const sig = rutas[(rutas.indexOf(J.ruta) + 1) % rutas.length];
    setTimeout(() => { if (J.estado === 'meta') cartel(crono(J.t), txt + fallos, [['Repetir', () => conducir(J.ruta)], [sig.nombre, () => conducir(sig)], ['Cambiar de ruta', () => estado('menu')]]); }, 1600);
  }
  function seguirRuta(dt) {
    const v = J.ruta.via; let mejor = null;
    if (J.salida > 0) { if ((J.salida -= dt) <= 0) { hud.aviso(''); colocar(J.s); } return; }
    for (const p of mundo.cerca(fis.x, fis.z)) if (p.v === v && Math.abs(p.s - J.s) < 45 && (!mejor || p.d < mejor.d)) mejor = p;
    if (mejor) J.s = Math.max(J.s, mejor.s);
    // girando tú hay margen para volver a la carretera por tu cuenta
    if (!mejor || mejor.d > (J.manual ? 13 : 6.2) || fis.golpe > (J.manual ? .8 : .55) || fis.y < mundo.nivelEn(fis.x, fis.z) - .5) { // se ha salido
      J.salida = 1.9; J.salidas++; hud.senal(J.freno = null); hud.aviso(`Te has salido en el km ${km(J.s - J.ruta.ini)}`); return;
    }
    if (J.s >= J.ruta.fin) llegada();
  }

  const ojo = new THREE.Vector3(), mira = new THREE.Vector3(), q = new THREE.Vector3(); let rumboCam = 0, yCam = 0, temblor = 0;
  function encuadrar(dt) {
    if (J.camara < VISTAS.length) { maq.encuadrar(dt, J.camara, fis, J.ruta.via, J.s); return; }
    maq.quitar();
    const v = Math.abs(fis.velocidad), rapido = Math.min(1, v / 45);
    const marcha = v > 3 ? Math.atan2(-fis.vx, -fis.vz) : fis.rumbo; let obj = fis.velocidad < -1 ? fis.rumbo : fis.rumbo + ang(marcha - fis.rumbo) * .45;
    if (camReinicia) { rumboCam = obj; yCam = fis.y; camReinicia = false; } rumboCam += ang(obj - rumboCam) * (1 - Math.exp(-dt * 5.5)); yCam += (fis.y - yCam) * (1 - Math.exp(-dt * 12));
    temblor = Math.max(fis.golpe * .12, temblor * Math.exp(-dt * 8), (fis.firme === 'campo' ? .02 : fis.firme === 'grava' ? .008 : 0) * rapido); const tb = () => (Math.random() - .5) * temblor;
    if (J.camara === VISTAS.length) {
      const d = 5.1 + rapido * .7, h = 1.72, s = Math.sin(rumboCam), c = Math.cos(rumboCam);
      ojo.set(fis.x + s * d, yCam + h, fis.z + c * d); const suelo = mundo.altura(ojo.x, ojo.z) + .7; if (ojo.y < suelo) ojo.y = suelo;
      mira.set(fis.x - s * 6, yCam + 1.0 + Math.tan(fis.pend) * 6 * .8, fis.z - c * 6); cam.position.copy(ojo).add(q.set(tb(), tb(), tb())); cam.up.set(0, 1, 0); cam.lookAt(mira); cam.fov = 58 + rapido * 13;
    } else { coche.caja.updateWorldMatrix(true, false); cam.position.set(0, 1.13, -.72).applyMatrix4(coche.caja.matrixWorld).add(q.set(tb(), tb(), tb())); mira.set(0, .98, -10).applyMatrix4(coche.caja.matrixWorld); cam.up.set(0, 1, 0).transformDirection(coche.caja.matrixWorld); cam.lookAt(mira); cam.fov = 68 + rapido * 8; }
    cam.updateProjectionMatrix();
  }
  const medir = () => { const w = innerWidth, h = innerHeight; gl.setPixelRatio(pr); gl.setSize(w, h, false); maq.medir(w, h, pr); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', medir); medir();

  // Con piloto solo cuentan gas y freno, y parado el freno no mete marcha atrás. En manual, todo.
  const conPiloto = (dt, o) => {
    if (J.manual && J.estado === 'marcha' && !(J.salida > 0)) { fis.avanzar(dt, o); return; }
    if (o.mano) o = { ...o, freno: 1 };
    if (o.freno && Math.abs(fis.velocidad) <= .9) fis.vx = fis.vz = fis.giro = 0; // frenado no rueda cuesta abajo
    fis.avanzar(dt, { giro: guiar(fis, mundo, J.ruta.via, J.s), gas: o.freno ? 0 : o.gas, freno: fis.velocidad > .9 ? o.freno : 0, mano: false, fino: true });
  };
  function avisar() {
    const f = proximaFrenada(mundo, J.ruta.via, J.s, Math.max(0, fis.velocidad + Math.max(0, fis.axLargo) * .7)); // cuenta con lo que aún va a acelerar
    if (f.exige > (J.freno ? 2.2 : 3.6)) J.freno = { kmh: Math.max(20, Math.round(f.paso * .36) * 10), lado: f.lado, urge: f.exige > 6.5 }; else J.freno = null;
  }
  const pt = new THREE.Vector3();
  function mover(dt, mando) {
    if (J.estado === 'cuenta') { J.cuenta -= dt; const n = Math.ceil(J.cuenta - .6); if (n < pitido && n >= 0) { pitido = n; son.pita(n === 0); } $('cuenta').hidden = n > 3; $('cuenta').textContent = n > 0 ? n : 'Ya'; if (n <= 0) { J.estado = 'marcha'; J.trasSalida = .8; } else { fis.rpm += ((900 + mando.gas * 4200) - fis.rpm) * Math.min(1, dt * 6); fis.gas = mando.gas; } }
    else if (J.estado === 'marcha') { J.t += dt; if (J.trasSalida > 0 && (J.trasSalida -= dt) <= 0) $('cuenta').hidden = true; conPiloto(dt, J.salida > 0 ? { gas: 0, freno: .6 } : mando); seguirRuta(dt); if (J.estado === 'marcha' && !(J.salida > 0)) avisar(); }
    else if (J.estado === 'meta') conPiloto(dt, { gas: 0, freno: .7 });
  }
  let ult = performance.now(), lento = 0, tAgua = 0;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro); const real = (ahora - ult) / 1000; ult = ahora; const dt = Math.min(.05, Math.max(0, real)), activo = ['cuenta', 'marcha', 'meta'].includes(J.estado);
    son.actualizar(fis, activo); const mando = J.mando ? J.mando() : ctl.leer(); if (!activo) return;
    mover(dt, mando); dibujar(dt);
    lento = lento * .97 + real * .03; if (lento > 1 / 38 && pr > .8 && J.t > 3) { pr = Math.max(.8, pr * .85); lento = 1 / 60; medir(); } // si va justo, baja la resolución
  }
  function dibujar(dt) {
    coche.actualizar(fis, 1 - Math.exp(-dt * 22)); encuadrar(dt); hud.actualizar(fis, J.s, J.t, nombreVista());
    if (J.freno) { cam.updateMatrixWorld(); pt.set(fis.x, fis.y + 1.6, fis.z).project(cam); hud.senal(J.freno, (pt.x * .5 + .5) * innerWidth, (.5 - pt.y * .5) * innerHeight); } else hud.senal(null);
    const foco = J.camara < VISTAS.length ? maq.foco : cam.position;
    terreno.actualizar(foco, 1); veg.actualizar(foco, dt, 1); hierba.actualizar(foco, 2); polvo.actualizar(fis, dt); huellas.actualizar(fis);
    cielo.position.copy(cam.position); tAgua += dt; agua.material.uniforms.t.value = tAgua; cielo.material.uniforms.t.value = tAgua;
    const P = SOMBRA * 2 / 4096 * 4, ad = J.camara < VISTAS.length ? 0 : 28; sol.target.position.set(Math.round((foco.x - Math.sin(rumboCam) * ad) / P) * P, Math.round(fis.y), Math.round((foco.z - Math.cos(rumboCam) * ad) / P) * P); sol.position.copy(sol.target.position).addScaledVector(SOL, 200);
    maq.dibujar();
  }
  carga(1); estado('menu'); requestAnimationFrame(cuadro);
  window.__juego = { J, fis, rutas, get mundo() { return mundo; }, conducir, mover, dibujar, gl, cam, esc, coche, colocar, maq };
}
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const ejeQuePatina = (f) => f.patina > .7 && f.gas > .1 && f.derrape < .3 ? -COCHE.a : COCHE.b; // tracción delantera: con gas patinan las de delante; al derrapar, las de atrás
function crearPolvo(esc) { // tierra al pisar fuera y humo al derrapar
  const N = 160, p = new Float32Array(N * 3), d = new Float32Array(N * 3), vel = new Float32Array(N * 3); let k = 0, ac = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('d', new THREE.BufferAttribute(d, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: `attribute vec3 d; varying vec3 v; void main(){ v=d; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize = d.x>0. ? (1.-d.x)*900./-q.z+160./-q.z : 0.; }`, fragmentShader: `varying vec3 v; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,r)*v.x*v.y; if(a<.004) discard; gl_FragColor=vec4(mix(vec3(.50,.42,.31),vec3(.80),v.z),a); }` })); m.frustumCulled = false; esc.add(m);
  return { actualizar(f, dt) {
    const v = Math.abs(f.velocidad), tierra = f.firme !== 'asfalto', n = f.aire ? 0 : tierra ? Math.min(1, v / 14) : Math.max(f.derrape - .35, v > 2 ? f.patina - .6 : 0); ac += Math.max(0, n) * dt * 55;
    const s = Math.sin(f.rumbo), c = Math.cos(f.rumbo), eje = ejeQuePatina(f);
    while (ac > 1) { ac--; const i = k++ % N, l = k % 2 ? .7 : -.7; p.set([f.x + s * eje + c * l, f.y + .15, f.z + c * eje - s * l], i * 3); vel.set([f.vx * .22 + Math.random() - .5, .5 + Math.random() * .7, f.vz * .22 + Math.random() - .5], i * 3); d.set([1, tierra ? .38 : .2, tierra ? 0 : 1], i * 3); }
    for (let i = 0; i < N; i++) if (d[i * 3] > 0) { d[i * 3] = Math.max(0, d[i * 3] - dt * .95); for (let a = 0; a < 3; a++) p[i * 3 + a] += vel[i * 3 + a] * dt; }
    g.attributes.position.needsUpdate = g.attributes.d.needsUpdate = true;
  } };
}
function crearHuellas(esc) {
  const N = 900, p = new Float32Array(N * 12), o = new Float32Array(N * 4), idx = []; for (let i = 0; i < N; i++) { const a = i * 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('o', new THREE.BufferAttribute(o, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, vertexShader: `attribute float o; varying float v; void main(){ v=o; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying float v; void main(){ gl_FragColor=vec4(.03,.03,.035,v*.5); }` })); m.frustumCulled = false; esc.add(m); let k = 0, antes = 0; const ult = [null, null];
  return { limpiar() { o.fill(0); ult[0] = ult[1] = null; g.attributes.o.needsUpdate = true; }, actualizar(f) {
    const on = !f.aire && f.firme === 'asfalto' && (f.derrape > .3 || (f.patina > .7 && Math.abs(f.velocidad) > 1)); const s = Math.sin(f.rumbo), c = Math.cos(f.rumbo); const eje = ejeQuePatina(f); if (eje !== antes) { antes = eje; ult[0] = ult[1] = null; }
    [-.7, .7].forEach((l, j) => { if (!on) { ult[j] = null; return; } const e = [-.09, .09].map(w => { const x = f.x + s * eje + c * (l + w), z = f.z + c * eje - s * (l + w); return [x, f.y + .07 - Math.sin(f.pend) * eje, z]; }), a = ult[j]; if (a && Math.hypot(e[0][0] - a[0][0], e[0][2] - a[0][2]) < .35) return; if (a) { const i = k++ % N; p.set([...a[0], ...a[1], ...e[0], ...e[1]], i * 12); o.fill(1, i * 4, i * 4 + 4); g.attributes.position.needsUpdate = g.attributes.o.needsUpdate = true; } ult[j] = e; });
  } };
}
arrancar().catch((e) => { console.error(e); const c = $('carga'); c.hidden = false; c.firstElementChild.textContent = /webgl/i.test(e.message) ? 'Este navegador no tiene WebGL activado, y el juego lo necesita.' : 'No se ha podido cargar el juego. Recarga la página.'; });
