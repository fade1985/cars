// Qué crece y dónde: sustituye a src/scatter.js de Strada, que lo siembra al azar. Aquí los árboles y las matas están donde los midió el láser y con su altura;
// la hierba, los helechos y la hojarasca del suelo, que no se miden, se siembran como hace Strada.
// Cada planta son 20 números: matriz (16), tinte (3) y modelo. 0 roble, 1 arce, 2 abedul, 3 abeto, 5-8 rocas, 9-10 cascajo, 11 helecho, 12 hierba, 13 flor, 14 arbusto, 15 lechetrezna, 16 hojas, 17 árbol lejano, 23 pradera, 24-26 sotobosque.
import { Matrix4, Quaternion, Euler, Vector3 as V } from 'three';
import { underplant } from '../strada/src/underplant.js';
import { signPocket } from '../strada/src/sign-sites.js';
import { CORTES, MEDIA } from './perfil.js';
import { CHUNK, TAU, arboles, bank, blend, clamp, forests, grade, groundPoint, heading, matas, muros, noise, random, roadPoint } from './route.js';

export const cuts = CORTES, STRIDE = 20;
const COPA = [[17.37, 19.37], [18.54, 19.09], [16.42, 22.58], [11.125, 22.224], [3.957, 16.827]], ALTO = [17.37, 17.39, 20.26, 20.5, 14.92];
const CERCA = 21; // hasta aquí, árboles con ramas; más allá, láminas

const porTrozo = (l) => { const r = new Map(); for (let k = 0; k < l.length; k += 7) { const i = Math.floor(l[k + 5] / CHUNK); let t = r.get(i); if (!t) r.set(i, t = []); t.push(k); } return r; };
const arbolesEn = porTrozo(arboles), matasEn = porTrozo(matas);

// Altura sobre los dos triángulos de la ladera que de verdad se dibujan, para que nada flote
function suelo() {
  const vistos = new Map();
  const vertice = (d, s, i) => { const k = d * 64 + s * i + (s < 0 ? -1 : 0); let p = vistos.get(k); if (!p) vistos.set(k, p = groundPoint(d, cuts[i] * s)); return p; };
  return (d, l, h = 0) => {
    const s = l > 0 ? 1 : -1, a = Math.abs(l), d0 = Math.floor(d * .5) * 2; let i = 0; while (cuts[i + 1] < a && i < cuts.length - 2) i++;
    const f = s === 1 ? i : i + 1, k = f + s, v = (a - cuts[f]) / (cuts[k] - cuts[f]), w = (d - d0) * .5, B = vertice(d0, s, k), D = vertice(d0 + 2, s, f), p = new V();
    if (v + w < 1) p.copy(vertice(d0, s, f)).multiplyScalar(1 - v - w).addScaledVector(B, v).addScaledVector(D, w);
    else p.copy(vertice(d0 + 2, s, k)).multiplyScalar(v + w - 1).addScaledVector(B, 1 - w).addScaledVector(D, 1 - v);
    p.y += h; return p;
  };
}

export function scatter(index) {
  const start = index * CHUNK, end = start + CHUNK, rng = random(index * 359 + 7878), u = (a, b) => a + (b - a) * rng();
  const records = new Float32Array(5200 * STRIDE), ground = suelo(), mat = new Matrix4(), q = new Quaternion(), e = new Euler(), dims = new V(); let n = 0;
  function put(id, p, x, y, z, rot, bri = 1, tint = 1, tilt = 0, roll = 0, attr = 0) {
    if (n >= records.length) return;
    q.setFromEuler(e.set(tilt, rot, roll, 'YXZ')); mat.compose(p, q, dims.set(x, y, z)); mat.toArray(records, n);
    records[n + 3] = attr; records[n + 16] = bri * tint; records[n + 17] = bri * (1.025 - tint * .025); records[n + 18] = bri * (1.18 - .18 * tint); records[n + 19] = id; n += STRIDE;
  }

  // Árboles medidos. El robledal es de melojo: casi todo roble, con algún castaño y abedul (el arce de Strada hace de castaño)
  for (const k of arbolesEn.get(index) ?? []) {
    const d = arboles[k + 5], l = arboles[k + 6] / 100, h = Math.max(2.6, arboles[k + 3] / 10) * 1.08, lejos = Math.abs(l) > CERCA || h < 3.4, especie = rng(), id = arboles[k + 4] === 1 ? 3 : especie < .62 ? 0 : especie < .88 ? 1 : 2;
    const p = new V(arboles[k] / 10, arboles[k + 2] / 10, arboles[k + 1] / 10), g = Math.abs(l) < 30 ? ground(d, l).y : p.y - .5; p.y = Math.min(g, p.y + .4) - (lejos ? .5 : .32);
    const escala = h / ALTO[id], girth = escala * u(.74, .92), b = u(.76, 1.08), hue = u(.93, 1.13), fase = u(-3.7, 3.7), a = u(0, TAU);
    if (!lejos) { const r = (id === 2 ? .729 : id === 3 ? .393 : .977) * girth; p.y = Math.max(p.y - 1.2, Math.min(p.y, Math.min(ground(d, l - r).y, ground(d, l + r).y, ground(d - r, l).y, ground(d + r, l).y) + .008)); put(id, p, girth, escala, girth, a, b, hue, 0, 0, fase); }
    const [w, H] = COPA[id], ojo = roadPoint(d - 60, 1), cara = Math.atan2(ojo.x - p.x, ojo.z - p.z);
    put(17, p, girth * w, escala * H, escala, 0, b * .941, hue, 0, 0, fase); records[n - STRIDE + 7] = (Math.round((cara - a) * 4 / TAU) + 32) % 4 + 4 * id; records[n - STRIDE + 11] = lejos ? 1 : 0; records[n - STRIDE + 15] = d;
  }

  // Matas medidas, cada una de su clase: 0 escoba, 1 zarza, 2 brote de roble, 3 helecho
  for (const k of matasEn.get(index) ?? []) {
    const d = matas[k + 5], l = matas[k + 6] / 100, h = clamp(matas[k + 3] / 10, .35, 2.6), clase = matas[k + 4]; if (Math.abs(l) > 31) continue; if (signPocket(d, l, h * .6, h * .5) > .02) continue;
    const p = ground(d, l, -h * .1);
    if (clase === 1) { put(25, p, Math.min(1.6, h * 1.15), Math.min(1.5, h), Math.min(1.5, h * 1.05), u(0, TAU), u(.8, 1.1), u(.9, 1.1), u(-.08, .08), u(-.08, .08), rng()); if (h > .8) put(14, p, h * 1.3, h, h * 1.3, u(0, TAU), u(.66, .9), u(.9, 1.05)); }
    else if (clase === 3) { put(11, p, h * 1.3, h, h * 1.3, u(0, TAU), u(.75, 1.1), u(.95, 1.1), u(-.15, .15), u(-.15, .15)); put(24, p, h * 1.2, h * .9, h * 1.1, u(0, TAU), u(.8, 1.1), 1, 0, 0, rng()); }
    else for (let i = 0; i < 2; i++) { const s = h * u(.85, 1.05); put(14, p, s * u(1, 1.35), s, s * u(1, 1.35), u(0, TAU), u(.74, 1.1), clase === 0 ? u(1.05, 1.2) : u(.92, 1.08), u(-.1, .1), u(-.1, .1)); }
  }

  // Muros de piedra seca: las rocas de Strada en pequeño, en dos o tres hiladas con las juntas corridas
  for (const [a, b, la, lb, alto] of muros) for (let hilada = 0, nh = Math.max(1, Math.round(alto / .3)); hilada < nh; hilada++) {
    const paso = .46; for (let i = Math.ceil((Math.max(a, start) - a) / paso); a + i * paso < Math.min(b, end); i++) {
      const r = random(i * 7919 + hilada * 104729 + Math.round(a) * 31), t = a + (i + (hilada % 2) * .5) * paso, l = la + (lb - la) * clamp((t - a) / (b - a), 0, 1); if (hilada === nh - 1 && r() < .22) continue; // alguna piedra caída
      const p = ground(t, l + (r() - .5) * .1, .1 + hilada * .28), s = .9 + r() * .4; put(5 + Math.floor(r() * 4), p, .25 * s, .19 * s, .3 * s, -heading(t) + (r() - .5) * .5, .78 + r() * .35, .95 + r() * .12, (r() - .5) * .25, (r() - .5) * .25);
    }
  }

  for (const s of [-1, 1]) {
    // Bolos de granito sueltos entre los robles, hundidos en la ladera, y cascajo en la cuneta
    for (let d = start + rng() * 3; d < end; d += u(2.2, 5.5)) {
      const bosque = blend(d, forests, 30);
      if (rng() < .16 + bosque * .2) { const w = u(.35, 1.15), h = w * u(.5, .9), l = s * u(5 + w, 19); if (signPocket(d, l, w, w) <= 0) put(5 + Math.floor(rng() * 4), ground(d, l, -h * .35), w, h, w * u(.8, 1.5), u(0, TAU), u(.75, 1.15), u(.95, 1.08), u(-.25, .25), u(-.25, .25)); }
      for (let i = 0; i < 2; i++) { const b = u(.1, .34), l = s * (MEDIA + u(.55, 2.2)); put(9 + Math.floor(rng() * 2), ground(d + u(-1, 1), l, -b * .25), b * u(.5, 1), b * u(.35, .7), b * .8, u(0, TAU), u(.7, 1.15), 1, u(-.25, .25), u(-.25, .25)); }
    }
    // Hierba, flores y helechos desde el borde del asfalto
    for (let j = 0; j < 620; j++) {
      const d = u(start, end), capa = rng(), bosque = blend(d, forests, 40), l = s * (MEDIA + .32 + u(.01, .4) + capa ** 1.9 * (17 - 7.5 * bosque));
      let id = rng() < .1 + bosque * .36 ? 11 : rng() < .72 ? 12 : 15; if (capa > .5 && rng() < .2 + bosque * .14) id = 14; if (capa < .5 && noise(d * .55, s * 7) > .2 && rng() > .45 + bosque * .5) id = 13;
      const h = id === 14 ? u(.45, 1.2) : id === 12 ? u(.2, .6) : id === 13 ? u(.35, .75) : u(.3, .82), w = h * u(1.01, 1.44), antes = n;
      put(id, ground(d, l, -h * (id === 11 ? .051 : .129)), w, h, w, u(0, TAU), u(.696, 1.131), u(.93, 1.16), u(-.216, .201), u(-.21, .21)); if (h > .5 && signPocket(d, l, w * .6, w * .5) > .02) n = antes;
    }
    // Hojas pegadas al firme, en los bordes
    for (let j = 0; j < 46; j++) { const d = u(start, end); if (rng() > .25 + blend(d, forests, 40) * .75) continue; const l = s * (MEDIA - u(.08, .75)); put(16, roadPoint(d, l, -.00117 * l * l + .009), u(.4, .95), 1, u(.6, 1.7), -heading(d), u(.76, 1.136), 1, grade(d), bank(d)); }
  }
  // Pradera: la mata fina que se come el borde del asfalto
  const r = random(index * 557 + 1687);
  for (const s of [-1, 1]) for (let i = 0; i < 300; i++) {
    const d = start + CHUNK * (i + r()) / 300, a = MEDIA + .12 + .2 * r() + r() ** 2 * 2.6, l = s * a, bosque = blend(d, forests, 54), corro = noise(d * .297, s * 28.76 + a * .956); if (r() > .84 + corro * .22 - bosque * .2) continue;
    const ancho = .43 + r() * .516, alto = (.12 + r() * .27) * (.91 + .16 * corro); put(23, ground(d, l, -.018 - alto * .071), ancho, alto, ancho, r() * TAU, .684 + .446 * r(), .9 + .33 * r(), 0, 0, noise(d * .18, l * .47) > .126 && bosque < .326 ? r() : 0);
  }
  underplant(index, ground, put);
  return records.slice(0, n);
}
