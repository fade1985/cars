// Coche propio: compacto de tracción trasera de los ochenta, sin marca. Todo modelado por código.
// El morro mira a -z; origen en el suelo, en el centro de gravedad.
import * as THREE from 'three';
import { COCHE } from './fisica.js';
import { lienzo, textura } from './texturas.js';

const EJE_D = -COCHE.a, EJE_T = COCHE.b, R = COCHE.rueda, MORRO = -1.9, COLA = 1.98, SEMI = .82;
const mezcla = (a, b, t) => a + (b - a) * t, paso = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const curva = (pts) => (z) => { for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [a, u] = pts[i - 1], [b, v] = pts[i]; return mezcla(u, v, paso(a, b, z)); } return pts.at(-1)[1]; };
const techoCapo = curva([[MORRO, .66], [-1.7, .735], [-.75, .86], [-.3, .89], [1.5, .91], [COLA - .1, .88], [COLA, .80]]);
const semi = (z) => SEMI - .13 * paso(-1.2, MORRO, z) - .07 * paso(1.3, COLA, z) + aleta(z) * .035;
const aleta = (z) => Math.max(0, 1 - Math.abs(z - EJE_D) / .52) ** .5 + Math.max(0, 1 - Math.abs(z - EJE_T) / .52) ** .5;

function malla(filas, cerrada = false) { // une anillos de puntos en una superficie
  const p = [], idx = [], n = filas[0].length; for (const f of filas) for (const q of f) p.push(...q);
  for (let i = 0; i < filas.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function carroceria() {
  const RA = R + .045, zs = []; for (let z = MORRO; z < COLA; z += .06) zs.push(z);
  for (const e of [EJE_D, EJE_T]) for (let a = 0; a <= 20; a++) zs.push(e - Math.cos(a / 20 * Math.PI) * RA);
  zs.push(COLA); zs.sort((a, b) => a - b); const fz = zs.filter((z, i) => !i || z - zs[i - 1] > .004);
  const filas = [];
  for (const z of fz) {
    let y0 = .2 + .10 * paso(-1.5, MORRO, z) + .08 * paso(1.5, COLA, z);
    for (const e of [EJE_D, EJE_T]) { const d = Math.abs(z - e); if (d < RA) y0 = Math.max(y0, R + Math.sqrt(RA * RA - d * d)); }
    const w = semi(z), t = techoCapo(z), f = [], lado = [];
    // de abajo al centro del capó: costado con nervio, hombro redondeado y tapa ligeramente abombada
    for (const k of [0, .25, .5, .72, .86]) { const y = mezcla(y0, t - .07, k), al = (y - .2) / .7; lado.push([w - .05 * Math.max(0, al - .55) - .035 * Math.max(0, .35 - al), y]); }
    lado.push([lado[4][0] - .006, t - .05], [w - .055, t - .018], [w - .1, t]);
    for (const k of [.85, .6, .3, 0]) lado.push([(w - .1) * k, t + .022 * (1 - k * k)]);
    for (const [x, y] of lado) f.push([-x, y, z]);
    for (let i = lado.length - 2; i >= 0; i--) f.push([lado[i][0], lado[i][1], z]);
    filas.push(f);
  }
  // morro y zaga cerrados con dos anillos que se meten hacia dentro
  const tapa = (f, dz) => { const c = f.reduce((s, q) => s + q[1], 0) / f.length; return [f.map(([x, y, z]) => [x * .975, mezcla(c, y, .94), z + dz]), f.map(([x, , z]) => [x * .97, .52, z + dz * 1.3])]; };
  const [a1, a2] = tapa(filas[0], -.035), [b1, b2] = tapa(filas.at(-1), .035);
  return malla([a2, a1, ...filas, b1, b2]);
}
// Habitáculo: contorno a la altura h (0 = línea de cintura, 1 = techo)
const cab = (h) => ({ d: mezcla(-.72, -.02, h), t: mezcla(1.86, 1.28, h), w: mezcla(.745, .575, h), y: mezcla(.87, 1.335, h) });
function pared(z0, z1, lado, h0 = .06, h1 = .93, sale = .004) { // luna lateral
  const f = []; for (const h of [h0, (h0 + h1) / 2, h1]) { const c = cab(h), a = c.d + (c.t - c.d) * z0, b = c.d + (c.t - c.d) * z1, l = []; for (let i = 0; i <= 4; i++) l.push([lado * (c.w + sale + .012 * Math.sin(h * 3.1)), c.y, mezcla(a, b, i / 4)]); f.push(l); }
  const g = malla(f); if (lado > 0) return g; g.setIndex(Array.from(g.index.array).reverse()); g.computeVertexNormals(); return g;
}
function luna(tras, h0, h1, k, sale = .012) {
  const f = []; for (const h of [h0, (h0 + h1) / 2, h1]) { const c = cab(h), l = []; for (let i = 0; i <= 8; i++) { const x = (i / 8 * 2 - 1); l.push([x * c.w * k, c.y, tras ? c.t + sale - .05 * (x * k) ** 2 : c.d - sale + .09 * (x * k) ** 2]); } f.push(l); }
  const g = malla(f); if (!tras) return (g.setIndex(Array.from(g.index.array).reverse()), g.computeVertexNormals(), g); return g;
}
function habitaculo() { // casco cerrado color carrocería; las lunas van encima
  const filas = [], anillo = (c, y, k = 1) => { const l = [], n = 40; for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI, co = Math.cos(a), si = Math.sin(a), e = .2, q = Math.max(Math.abs(co), Math.abs(si)), x = Math.sign(si) * Math.min(1, Math.abs(si) / q) * (1 - e * .22 * (Math.min(Math.abs(co), Math.abs(si)) / q) ** 8), z = -Math.sign(co) * Math.min(1, Math.abs(co) / q); const m = (c.d + c.t) / 2, L = (c.t - c.d) / 2; const zz = z * L + (z < 0 ? .09 : -.05) * x * x * Math.abs(z) ** 6; l.push([x * c.w * k, y, m + zz * k]); } return l; };
  for (const h of [0, .25, .5, .75, .93]) { const c = cab(h); c.w += .012 * Math.sin(h * 3.1) - .001; filas.push(anillo(c, c.y)); }
  const c = cab(1); filas.push(anillo(c, 1.337, .985), anillo(c, 1.36, .9), anillo(c, 1.375, .6), anillo(c, 1.38, .01));
  const g = malla(filas); g.setIndex(Array.from(g.index.array).reverse()); g.computeVertexNormals(); return g;
}

function rueda(mats) {
  const g = new THREE.Group(), perfil = [[.19, -.095], [.262, -.1], [.29, -.085], [R, -.06], [R, .06], [.29, .085], [.262, .1], [.19, .095]].map(([a, b]) => new THREE.Vector2(a, b));
  const goma = new THREE.Mesh(new THREE.LatheGeometry(perfil, 36), mats.goma); goma.rotation.z = Math.PI / 2;
  const aro = new THREE.Mesh(new THREE.LatheGeometry([[.03, .045], [.1, .055], [.17, .05], [.2, .085], [.215, .088], [.212, .02], [.2, -.09]].map(([a, b]) => new THREE.Vector2(a, b)), 36), mats.llanta); aro.rotation.z = -Math.PI / 2;
  g.add(goma);
  const cara = new THREE.Group(); cara.add(aro);
  for (let i = 0; i < 8; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.021, .021, .01, 12), mats.negro); h.rotation.z = Math.PI / 2; const a = i / 8 * 6.283; h.position.set(.055, Math.cos(a) * .135, Math.sin(a) * .135); cara.add(h); }
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(.036, .04, .03, 16), mats.negro); tapa.rotation.z = Math.PI / 2; tapa.position.x = .055; cara.add(tapa);
  g.add(cara); g.traverse(o => { o.castShadow = true; }); return g;
}

export function crearCoche(color = 0xf5a800) {
  const M = (c, r, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
  const mats = { pintura: new THREE.MeshPhysicalMaterial({ color, roughness: .38, metalness: .05, clearcoat: 1, clearcoatRoughness: .06, side: THREE.DoubleSide }), vidrio: M(0x0c1214, .05, .2, { envMapIntensity: 1.3, side: THREE.DoubleSide }), negro: M(0x17191b, .62), plastico: M(0x26292b, .78), goma: M(0x151515, .92), llanta: M(0xd4d7d8, .28, .85, { side: THREE.DoubleSide }), cromo: M(0xe8e8e8, .15, 1), faro: M(0xf4f6ee, .12, .1, { emissive: 0xfff2cf, emissiveIntensity: .18 }), piloto: M(0xa30f12, .3, 0, { emissive: 0xff1a10, emissiveIntensity: .25 }), ambar: M(0xe07a10, .3) };
  const raiz = new THREE.Group(), caja = new THREE.Group(); raiz.add(caja);
  const pon = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = false; caja.add(o); return o; }, B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  pon(carroceria(), mats.pintura); pon(habitaculo(), mats.pintura);
  for (const l of [-1, 1]) { pon(pared(.115, .47, l), mats.vidrio); pon(pared(.50, .84, l, .1), mats.vidrio); }
  pon(luna(false, .06, .92, .93), mats.vidrio); pon(luna(true, .1, .9, .91), mats.vidrio);
  // bajos y pasos de rueda oscuros
  pon(B(1.2, .3, 3.5), mats.negro, 0, .42, .02); pon(B(1.46, .16, 1.55), mats.negro, 0, .27, .04);
  // paragolpes, taloneras y molduras
  const para = (z, s) => { const f = []; for (const [y, sal] of [[.31, .0], [.33, .04], [.46, .045], [.485, .0]]) { const l = []; for (let i = 0; i <= 20; i++) { const x = i / 10 - 1, w = Math.abs(z) > 1.95 ? .775 : .72; const e = Math.max(0, Math.abs(x) - .8) / .2; l.push([Math.sign(x) * Math.min(Math.abs(x) / .9, 1) * (w + sal * .6), y, z + s * (sal + .02) - s * (e * e * .3)]); } f.push(l); } const g = malla(f); g.computeVertexNormals(); return g; };
  mats.plastico.side = THREE.DoubleSide; pon(para(MORRO - .03, -1), mats.plastico); pon(para(COLA + .03, 1), mats.plastico);
  for (const l of [-1, 1]) {
    pon(B(.03, .1, 1.62), mats.plastico, l * (SEMI - .022), .25, .04); pon(B(.02, .045, 1.6), mats.plastico, l * (SEMI + .002), .52, .04);
    for (const z of [-.42, .56]) pon(B(.006, .52, .008), mats.negro, l * (SEMI - .003), .57, z); // juntas de la puerta
    pon(B(.02, .03, .15), mats.negro, l * (SEMI - .004), .735, .42);
    const e = pon(B(.17, .115, .09), mats.negro, l * .86, .94, -.42); e.rotation.y = l * .15; // retrovisor
    for (const z of [EJE_D, EJE_T]) { const a = new THREE.Mesh(new THREE.TorusGeometry(R + .05, .014, 8, 28, Math.PI), mats.plastico); a.rotation.y = Math.PI / 2; a.position.set(l * (semi(z) - .012), R, z); caja.add(a); }
  }
  // frontal: parrilla negra con cuatro faros redondos
  pon(B(1.3, .17, .05), mats.negro, 0, .595, MORRO - .025);
  for (const [x, r] of [[.53, .078], [.35, .066]]) for (const l of [-1, 1]) { const f = pon(new THREE.CylinderGeometry(r, r, .03, 24), mats.faro, l * x, .597, MORRO - .06); f.rotation.x = Math.PI / 2; const a = pon(new THREE.TorusGeometry(r, .009, 8, 24), mats.cromo, l * x, .597, MORRO - .075); }
  for (let i = 0; i < 4; i++) pon(B(.5, .008, .02), mats.plastico, 0, .545 + i * .034, MORRO - .062);
  for (const l of [-1, 1]) { pon(B(.17, .05, .03), mats.ambar, l * .55, .4, MORRO - .112); const fa = pon(new THREE.CylinderGeometry(.06, .06, .05, 20), mats.faro, l * .37, .335, MORRO - .1); fa.rotation.x = Math.PI / 2; }
  // zaga: pilotos, matrícula, alerón y escape
  for (const l of [-1, 1]) { pon(B(.3, .15, .04), mats.piloto, l * .54, .67, COLA + .03); pon(B(.07, .15, .045), mats.ambar, l * .72, .67, COLA + .02); }
  pon(B(.76, .15, .03), mats.negro, 0, .67, COLA + .028);
  const placa = new THREE.MeshStandardMaterial({ roughness: .5, map: textura(lienzo(512, 110, (g, w, h) => { g.fillStyle = '#f5f5f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#111'; g.font = '700 88px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ZA 1000 LS', w / 2, h / 2 + 8); }), { repetir: false }) });
  pon(new THREE.PlaneGeometry(.5, .107), placa, 0, .665, COLA + .046); const pd = pon(new THREE.PlaneGeometry(.5, .107), placa, 0, .385, MORRO - .118); pd.rotation.y = Math.PI;
  const al = pon(B(1.08, .028, .2), mats.negro, 0, 1.325, 1.33); al.rotation.x = .1;
  const es = pon(new THREE.CylinderGeometry(.034, .034, .16, 14), mats.cromo, .48, .275, COLA + .03); es.rotation.x = Math.PI / 2;
  for (const x of [-.32, .12]) { const w = pon(B(.5, .012, .016), mats.negro, x, .915, -.72); w.rotation.y = .09; }
  // ruedas
  const ruedas = [[-1, EJE_D], [1, EJE_D], [-1, EJE_T], [1, EJE_T]].map(([l, z]) => { const p = new THREE.Group(), r = rueda(mats); r.scale.x = l; p.add(r); p.position.set(l * .705, R, z); raiz.add(p); return { p, r, l, del: z < 0 }; });
  // sombra de contacto: oscurece el asfalto bajo el coche
  const mancha = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, map: textura(lienzo(128, 256, (g) => { g.filter = 'blur(13px)'; g.fillStyle = 'rgba(8,9,12,.85)'; g.fillRect(27, 34, 74, 188); }), { repetir: false }) }));
  mancha.rotation.x = -Math.PI / 2; mancha.position.y = .035; raiz.add(mancha);
  return { raiz, caja, mats, ruedas,
    actualizar(f, alfa = 1) {
      raiz.position.set(f.x, f.y + .03, f.z); raiz.rotation.set(0, 0, 0); raiz.rotation.order = 'YXZ';
      raiz.rotation.y = f.rumbo; raiz.rotation.x = this.px = mezcla(this.px ?? f.pend, f.pend, alfa); raiz.rotation.z = this.pz = mezcla(this.pz ?? -f.peralte, -f.peralte, alfa);
      caja.rotation.x = f.cabeceo; caja.rotation.z = f.balanceo; caja.position.y = -.035 - Math.abs(f.balanceo) * .1;
      for (const w of ruedas) { w.p.rotation.y = w.del ? f.volante : 0; w.r.rotation.x = -f.rodado; }
      mats.piloto.emissiveIntensity = f.freno > .05 ? 2.6 : .25;
    } };
}
