import '@fontsource-variable/archivo/wdth.css'; import '@fontsource/overpass/latin-700.css'; import '@fontsource/overpass/latin-800.css'; // Overpass, solo para las señales y los carteles
import './estilo.css';
import * as THREE from 'three';
import { cargarZonas, cargarRelieve } from './mundo.js';
import { Fisica, COCHE } from './fisica.js';
import { Terreno, crearHorizonte } from './terreno.js';
import { Suelo } from './suelo.js';
import { Vegetacion, Hierba, aire } from './vegetacion.js';
import { moverNubes, sinNubes } from './nubes.js';
import { Lejanas, bultos, sinLejanas } from './lejanas.js';
import { SombraGuardada } from './guardada.js';
import { Reflejo, sinReflejo } from './reflejo.js';
import { crearCielo, crearAgua, ponerLuz, SOL, BRUMA } from './cielo.js';
import { nieve, prepararNieve, crearNieve, nevarGrupo, sombrasSuaves } from './nieve.js';
import { Espejo, crearVentisca } from './efectos.js';
import { crearVias, crearPueblos, arco, letrero, chocarVia, despejado } from './via.js';
import { cargarFirmes, hojas } from './firmes.js';
import { asentar } from './asentar.js';
import { crearCalles } from './calle.js';
import { traerCalles } from './hechas.js';
import { crearFlota, reserva } from './modelos.js';
import { crearGaraje, crearSelector, elegido } from './garaje.js';
import { crearRetrato } from './retrato.js';
import { crearControles } from './controles.js';
import { crearMovil } from './movil.js';
import { Sonido } from './sonido.js';
import { ruido } from './texturas.js';
import { Maqueta, VISTAS, agujero } from './maqueta.js';
import { crearRitmo, crearVigia } from './ritmo.js';
import { movil } from './ligero.js';
import { recortar, Lejania } from './recorte.js';
import { crearRastro } from './rastro.js';
import { guiar, proximaFrenada, situar } from './piloto.js';
import { crearCarrera } from './carrera.js';
import { crearMenu, crearHud, cartel, carga, crono, marcas, km, estacion } from './interfaz.js';

const $ = (i) => document.getElementById(i);
const J = { estado: 'menu', ruta: null, s: 0, t: 0, cuenta: 0, camara: 0, lado: .47, por: null }; // lado: carril derecho, en partes de la media calzada; por: el atajo por el que va, { v, s }
const SOMBRA = 90, SOMBRA_CERCA = movil ? 90 : 56, MAPA_SOMBRA = movil ? 2048 : 4096, CAMARAS = [...VISTAS.map(v => v.nombre), 'Desde atrás', 'Desde dentro'], nombreVista = () => CAMARAS[J.camara];
const TRASERA = VISTAS.length; // «Desde atrás»: con ella se empieza siempre
const espera = () => new Promise(r => setTimeout(r));

async function arrancar() {
  const gl = new THREE.WebGLRenderer({ canvas: $('lienzo'), antialias: true, powerPreference: 'high-performance' });
  let pr = Math.min(devicePixelRatio, movil ? 1.4 : 1.75);
  gl.setPixelRatio(pr); gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;

  let hechos = 0; const suma = () => carga(++hechos / 12);
  const cargador = new THREE.TextureLoader(), tex = async (f) => { const t = await cargador.loadAsync('./datos/' + f); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const [zonas] = await Promise.all([cargarZonas(suma), document.fonts.load('800 84px Overpass').catch(() => {}), document.fonts.load('700 84px Overpass').catch(() => {})]);

  const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .25, 26000);
  esc.fog = new THREE.FogExp2(BRUMA, .00013);
  const cielo = crearCielo(); esc.add(cielo);
  const hemi = new THREE.HemisphereLight(), sol = new THREE.DirectionalLight(), faro = new THREE.SpotLight(0xffe2b0, 40, 60, .42, .8, 1.6), entornos = {}, suaves = !movil && sombrasSuaves({ ancho: SOMBRA * 2, fondo: 410 }); esc.environmentIntensity = .7; esc.add(hemi, faro, faro.target);
  if (suaves) gl.shadowMap.type = THREE.BasicShadowMap; // la variante que sombrasSuaves cambia por la de penumbra; vale también para el garaje
  const lejanas = new Lejanas(gl, movil);
  let maq, fis, luz;
  // Cambia luz, cielo y suelo entre la tarde seca, el atardecer y la nevada. Se llama al preparar cada salida, con todo ya montado
  function ponerEstacion(id) {
    const L = luz = ponerLuz(id), nv = id === 'nevada'; if (nv) crearNieve(); nieve.value = +nv; maq?.suave.olvidar(); esc.fog.color.copy(BRUMA); esc.fog.density = L.densidad; hemi.color.set(L.arriba); hemi.groundColor.set(L.abajo); hemi.intensity = L.relleno; sol.color.set(L.directa[0]); sol.intensity = L.directa[1]; faro.visible = nv; if (maq?.rayos) maq.rayos.fuerza = L.rayos || 0;
    if (!entornos[id]) { // reflejos del cielo para la pintura y las lunas
      const e = new THREE.Scene(), c = crearCielo({ value: { x: 0, y: 0, z: 0, w: 0 } }); c.material.uniforms.disco.value = 0; e.add(c, new THREE.Mesh(new THREE.SphereGeometry(9, 32, 12, 0, 6.3, Math.PI * .5, Math.PI * .5), new THREE.MeshBasicMaterial({ color: L.suelo, side: THREE.BackSide })));
      const p = new THREE.PMREMGenerator(gl); entornos[id] = p.fromScene(e, .01).texture; p.dispose();
    }
    esc.environment = entornos[id];
  }
  sol.castShadow = true; sol.shadow.mapSize.set(MAPA_SOMBRA, MAPA_SOMBRA); sol.shadow.bias = -.0004; sol.shadow.normalBias = .05;
  Object.assign(sol.shadow.camera, { left: -SOMBRA, right: SOMBRA, top: SOMBRA, bottom: -SOMBRA, near: 10, far: 420 }); esc.add(sol, sol.target); const guardada = new SombraGuardada(gl, sol); guardada.activa = !movil;
  await cargarFirmes(movil); const nz = ruido(); prepararNieve(nz); ponerEstacion('seca');
  const hoja = hojas(), rutas = zonas.flatMap(z => z.mundo.rutas).filter(r => !r.pronto), aMenu = rutas.length > 1 ? 'Cambiar de ruta' : 'Volver al menú';
  let mundo, agua, terreno, veg, hierba, rodales, lejania; // escenario de la zona activa
  // Cada zona se construye la primera vez que se conduce en ella y luego solo se muestra u oculta
  async function montar(z, avance = () => {}) {
    const m = z.mundo, g = new THREE.Group(), [, suelo, lejos, hechas] = await Promise.all([cargarRelieve(z, avance), tex(z.dir + 'suelo.webp'), tex(z.dir + 'horizonte.webp'), z.detalle && traerCalles(z.dir)]); avance(); await espera();
    for (const d of z.detalle || []) asentar(m, d);
    crearPueblos(m, g); const plantado = crearCalles(m, g, hoja, nz, hechas); await espera();
    const e = { agua: crearAgua(m, nz), terreno: new Terreno(m, g, suelo, nz), veg: new Vegetacion(m, g, gl, hoja, nz, movil ? .6 : 1), hierba: new Hierba(m, g, movil ? .5 : 1) }; e.rodales = [...e.veg.rodales, ...plantado]; g.add(crearHorizonte(m, lejos), e.agua);
    crearVias(m, g, e.terreno.mat, nz); e.suelo = new Suelo(m, g, e.terreno, e.veg); avance();
    for (const [id, s, t] of z.letreros) { const r = m.rutas.find(r => r.id === id); g.add(letrero(m, r.via, r.ini + s, t)); }
    nevarGrupo(g); g.traverse(o => { if (!e.hierba.libres.includes(o)) { o.updateMatrix(); o.matrixAutoUpdate = false; } }); // nada de esto se mueve: no hace falta recalcular dónde está
    e.lejania = new Lejania(g); e.bultos = bultos(g, plantado); g.visible = false; esc.add(g); z.escena = Object.assign(e, { g });
  }
  function activar(z) {
    for (const o of zonas) if (o.escena) o.escena.g.visible = o === z;
    mundo = z.mundo; ({ agua, terreno, veg, hierba, rodales, lejania } = z.escena); if (maq) maq.m = mundo; if (fis) fis.m = mundo;
  }
  await montar(rutas[0].zona, suma); activar(rutas[0].zona);
  maq = new Maqueta(gl, esc, cam, mundo, movil); if (suaves) maq.rayos.sol = sol; await espera(); // sin la penumbra, los rayos no pueden leer el mapa de sombras
  const coche = crearFlota(), garaje = crearGaraje(gl, coche, suaves); await coche.usar(elegido.modelo).catch(e => { console.warn('Sale el coche de reserva:', e); return coche.usar(reserva(elegido.modelo)); }); suma();

  fis = new Fisica(mundo); fis.obstaculos = (x, z, r, f) => { chocarVia(mundo, x, z, r, (nx, nz, d) => f(nx, nz, d, true)); veg.chocar(x, z, r, f); }; // contra hierro o piedra saltan chispas
  const son = new Sonido(), hud = crearHud(), arcos = new THREE.Group(); esc.add(arcos);
  const rastro = crearRastro(esc, nz, (x, z) => mundo.altura(x, z)), ventisca = crearVentisca(esc, SOL), espejo = movil ? null : new Espejo(gl), reflejo = movil ? null : new Reflejo(gl);

  const estado = (e) => { J.estado = e; menu.mostrar(e === 'menu'); selector.mostrar(e === 'garaje'); retrato.mostrar(e === 'menu'); hud.mostrar(!['menu', 'garaje', 'cargando', 'volar'].includes(e)); dev?.mostrar(e === 'volar'); if (['menu', 'garaje', 'cargando'].includes(e)) $('cuenta').hidden = true; const vivo = e === 'marcha' || e === 'cuenta'; $('tactil').hidden = !(ctl.tactil && vivo); if (!vivo) ctl.soltar(); tel?.despierta(vivo); };
  const colocar = (s, lado = J.lado) => { const p = J.por ? mundo.punto(J.por.v, J.por.s) : mundo.punto(J.ruta.via, s, lado * mundo.semi(J.ruta.via, s)); fis.colocar(p.x, p.z, Math.atan2(-p.tx, -p.tz)); J.s = s; camReinicia = true; };
  let camReinicia = true, dev = null;

  // Deja la ruta lista y cargada, con el coche en el punto s
  async function preparar(r, s, lado) {
    esc.add(coche.raiz); J.ruta = r; J.t = 0; if (frenado) { frenado = false; toca = crearRitmo(60); } vigia.olvidar(); lento = 1 / 60; estado('cargando'); carga(.05, 'Preparando la carretera…'); await espera();
    if (!r.zona.escena) { let n = 0; try { await montar(r.zona, () => carga(++n / 5 * .5)); } catch (e) { console.error(e); carga(1); estado('menu'); dev?.cerrar(); cartel('Sin carretera', 'No se han podido cargar los datos de esta ruta. Comprueba la conexión y vuelve a intentarlo.', [['Volver', () => {}]]); return false; } }
    if (mundo !== r.zona.mundo) activar(r.zona); ponerEstacion(carrera.corre && carrera.cielo || estacion.modo); ventisca.limpiar();
    arcos.clear(); arcos.add(arco(mundo, r.via, r.ini + 8, 'Salida'), arco(mundo, r.via, r.fin, 'Meta'));
    J.por = null; colocar(s, lado); maq.reinicia = true; J.salida = 0; J.salidas = 0; J.freno = null; hud.senal(null); coche.actualizar(fis); const ojo = new THREE.Vector3(fis.x, fis.y + 2, fis.z);
    let max = 1; for (;;) { const t0 = performance.now(); let q; do q = terreno.actualizar(ojo, 4) + veg.actualizar(ojo, 0, 4) + hierba.actualizar(ojo, 8); while (q && performance.now() - t0 < 40); max = Math.max(max, q); if (!q) break; carga(Math.min(.98, 1 - q / max)); await espera(); }
    r.zona.escena.suelo.actualizar(gl, ojo); lejanas.actualizar(ojo, r.zona.escena, SOL, true); if (carrera.corre) await carrera.alinear(r); await maq.precompilar(); return true;
  }
  async function conducir(r, desde = null) { // con `desde` es una prueba a mitad de ruta y no cuenta para los tiempos
    son.iniciar(); tel?.completa(); if (!await preparar(r, desde ?? r.ini)) return; J.desde = desde; J.camara = TRASERA;
    hud.ruta(r, coche.modelo.cuadro, desde ?? r.ini); hud.aviso(''); rastro.limpiar(); encuadrar(0, fis); dibujar(0); carga(1); estado('cuenta'); J.cuenta = 3.6; pitido = 4;
  }
  // Con amigos: se carga todo y se espera a los demás con la pantalla de carga puesta; `salir` llega cuando están todos
  async function prepararJuntos(r, { s, lado }) {
    cartel(); garaje.cerrar(); son.iniciar(); if (!await preparar(r, s, lado)) return false; J.desde = null; J.camara = TRASERA;
    hud.ruta(r, coche.modelo.cuadro); hud.aviso(''); rastro.limpiar(); carga(.99, 'Esperando a los demás…'); return true;
  }
  function salirJuntos() { encuadrar(0, fis); dibujar(0); carga(1); estado('cuenta'); J.cuenta = 3.6; pitido = 4; }
  let pitido = 4, antesDeVolar = null;
  async function volar(r, en) {
    if (carrera.dentro) return;
    if (J.estado !== 'volar') antesDeVolar = ['marcha', 'cuenta'].includes(J.estado) ? J.estado : J.estado === 'pausa' ? (J.cuenta > .6 ? 'cuenta' : 'marcha') : null; cartel(); $('cuenta').hidden = true;
    if (J.ruta !== r || !antesDeVolar) { antesDeVolar = null; if (!await preparar(r, r.ini)) return; carga(1); } else en ??= [J.s];
    maq.quitar(); hud.senal(null); estado('volar'); dev.abrir(en);
  }
  function dejarDeVolar() { dev.cerrar(); camReinicia = maq.reinicia = true; estado(antesDeVolar || 'menu'); }
  const accion = (a) => {
    const vivo = J.estado === 'marcha' || J.estado === 'cuenta';
    if (a === 'jugando') return vivo;
    if (J.estado === 'volar') { if (a === 'pausa') dejarDeVolar(); return; }
    if (J.estado === 'garaje') { if (a === 'pausa' || a === 'volver') cerrarGaraje(); return; }
    if (a === 'volver' && J.estado === 'marcha') { J.salida = 0; colocar(J.s); }
    if (a === 'camara' && vivo) { J.camara = (J.camara + 1) % CAMARAS.length; camReinicia = true; }
    if (a === 'sonido') son.mudo = !son.mudo;
    if (a === 'pausa' && carrera.corre) { if (vivo) { if ($('cartel').hidden) pausaJuntos(); else cartel(); } }
    else if (a === 'pausa') { if (vivo) { const antes = J.estado; estado('pausa'); J.seguir = () => { cartel(); son.iniciar(); tel?.completa(); estado(antes); }; pausa(); } else if (J.estado === 'pausa') J.seguir(); }
  };
  const pausa = () => cartel('Pausa', `${J.ruta.nombre}, ${crono(J.t)}`, [['Seguir', J.seguir], ['Empezar de nuevo', () => conducir(J.ruta, J.desde)], [aMenu, () => estado('menu')],
    ...(movil ? [[son.mudo ? 'Poner sonido' : 'Quitar sonido', () => { son.mudo = !son.mudo; pausa(); }]] : [])]); // sin teclado no hay tecla M
  const pausaJuntos = () => { ctl.soltar(); cartel('Menú', 'La carrera no se para: los demás siguen corriendo.', [['Seguir', () => tel?.completa()], ['Abandonar', carrera.retirarse], ...(movil ? [[son.mudo ? 'Poner sonido' : 'Quitar sonido', () => { son.mudo = !son.mudo; }]] : [])]); };
  const ctl = crearControles(accion), tel = movil ? crearMovil(() => { if (accion('jugando')) accion('pausa'); }) : null; $('pausa').onclick = () => { accion('pausa'); };
  for (const b of $('atajos').children) b.onclick = () => accion(b.dataset.a);
  const abrirGaraje = () => { estado('garaje'); garaje.abrir(); }, retrato = crearRetrato(gl, coche, garaje, abrirGaraje), menu = crearMenu(zonas, conducir, retrato.seguir, (v) => carrera.ponerCielo(v)), cerrarGaraje = () => { garaje.cerrar(); estado('menu'); };
  const selector = crearSelector(coche, garaje, retrato, abrirGaraje, cerrarGaraje, (m) => cartel('Coche sin cargar', `No se ha podido bajar el ${m.nombre}. Comprueba la conexión y vuelve a elegirlo.`, [['Volver', () => {}]]), () => carrera.cambiar());
  const carrera = crearCarrera({ J, flota: coche, esc, cam, maq, menu, hud, rutas, yo: () => ({ modelo: coche.modelo.id, color: elegido.color(coche.modelo).id }), empezar: prepararJuntos, salir: salirJuntos, parar: () => { hud.senal(null); estado('meta'); }, alMenu: () => estado('menu') });
  $('apunto').addEventListener('click', () => { son.iniciar(); tel?.completa(); }); // el sonido y la pantalla completa solo se pueden pedir dentro de un toque
  document.addEventListener('visibilitychange', () => { if (document.hidden && !carrera.corre && accion('jugando')) accion('pausa'); son.dormir(document.hidden); });
  $('lienzo').addEventListener('webglcontextlost', () => { if (accion('jugando')) accion('pausa'); cartel('Se ha perdido la imagen', 'El sistema ha cerrado los gráficos del juego para liberar memoria. Tus tiempos están guardados.', [['Recargar', () => location.reload()]]); });

  function llegada() {
    if (carrera.corre) { const m = marcas.leer(J.ruta.id); if (!m || J.t < m) marcas.poner(J.ruta.id, J.t); son.pita(true); hud.senal(null); estado('meta'); cartel(); carrera.llegar(J.t); return; }
    if (J.desde != null) { son.pita(true); hud.senal(null); estado('meta'); cartel('Meta', 'Has empezado a mitad de ruta, así que este tiempo no cuenta.', [['Repetir', () => conducir(J.ruta, J.desde)], ['Ruta entera', () => conducir(J.ruta)], [aMenu, () => estado('menu')]]); return; }
    const id = J.ruta.id, antes = marcas.leer(id), mejor = !antes || J.t < antes; if (mejor) marcas.poner(id, J.t); son.pita(true); hud.senal(null); estado('meta');
    const med = ((J.ruta.fin - J.ruta.ini) / J.t * 3.6).toFixed(0);
    const txt = !antes ? `Media de ${med} km/h.\nEs tu primer tiempo en esta ruta.` : mejor ? `Media de ${med} km/h.\nMejoras tu tiempo en ${crono(antes - J.t)}.` : `Media de ${med} km/h.\nTe quedas a ${crono(J.t - antes)} de tu mejor tiempo.`;
    const fallos = J.salidas ? `\n${J.salidas === 1 ? 'Una salida' : J.salidas + ' salidas'} de carretera.` : '\nSin salirte ni una vez.';
    const sig = rutas[(rutas.indexOf(J.ruta) + 1) % rutas.length];
    setTimeout(() => { if (J.estado === 'meta') cartel(crono(J.t), txt + fallos, [['Repetir', () => conducir(J.ruta)], ...(sig === J.ruta ? [] : [[sig.nombre, () => conducir(sig)]]), [aMenu, () => estado('menu')]]); }, 1600);
  }
  const sigue = () => J.por ? [J.por.v, J.por.s] : [J.ruta.via, J.s]; // la vía que lleva debajo
  function seguirRuta(dt) {
    if (J.salida > 0) { if ((J.salida -= dt) <= 0) { hud.aviso(''); colocar(J.s); } return; }
    const { s, por, fuera } = situar(mundo, J.ruta.via, J.s, fis.x, fis.z); J.s = s; if (!fuera) J.por = por;
    // hay margen para volver a la carretera por tu cuenta
    if (fuera || fis.golpe > .8 || fis.y < mundo.nivelEn(fis.x, fis.z) - .5) { // se ha salido
      J.salida = 1.9; J.salidas++; hud.senal(J.freno = null); hud.aviso(`Te has salido en el km ${km(J.s - J.ruta.ini)}`); return;
    }
    if (J.s >= J.ruta.fin) llegada();
  }

  const ojo = new THREE.Vector3(), mira = new THREE.Vector3(), q = new THREE.Vector3(); let rumboCam = 0, rumboVe = 0, yCam = 0, temblor = 0, salva = 0; // salva: lo que sube la cámara para no meterse en una casa; rumboVe: hacia donde mira la cámara, con lo que se haya girado a mano
  function encuadrar(dt, fis) {
    if (J.camara < VISTAS.length) { maq.encuadrar(dt, J.camara, fis, ...sigue()); return; }
    maq.quitar();
    const v = Math.abs(fis.velocidad), rapido = Math.min(1, v / 45);
    const marcha = v > 3 ? Math.atan2(-fis.vx, -fis.vz) : fis.rumbo; let obj = fis.velocidad < -1 ? fis.rumbo : fis.rumbo + ang(marcha - fis.rumbo) * .45;
    const a = maq.arrastre; if (camReinicia) { rumboCam = obj; yCam = fis.y; a.giro = a.alza = salva = 0; camReinicia = false; } rumboCam += ang(obj - rumboCam) * (1 - Math.exp(-dt * 5.5)); yCam += (fis.y - yCam) * (1 - Math.exp(-dt * 12));
    temblor = Math.max(fis.golpe * .12, temblor * Math.exp(-dt * 8), (fis.firme === 'campo' ? .02 : fis.firme === 'grava' ? .008 : 0) * rapido); const tb = () => (Math.random() - .5) * temblor;
    rumboVe = rumboCam;
    if (J.camara === VISTAS.length) { // arrastrar la hace rodear el coche; desde más alto mira más cerca, para no perderlo por abajo
      maq.recoger(dt, v); rumboVe += a.giro; const D = 5.1 + rapido * .7, R = Math.hypot(1.72, D), base = Math.atan2(1.72, D), s = Math.sin(rumboVe), c = Math.cos(rumboVe), llano = R * Math.cos(base + a.alza);
      const falta = Math.abs(a.giro) < .15 ? 0 : Math.max(0, Math.acos(despejado(mundo, fis.x, fis.z, s, c, llano, R * Math.sin(base + a.alza)) / R) - base - a.alza); salva += (falta - salva) * (1 - Math.exp(-dt * (falta > salva ? 14 : 3)));
      const alza = a.alza + salva, d = R * Math.cos(base + alza), h = R * Math.sin(base + alza), lejos = 6 * Math.max(.05, 1 - Math.max(0, alza) * 1.5);
      ojo.set(fis.x + s * d, yCam + h, fis.z + c * d); const suelo = mundo.altura(ojo.x, ojo.z) + .7; if (ojo.y < suelo) ojo.y = suelo;
      mira.set(fis.x - s * lejos, yCam + 1.0 + Math.tan(fis.pend) * lejos * .8 * Math.cos(a.giro), fis.z - c * lejos); if (movil && cam.aspect > 1) mira.y -= .9; cam.position.copy(ojo).add(q.set(tb(), tb(), tb())); cam.up.set(0, 1, 0); cam.lookAt(mira); cam.fov = 58 + rapido * 13;
    } else { coche.caja.updateWorldMatrix(true, false); cam.position.set(...(coche.ojo ?? [0, 1.13, -.72])).applyMatrix4(coche.caja.matrixWorld).add(q.set(tb(), tb(), tb())); mira.set(0, .98, -10).applyMatrix4(coche.caja.matrixWorld); cam.up.set(0, 1, 0).transformDirection(coche.caja.matrixWorld); cam.lookAt(mira); cam.fov = 68 + rapido * 8; }
    if (cam.aspect < 1) cam.fov = Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.min(1.5, 1 / cam.aspect)) * 360 / Math.PI; // de pie, el coche no llena el ancho y se ven las cunetas
    cam.updateProjectionMatrix();
  }
  const medir = () => { const w = innerWidth, h = innerHeight; gl.setPixelRatio(pr); gl.setSize(w, h, false); maq.medir(w, h, pr); espejo?.medir(w, h, pr); ventisca.medir(h * pr); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', medir); medir();

  // Al salirse y tras la meta, el coche se para solo siguiendo la carretera; ya parado, no rueda cuesta abajo
  const parar = (dt, freno) => {
    const anda = fis.velocidad > .9; if (Math.abs(fis.velocidad) <= .9) fis.vx = fis.vz = fis.giro = 0;
    fis.avanzar(dt, { giro: guiar(fis, mundo, ...sigue()), gas: 0, freno: anda ? freno : 0, mano: false, fino: true });
  };
  function avisar() {
    const f = proximaFrenada(mundo, ...sigue(), Math.max(0, fis.velocidad + Math.max(0, fis.axLargo) * .7)); // cuenta con lo que aún va a acelerar
    if (f.exige > (J.freno ? 2.2 : 3.6)) J.freno = { kmh: Math.max(20, Math.round(f.paso * .36) * 10), lado: f.lado, urge: f.exige > 6.5 }; else J.freno = null;
  }
  const pt = new THREE.Vector3();
  function mover(dt, mando) {
    if (J.estado === 'cuenta') { J.cuenta = carrera.corre ? carrera.falta() + .6 : J.cuenta - dt; const n = Math.ceil(J.cuenta - .6); if (n < pitido && n >= 0) { pitido = n; son.pita(n === 0); } $('cuenta').hidden = n > 3; $('cuenta').textContent = n > 0 ? n : 'Ya'; if (n <= 0) { J.estado = 'marcha'; J.trasSalida = .8; } else { fis.rpm += ((900 + mando.gas * 4200) - fis.rpm) * Math.min(1, dt * 6); fis.gas = mando.gas; } }
    else if (J.estado === 'marcha') { J.t = carrera.corre ? Math.max(0, -carrera.falta()) : J.t + dt; if (J.trasSalida > 0 && (J.trasSalida -= dt) <= 0) $('cuenta').hidden = true; if (J.salida > 0) parar(dt, .6); else fis.avanzar(dt, mando); seguirRuta(dt); if (J.estado === 'marcha' && !(J.salida > 0)) avisar(); }
    else if (J.estado === 'meta') parar(dt, .7);
  }
  let toca = crearRitmo(60), frenado = false; const vigia = crearVigia(), MINIMO = movil ? 1 : .8; let ult = performance.now(), lento = 0, tAgua = 0;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro); if (!toca(ahora)) return; const real = (ahora - ult) / 1000; ult = ahora; const dt = Math.min(.05, Math.max(0, real)), activo = ['cuenta', 'marcha', 'meta'].includes(J.estado);
    son.actualizar(fis, activo); const leido = ctl.leer(), mando = J.mando ? J.mando() : carrera.corre && !$('cartel').hidden ? QUIETO : leido; if (J.estado === 'garaje') { sinNubes(); sinLejanas(); sinReflejo(); garaje.dibujar(dt); } if (J.estado === 'volar') dibujar(dt); if (!activo) return;
    mover(dt, mando); dibujar(dt);
    if (movil) { // si llegan tarde muchos fotogramas, baja la resolución; y si no basta, mejor menos fps pero siempre iguales, hasta la próxima salida
      if (J.t <= 2) vigia.olvidar(); else if (vigia(real * 1000, toca.toca())) { if (pr > MINIMO) { pr = Math.max(MINIMO, pr * .85); medir(); } else if (toca.frenar()) frenado = true; }
    } else { lento = lento * .97 + Math.min(real, 1 / 15) * .03; if (lento > 1 / 38 && J.t > 3 && pr > MINIMO) { pr = Math.max(MINIMO, pr * .85); lento = 1 / 60; medir(); } }
  }
  function dibujar(dt) {
    const f = fis.vista(); // posición suavizada, solo para dibujar
    const vuela = J.estado === 'volar'; if (vuela) dev.mover(dt); else { coche.actualizar(f, 1 - Math.exp(-dt * 22)); encuadrar(dt, f); hud.actualizar(f, J.s, J.t, nombreVista()); if (carrera.corre) carrera.cuadro(f); }
    if (J.freno && !vuela) { cam.updateMatrixWorld(); pt.set(f.x, f.y + 1.6, f.z).project(cam); hud.senal(J.freno, (pt.x * .5 + .5) * innerWidth, (.5 - pt.y * .5) * innerHeight); } else hud.senal(null);
    const foco = vuela ? dev.foco : J.camara < VISTAS.length ? maq.foco : cam.position;
    terreno.actualizar(foco, vuela ? 3 : 1); veg.actualizar(foco, dt, vuela ? 2 : 1); hierba.actualizar(foco); aire.t.value += dt; aire.coche.value.set(f.x, f.z, vuela ? 0 : fis.velocidad); aire.rumbo.value.set(-Math.sin(f.rumbo), -Math.cos(f.rumbo)); ventisca.actualizar(f, vuela ? 0 : dt, [-COCHE.a, COCHE.b]); rastro.actualizar(f, dt, fis.toque); fis.toque = null;
    cielo.position.copy(cam.position); tAgua += dt; moverNubes(dt, luz.nubes); agua.material.uniforms.t.value = tAgua;
    const dentro = !vuela && J.camara >= VISTAS.length, S = vuela ? dev.sombra : dentro ? SOMBRA_CERCA : SOMBRA, P = S * 2 / MAPA_SOMBRA * 4, ad = dentro ? Math.min(28, S * .6) : 0; // de más lejos se encarga la sombra lejana
    if (suaves) sol.shadow.radius = SOMBRA / S * (nieve.value ? 1 : -1); if (sol.shadow.camera.right !== S) { Object.assign(sol.shadow.camera, { left: -S, right: S, top: S, bottom: -S, far: 420 * S / SOMBRA }); sol.shadow.camera.updateProjectionMatrix(); } // volando alto, la sombra abarca más
    const sx = foco.x - Math.sin(rumboVe) * ad, sz = foco.z - Math.cos(rumboVe) * ad; if (guardada.toca(sx, sz, S, vuela ? '' : [S, J.ruta.zona.dir, veg.puestas, SOL.x, SOL.y].join(), [coche.raiz, ...carrera.raices])) { // volando se puede estar retocando el sitio
      sol.target.position.set(Math.round(sx / P) * P, Math.round(vuela ? foco.y : fis.y), Math.round(sz / P) * P); sol.position.copy(sol.target.position).addScaledVector(SOL, 200 * S / SOMBRA);
    }
    J.ruta.zona.escena.suelo.actualizar(gl, foco); lejanas.actualizar(foco, J.ruta.zona.escena, SOL);
    recortar(rodales, cam, sol, espejo && nieve.value > 0 && !mundo.rios.length, !guardada.vale); lejanas.centrar(sol, sx, sz); lejania.actualizar(cam.position, vuela); // con reflejo en el lago, también hace falta lo que no se ve de frente
    coche.raiz.updateMatrixWorld(); faro.position.set(0, .8, -2).applyMatrix4(coche.raiz.matrixWorld); faro.target.position.set(0, -.2, -14).applyMatrix4(coche.raiz.matrixWorld);
    if (espejo) { const hueco = agujero.value.z; agujero.value.z = 0; if (!vuela) reflejo.dibujar(esc, pt.set(f.x, f.y + .8, f.z), veg, [coche.raiz, ...carrera.raices, ventisca.malla, ...hierba.libres, ...rodales.flatMap(r => r.vista.mallas)]); espejo.dibujar(esc, cam, mundo, agua, [ventisca.malla], nieve.value > 0); agujero.value.z = hueco; } // el corte de la maqueta no vale para el reflejo
    maq.dibujar(dt, !vuela && J.camara >= VISTAS.length ? coche.raiz.matrixWorld : null, coche.raiz.matrixWorld);
  }
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('volar')) {
    dev = (await import('./dev.js')).crearDev({ J, cam, esc, lienzo: gl.domElement, rutas, get mundo() { return mundo; }, elegida: () => menu.ruta, ir: volar, conducir: (r, s) => { dev.cerrar(); conducir(r, s); }, salir: dejarDeVolar });
  }
  carga(1); estado('menu'); requestAnimationFrame(cuadro); { const p = dev?.pedido(); if (p) volar(p.ruta, p.en); }
  window.__juego = { get luz() { return luz; }, J, fis, rutas, get mundo() { return mundo; }, conducir, volar, mover, dibujar, gl, cam, esc, coche, garaje, colocar, maq, ponerEstacion, guardada, lejanas, reflejo, carrera };
}
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), QUIETO = { giro: 0, gas: 0, freno: 0, mano: false, fino: false, dedo: false };

arrancar().catch((e) => { console.error(e); const c = $('carga'); c.hidden = false; c.firstElementChild.textContent = /webgl/i.test(e.message) ? 'Este navegador no tiene WebGL activado, y el juego lo necesita.' : 'No se ha podido cargar el juego. Recarga la página.'; });
