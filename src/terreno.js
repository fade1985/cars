// Terreno en árbol de cuadrantes: cuanto más cerca de la cámara, malla más fina.
import * as THREE from 'three';
import { enCalle } from './asentar.js';
import { usarGravilla, usarCampo } from './firmes.js';
import { NIEVE_PARS, usarNieve } from './nieve.js';
import { SUELO_PARS, usarSuelo } from './suelo.js';
import { movil } from './ligero.js';
const SEG = 50, NIVELES = [2000, 1000, 500, 250, 125]; // lado de las teselas en metros
const OBRA = 2; // ms por fotograma para levantar teselas
const PARTIR = movil ? [.7, .42] : [.95, .55]; // a cuántos lados de distancia se parte una tesela en otras más finas; la segunda, para pasar a la última

export class Terreno {
  constructor(mundo, grupo, suelo, ruido) {
    this.m = mundo; this.g = grupo; this.nodos = new Map(); this.cola = []; this.turno = 0; this.obra = null; this.hechas = 0; // obra: la tesela a medio levantar; hechas: cuántas van, para rehacer el mapa del suelo
    const tr = new Uint8Array(mundo.nm * mundo.nm * 4);
    for (let i = 0; i < mundo.nm * mundo.nm; i++) { tr[i * 4] = mundo.bosque[i]; tr[i * 4 + 1] = mundo.roca[i]; tr[i * 4 + 3] = 255; }
    const mascara = new THREE.DataTexture(tr, mundo.nm, mundo.nm); mascara.magFilter = mascara.minFilter = THREE.LinearFilter; mascara.needsUpdate = true;
    this.mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .35 });
    this.mat.userData.nieve = true;
    this.mat.onBeforeCompile = (s) => {
      usarNieve(s); usarSuelo(s); usarGravilla(s); usarCampo(s);
      Object.assign(s.uniforms, { suelo: { value: suelo }, ruido: { value: ruido }, masc: { value: mascara }, nivel: { value: mundo.nivel } }); // el nivel va como uniforme: Three comparte el programa entre zonas
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float nieve; attribute float via; attribute vec3 talud; varying float vVia; varying vec3 vP; varying vec3 vN;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + vec3(talud.y, 0., talud.z) * nieve);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += talud.x * nieve; vP = (modelMatrix*vec4(transformed,1.)).xyz; vN = normal; vVia = via;'); // talud: nieve amontonada en la cuneta
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float nivel; uniform sampler2D suelo, ruido, masc, prado, hojar, roque, gravilla, gravillaR; varying float vVia; varying vec3 vP; varying vec3 vN;' + NIEVE_PARS + SUELO_PARS)
        .replace('#include <map_fragment>', /* glsl */`
          vec2 u = (vP.xz + ${mundo.medio.toFixed(1)}) / ${(mundo.medio * 2).toFixed(1)};
          float dist = length(vP - cameraPosition), cer = exp(-dist*.012), med = exp(-dist*.0022);
          vec3 r1 = texture2D(ruido, vP.xz*.21).rgb, r2 = texture2D(ruido, vP.xz*.027).rgb, r3 = texture2D(ruido, vP.zx*.0061).rgb;
          vec2 uw = u + (r2.rg-.5)*.0011;
          vec3 sat = texture2D(suelo, vec2(uw.x, 1.-uw.y)).rgb; sat = pow(sat, vec3(1.3)) * .85;
          vec3 mk = texture2D(masc, uw).rgb;
          float pend = 1. - normalize(vN).y;
          float bos = smoothstep(.15,.5, mk.r);
          // la máscara «roca» viene del satélite y solo dice que ahí hay poco verde: es pasto seco, brezo y, a corros o en lo empinado, granito y jabre
          float seco = smoothstep(.3,.8, mk.g + (r2.g-.5)*.5), corro = smoothstep(.50,.66, r3.r*.55 + r2.r*.45 + (r1.r-.5)*.12);
          float roca = clamp(seco * corro * (1. - bos*.45) + smoothstep(.17,.36, pend + (r2.r-.5)*.30), 0., 1.);
          // cada textura se lee a dos escalas y girada para que no se note la repetición
          vec2 g1 = vP.xz / 2.8, g2 = mat2(.8, .6, -.6, .8) * vP.xz / 5.3; float mz = smoothstep(.35, .65, r2.g);
          vec3 pr = mix(texture2D(prado, g1).rgb, texture2D(prado, g2).rgb, mz), hj = mix(texture2D(hojar, g1).rgb, texture2D(hojar, g2).rgb, mz);
          // en lo empinado la roca se proyecta de lado, que desde arriba saldría estirada
          vec3 an = abs(normalize(vN)); float lado = smoothstep(.10,.20, pend), eje = smoothstep(.42,.58, an.x / (an.x + an.z + 1e-4));
          vec3 rq = vec3(.19), px = dFdx(vP), py = dFdy(vP); mat2 gi = mat2(.8, .6, -.6, .8); // solo se lee donde hay roca, y de lado solo en lo empinado; por eso el nivel de detalle va a mano
          if (roca > .001) {
            if (lado < .999) rq = mix(textureGrad(roque, vP.xz / 4.4, px.xz / 4.4, py.xz / 4.4).rgb, textureGrad(roque, gi * vP.xz / 7.7, gi * px.xz / 7.7, gi * py.xz / 7.7).rgb, mz);
            if (lado > .001) rq = mix(rq, mix(textureGrad(roque, vP.xy / 6., px.xy / 6., py.xy / 6.).rgb, textureGrad(roque, vP.zy / 6., px.zy / 6., py.zy / 6.).rgb, eje) * (.62 + .76*r2.b), lado);
          }
          if (lado > .001) { // la hierba y las hojas, igual
            pr = mix(pr, mix(textureGrad(prado, vP.xy / 2.8, px.xy / 2.8, py.xy / 2.8).rgb, textureGrad(prado, vP.zy / 2.8, px.zy / 2.8, py.zy / 2.8).rgb, eje), lado);
            hj = mix(hj, mix(textureGrad(hojar, vP.xy / 2.8, px.xy / 2.8, py.xy / 2.8).rgb, textureGrad(hojar, vP.zy / 2.8, px.zy / 2.8, py.zy / 2.8).rgb, eje), lado);
          }
          vec3 hierba = pr * mix(vec3(.62,.80,.52), vec3(1.06,.98,.92), smoothstep(.3, .7, r2.r*.7 + r3.g*.35));
          vec3 hoja = hj * mix(vec3(.66,.76,.66), vec3(1.0,.95,.90), r2.r);
          float calva = smoothstep(.44,.64, r2.g*.5 + r1.r*.3 + r3.g*.2) * seco;
          float brezo = smoothstep(.50,.62, r3.b*.4 + r2.b*.2 + r2.r*.4) * seco;
          hierba = mix(hierba, pr * vec3(.98,.93,.80), seco * .7); hierba = mix(hierba, hj * vec3(.60,.53,.48), brezo * .5); hierba = mix(hierba, vec3(.30,.245,.17) * (.62 + .7*r1.b), calva * .7);
          float alto = dot(rq, vec3(.33)); // en la textura, lo claro son las piedras: asoman antes que la arena
          vec3 gran = rq * mix(vec3(.70,.68,.64), vec3(.98,.94,.87), r2.g);
          float musgo = smoothstep(.50,.66, r2.g*.6 + r1.r*.4) * bos; gran = mix(gran, vec3(.56,.62,.27) * (alto + .02), musgo * .6); gran = mix(hj * .75, gran, max(1. - bos, smoothstep(.10,.19, alto))); // bajo los árboles, los huecos se llenan de hojas hoja = mix(hoja, vec3(.55,.72,.26) * (dot(hj, vec3(.4)) + .02), musgo * .35);
          roca = smoothstep(.0, 1., clamp(roca * 2.2 - .6 + (alto - .19) * 2.4 * (1. - abs(roca*2. - 1.)), 0., 1.));
          float bh = smoothstep(.25, .75, bos + (r1.g - .5) * .5 + (dot(hj, vec3(.33)) - .12) * 1.2);
          vec3 cerca = mix(mix(hierba, hoja, bh * .85), gran, roca);
          float lum = dot(sat, vec3(.33));
          cerca *= mix(1., clamp(lum/.06, .6, 1.6), .5);
          vec3 c = mix(sat*vec3(1.45,1.32,.95), cerca, .2 + .75*med);
          c *= mix(1., .86 + .28*r1.g, cer) * mix(1., .80 + .40*r2.r, med) * (.86 + .28*r3.r);
          float gv = 0.; vec2 gvR = vec2(0.);
          if (vVia < -.02) { float hs = smoothstep(.1, .7, -vVia + (r1.g-.5)*.7) * (1. - smoothstep(.34, .55, pend)); c = mix(c, mix(hj, vec3(dot(hj, vec3(.33))), .35) * mix(vec3(.78,.76,.70), vec3(1.30,1.22,1.08), r2.r*.6 + r1.b*.4), hs * .9); } // hojas secas del robledal
          if (vVia > .02) { // arcén de gravilla; hacia el campo asoma a corros, y las piedras claras aguantan más que la tierra; en lo empinado no se sostiene
            vec2 gu = gi * vP.xz / 3., gx = gi * px.xz / 3., gy = gi * py.xz / 3.; vec3 gc = mix(textureGrad(gravilla, gu, gx, gy).rgb, textureGrad(gravilla, vP.zx / 4.3, px.zx / 4.3, py.zx / 4.3).rgb, mz);
            float pie = smoothstep(1., 1.45, vVia + (r2.g-.5)*.5); gv = smoothstep(.35, .62, vVia + (r1.g-.5)*.75 + (dot(gc, vec3(.33)) - .237) * .9) * (1. - smoothstep(.20, .36, pend)); gvR = ((textureGrad(gravillaR, gu, gx, gy).xy * 2. - 1.) * gi) * (1. - mz) + (textureGrad(gravillaR, vP.zx / 4.3, px.zx / 4.3, py.zx / 4.3).yx * 2. - 1.) * mz;
            c = mix(c, mix(gc, (gc * .6 + dot(gc, vec3(.33)) * .55) * vec3(1.62,1.55,1.40), pie) * mix(.72, 1.1, r2.r*.6 + r3.g*.4), gv * .95); // pie: la piedra blanca suelta del borde
          }
          float orilla = 1. - smoothstep(.15, 1.5, vP.y - nivel + (r2.r-.5)*.8);
          c = mix(c, vec3(.42,.37,.28)*(.7+.5*r1.g), orilla * step(length(vP.xz - vec2(300., 0.)), 3200.) * .8);
          // al pie de muros, rocas y troncos (suelo.js) la hierba ralea y se juntan tierra, grava y hojas, a corros; pegado a ellos apenas da la luz
          vec4 ap = apoyoEn(vP.xz + (r1.rb - .5) * .30); float tapa = 1.; // tapa: la luz que llega
          if (ap.g > 0.) {
            float fino = dot(pr, vec3(.33)) * 2.2; vec3 tie = mix(vec3(.150,.108,.068), vec3(.215,.160,.105), r1.b) * (.55 + fino);
            float calvo = smoothstep(.30, .72, ap.g + (r1.g - .5) * .9 + (r2.r - .5) * .3); c = mix(c, tie, calvo * .78);
            float cae = smoothstep(.30, .66, ap.a * mix(.55, 1., bos) + (r1.r - .5) * .9); c = mix(c, hj * mix(vec3(.80,.68,.56), vec3(1.12,.94,.74), r1.b), cae * .8);
            vec2 su = gi * vP.xz / 1.9; vec3 gr = textureGrad(gravilla, su, gi * px.xz / 1.9, gi * py.xz / 1.9).rgb; float gris = dot(gr, vec3(.33));
            float suelta = smoothstep(.62, .76, ap.b * .55 + (r1.b - .5) * 1.1 + (r2.b - .5) * .5 + (gris - .22) * 2.2) * (1. - smoothstep(.30, .50, pend)); c = mix(c, gr * vec3(.98,.84,.66), suelta * .8);
            tapa = 1. - .58 * ap.r * ap.r - .14 * ap.g; c *= tapa;
          }
          float alt = dot(cerca, vec3(.5)) * .10 * exp(-dist*.009) * (1. - clamp(vVia, 0., 1.));   // relieve fino sacado de la propia textura
          diffuseColor.rgb = c;
          float nvCubre = 0.;
          if (nieve > 0.) { // la nieve no agarra en lo empinado y bajo los árboles asoma la hojarasca
            nvCubre = nieve * (1. - smoothstep(.30, .52, pend + roca*.10 + (r2.r-.5)*.5 + (r1.g-.5)*.25)) * (1. - .75*bh*smoothstep(.50, .62, r1.g*.6 + r2.g*.4)*med) * (1. - .8*smoothstep(.55, .95, ap.g + (r1.g-.5)*.5));
            vec3 blanco = NV_BLANCO * (.88 + .16*r2.r + .10*r1.b); diffuseColor.rgb = mix(c*mix(vec3(1.), vec3(.62,.64,.72), nieve), blanco, nvCubre); alt *= 1. - nvCubre;
          }`)
        .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
          { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), q1 = cross(sy, normal), q2 = cross(normal, sx); float de = dot(sx, q1) * faceDirection;
            vec3 nn = abs(de) * normal - sign(de) * (dFdx(alt) * q1 + dFdy(alt) * q2); float ln = length(nn); if (ln > 1e-9) normal = nn / ln;
            if (gv > 0.) normal = normalize(normal + mat3(viewMatrix) * vec3(gvR.x, 0., gvR.y) * gv * (1. - nvCubre));
            if (nvCubre > 0.) normal = normalize(normal + mat3(viewMatrix) * nvRelieve(vP, length(vViewPosition)) * nvCubre * .8); }`);
    };
    this.idx = this.#indices();
    this.raices = []; for (let x = -mundo.medio; x < mundo.medio; x += NIVELES[0]) for (let z = -mundo.medio; z < mundo.medio; z += NIVELES[0]) this.raices.push(this.#nodo(0, x, z));
  }
  #indices() {
    const n = SEG + 1, l = [];
    for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const a = j * n + i; l.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const falda = n * n, borde = []; // faldón para tapar las juntas entre niveles
    for (let i = 0; i < SEG; i++) borde.push(i); for (let j = 0; j < SEG; j++) borde.push(j * n + SEG); for (let i = SEG; i > 0; i--) borde.push(SEG * n + i); for (let j = SEG; j > 0; j--) borde.push(j * n);
    this.borde = borde;
    for (let k = 0; k < borde.length; k++) { const q = (k + 1) % borde.length; l.push(borde[k], borde[q], falda + k, borde[q], falda + q, falda + k); }
    return new THREE.BufferAttribute(new Uint16Array(l), 1);
  }
  #nodo(niv, x, z) {
    const k = niv + '/' + x + '/' + z; let o = this.nodos.get(k);
    if (!o) this.nodos.set(k, o = { niv, x, z, lado: NIVELES[niv], malla: null, y: this.m.relieve(x + NIVELES[niv] / 2, z + NIVELES[niv] / 2), hijos: null, uso: 0 });
    return o;
  }
  #hijos(o) {
    if (o.hijos) return o.hijos;
    const l = NIVELES[o.niv + 1], r = Math.round(o.lado / l), h = [];
    if (r * l === o.lado) for (let i = 0; i < r; i++) for (let j = 0; j < r; j++) h.push(this.#nodo(o.niv + 1, o.x + i * l, o.z + j * l));
    return o.hijos = h;
  }
  *#construir(o) { // cede el paso tras cada fila, para levantarla entre varios fotogramas
    const n = SEG + 1, paso = o.lado / SEG, tot = n * n, pos = new Float32Array((tot + SEG * 4) * 3), nor = new Float32Array(pos.length), via = new Float32Array(tot + SEG * 4);
    const h = new Float32Array((n + 2) * (n + 2)), m = this.m;
    for (let j = 0; j < n + 2; j++) { yield; for (let i = 0; i < n + 2; i++) { const x = o.x + (i - 1) * paso, z = o.z + (j - 1) * paso; h[j * (n + 2) + i] = m.altura(x, z, paso) - (m.medida && paso < 3 && !m.enAtajo(x, z, .6) && enCalle(m, x, z) === 2 ? .3 : 0); } } // bajo los suelos pavimentados, hundido para que no asome
    let a = 1e9, b = -1e9;
    for (let j = 0; j < n; j++) { yield; for (let i = 0; i < n; i++) {
      const q = (j + 1) * (n + 2) + i + 1, k = j * n + i, y = h[q]; a = Math.min(a, y); b = Math.max(b, y);
      pos[k * 3] = i * paso; pos[k * 3 + 1] = y; pos[k * 3 + 2] = j * paso;
      const nx = h[q - 1] - h[q + 1], nz = h[q - n - 2] - h[q + n + 2], l = Math.hypot(nx, 2 * paso, nz);
      nor[k * 3] = nx / l; nor[k * 3 + 1] = 2 * paso / l; nor[k * 3 + 2] = nz / l;
      if (paso < 7) { let d = 99; for (const p of m.cerca(o.x + i * paso, o.z + j * paso, 12)) d = Math.min(d, p.d - p.m); d = Math.min(d, (m.enAtajo(o.x + i * paso, o.z + j * paso, 2)?.fuera ?? 99) + .3); via[k] = Math.max(0, 1 - Math.max(0, d - .2) / (m.medida ? 2 : 3)); }
    } }
    this.borde.forEach((q, k) => { const t = (tot + k) * 3; for (let c = 0; c < 3; c++) { pos[t + c] = pos[q * 3 + c]; nor[t + c] = nor[q * 3 + c]; } pos[t + 1] -= paso * 1.2 + .5; });
    const g = new THREE.BufferGeometry(); g.setIndex(this.idx);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('via', new THREE.BufferAttribute(via, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(o.lado / 2, (a + b) / 2, o.lado / 2), Math.hypot(o.lado * .7072, (b - a) / 2 + 2));
    o.malla = new THREE.Mesh(g, this.mat); o.malla.position.set(o.x, 0, o.z); o.malla.receiveShadow = true; o.malla.visible = false; o.malla.matrixAutoUpdate = false; o.malla.updateMatrix(); this.g.add(o.malla); o.malla.updateMatrixWorld(true); this.hechas++;
  }
  #elegir(o, c) {
    o.uso = this.turno;
    const dx = Math.max(o.x - c.x, 0, c.x - o.x - o.lado), dz = Math.max(o.z - c.z, 0, c.z - o.z - o.lado), d = Math.hypot(dx, dz, Math.max(0, Math.abs(c.y - o.y) - o.lado * .3));
    if (o.niv < NIVELES.length - 1 && d < o.lado * PARTIR[+(o.niv === 3)]) {
      const h = this.#hijos(o); let listo = true;
      for (const q of h) { q.uso = this.turno; if (!q.malla) { listo = false; this.cola.push([d + q.niv, q]); } }
      if (listo) { for (const q of h) this.#elegir(q, c); return; }
    }
    if (o.malla) this.visibles.push(o); else this.cola.push([-1, o]);
  }
  // Devuelve cuántas teselas quedan por construir
  actualizar(c, cupo = 1) {
    this.turno++; this.cola.length = 0; const antes = this.visibles || []; this.visibles = [];
    for (const r of this.raices) this.#elegir(r, c);
    for (const o of antes) if (o.malla) o.malla.visible = false;
    for (const o of this.visibles) o.malla.visible = true;
    this.cola.sort((a, b) => a[0] - b[0]);
    const fin = performance.now() + OBRA;
    for (let n = 0; n < cupo; n++) { // con cupo de una, a ratos de OBRA ms; si no, enteras
      if (!this.obra) { const c = this.cola.find(c => !c[1].malla); if (!c) break; this.obra = this.#construir(c[1]); }
      let r; do r = this.obra.next(); while (!r.done && (cupo > 1 || performance.now() < fin)); if (!r.done) break; this.obra = null;
    }
    if (this.turno % 120 === 0 && this.nodos.size > 900) for (const [, o] of this.nodos) if (o.malla && this.turno - o.uso > 1200) { this.g.remove(o.malla); o.malla.geometry.dispose(); o.malla = null; }
    return this.cola.length;
  }
}

export function crearHorizonte(mundo, mapa) {
  const { n, paso, medio } = mundo.lejos, g = new THREE.PlaneGeometry(medio * 2, medio * 2, n - 1, n - 1); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.max(Math.abs(x), Math.abs(z)); p.setY(i, mundo.hLejos[i] - (d < mundo.medio - paso ? 90 : d < mundo.medio + 1 ? 6 : 0)); }
  g.computeVertexNormals();
  // a trozos, para dibujar solo los que se ven, y sin lo que queda enterrado bajo el terreno; en el móvil, con la mitad de puntos por lado
  const todo = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ map: mapa, roughness: 1, envMapIntensity: .35, color: 0xa9ad98 }), salto = movil ? 2 : 1, T = 64, v = new THREE.Vector3(), metido = (q) => Math.max(Math.abs(p.getX(q)), Math.abs(p.getZ(q))) < mundo.medio - paso * 2;
  for (let J = 0; J < n - 1; J += T) for (let I = 0; I < n - 1; I += T) {
    const idx = [], caja = new THREE.Box3();
    for (let j = J; j < Math.min(n - 1, J + T); j += salto) for (let i = I; i < Math.min(n - 1, I + T); i += salto) {
      const e = Math.min(n - 1, i + salto), f = Math.min(n - 1, j + salto), a = j * n + i, b = f * n + i, c = f * n + e, d = j * n + e; if ([a, b, c, d].every(metido)) continue;
      idx.push(a, b, d, b, c, d); for (const q of [a, b, c, d]) caja.expandByPoint(v.fromBufferAttribute(p, q));
    }
    if (!idx.length) continue; const t = new THREE.BufferGeometry(); for (const k in g.attributes) t.setAttribute(k, g.attributes[k]); t.setIndex(idx); t.boundingBox = caja; t.boundingSphere = caja.getBoundingSphere(new THREE.Sphere()); todo.add(new THREE.Mesh(t, mat));
  }
  return todo;
}
