// Física propia: modelo de bicicleta con derrape, transferencia de peso y suelo irregular.
// Rumbo ψ: el coche mira a (-sin ψ, -cos ψ); ψ crece girando a la izquierda.
import { ANCHO } from './mundo.js';
import { enCalle } from './asentar.js';

// Ford Orion 1.6i 16V: 90 CV a 5500 rpm, 134 Nm a 3500, tracción delantera y el 61 % del peso delante
export const ORION = { texto: '1.6i 16V, 90 CV, 1.130 kg y tracción delantera.', masa: 1130, inercia: 1750, a: .985, b: 1.54, cg: .52, via: 1.44, marchas: [3.15, 1.91, 1.28, .95, .76], grupo: 3.84, rinde: .88, rueda: .292, giroMax: .58, sube: 5900, corte: 6500, aire: .42, detras: 0,
  par: [[800, 85], [1500, 108], [2500, 126], [3500, 134], [4500, 128], [5500, 115], [6000, 104], [6500, 84]] }; // `par`, Nm según rpm; `aire`, resistencia en N por (m/s)²; `detras`, qué parte del empuje va a las ruedas traseras
// Honda Civic 1.8 i-VTEC de 2008: 140 CV a 6300 rpm, 174 Nm a 4300, seis marchas y 1280 kg. Los desarrollos salen de los km/h por cada 1000 rpm de la ficha de km77
export const CIVIC = { texto: '1.8 i-VTEC, 140 CV, 1.280 kg, seis marchas y tracción delantera.', masa: 1280, inercia: 2050, a: 1.03, b: 1.605, cg: .53, via: 1.507, marchas: [3.17, 1.88, 1.317, 1.064, .860, .733], grupo: 4.29, rinde: .88, rueda: .31, giroMax: .6, sube: 6500, corte: 6900, aire: .40, detras: 0,
  par: [[800, 100], [1500, 138], [2500, 158], [3500, 169], [4300, 174], [5500, 168], [6300, 156], [6900, 128]] };
// Suzuki Samurai 1.3 largo: 64 CV a 6000 rpm, 103 Nm a 3500 y 2,375 m entre ejes. `grupo` junta el diferencial (3,73) y la reductora en largas (1,41). Con la tracción total puesta
export const SAMURAI = { texto: '1.3, 64 CV, 1.050 kg y tracción a las cuatro ruedas.', masa: 1050, inercia: 1700, a: 1.14, b: 1.235, cg: .64, via: 1.29, marchas: [3.65, 1.95, 1.42, 1, .864], grupo: 5.25, rinde: .76, rueda: .337, giroMax: .6, sube: 5900, corte: 6500, aire: .60, detras: .5,
  par: [[800, 72], [1500, 88], [2500, 97], [3500, 103], [4500, 98], [5500, 83], [6000, 75], [6500, 62]] };
export const COCHE = { ...ORION }; // el que se conduce: `conducir` cambia sus datos y todos los que lo miran se enteran
export const conducir = (ficha = ORION) => Object.assign(COCHE, ficha);
const parMotor = (r) => { const PAR = COCHE.par; for (let i = 1; i < PAR.length; i++) if (r <= PAR[i][0]) { const [a, p] = PAR[i - 1], [b, q] = PAR[i]; return p + (q - p) * Math.max(0, (r - a) / (b - a)); } return PAR.at(-1)[1]; };
export const TECLA = { extra: .07, entra: 1.6, vuelve: 3.4, calma: .05, estable: 6, dedo: 3.4 }; // respuesta del volante con teclado; `dedo`, rad/s en pantalla táctil
const G = 9.81, DT = 1 / 240;
const VISIBLE = ['x', 'y', 'z', 'rumbo', 'pend', 'peralte', 'cabeceo', 'balanceo', 'volante', 'rodado'];
const tope = (v, a, b) => Math.min(b, Math.max(a, v));
const neumatico = (a) => Math.sin(1.45 * Math.atan(9.5 * a)); // curva tipo Pacejka: pico en ~9° y caída suave

export class Fisica {
  constructor(mundo) { this.m = mundo; this.obstaculos = null; this.toque = null; this.colocar(0, 0, 0); }

  colocar(x, z, rumbo) {
    Object.assign(this, { x, z, rumbo, vx: 0, vz: 0, giro: 0, vy: 0, y: this.m.altura(x, z), volante: 0, marcha: 0, rpm: 900, cambio: 0, gas: 0, freno: 0, mano: true, // en la salida, con el freno de mano puesto
      cabeceo: 0, balanceo: 0, vCab: 0, vBal: 0, pend: 0, peralte: 0, aire: false, derrape: 0, patina: 0, golpe: 0, firme: 'asfalto', rodado: 0, axLargo: 0, resto: 0, velocidad: 0, antes: null });
    this.suelo();
  }

  suelo() {
    const s = Math.sin(this.rumbo), c = Math.cos(this.rumbo), { a, b, via } = COCHE, m = this.m;
    const p = (l, r) => m.altura(this.x - s * l + c * r, this.z - c * l - s * r);
    const di = p(a, -via / 2), dd = p(a, via / 2), ti = p(-b, -via / 2), td = p(-b, via / 2);
    this.pend = Math.atan2((di + dd - ti - td) / 2, a + b);
    this.peralte = Math.atan2((di + ti - dd - td) / 2, via);
    return (di + dd + ti + td) / 4;
  }

  avanzar(dt, mando) {
    this.mano = !!mando.mano;
    this.resto = Math.min(this.resto + dt, .1); this.golpe *= Math.exp(-dt * 6);
    while (this.resto >= DT) { this.resto -= DT; if (this.resto < DT) { this.antes ||= {}; for (const k of VISIBLE) this.antes[k] = this[k]; } this.paso(mando); }
  }

  // El coche tal como se dibuja: entre los dos últimos pasos, según el tiempo que ha sobrado. Sin esto avanza a saltos
  vista() {
    if (!this.antes) return this;
    const o = this.dibujo ||= Object.create(this), t = this.resto / DT; for (const k of VISIBLE) o[k] = this.antes[k] + (this[k] - this.antes[k]) * t;
    return o;
  }

  paso(o) {
    const C = COCHE, s = Math.sin(this.rumbo), c = Math.cos(this.rumbo);
    const fx = -s, fz = -c, rx = c, rz = -s;
    let vl = this.vx * fx + this.vz * fz, vt = this.vx * rx + this.vz * rz;
    const v = Math.hypot(vl, vt);

    // firme bajo el coche
    let borde = 1e9; for (const p of this.m.cerca(this.x, this.z)) borde = Math.min(borde, p.d - (p.m ?? ANCHO)); borde = Math.min(borde, this.m.enAtajo?.(this.x, this.z, 3)?.fuera ?? 1e9);
    this.firme = borde < .3 || (this.m.calles?.length && enCalle(this.m, this.x, this.z) === 2) ? 'asfalto' : borde < 2.6 ? 'grava' : 'campo';
    const mu = this.firme === 'asfalto' ? 1.08 : this.firme === 'grava' ? .74 : .62;

    // volante: el tope baja con la velocidad y se añade algo de contravolante automático
    const limite = Math.min(C.giroMax, Math.atan((C.a + C.b) * 9.5 / Math.max(vl * vl, 1)) + (o.fino ? .11 : TECLA.extra));
    let deseo = o.giro * limite;
    if (vl > 6) deseo -= tope(Math.atan2(vt, vl), -.5, .5) * .55;
    // con teclas (todo o nada) el volante entra poco a poco, más despacio cuanto más corre, y vuelve rápido al soltar
    const ritmo = o.fino ? 9 : o.dedo ? TECLA.dedo : o.giro * this.volante > 0 || Math.abs(this.volante) < .01 ? TECLA.entra / (1 + Math.max(0, vl) * TECLA.calma) : TECLA.vuelve / (1 + Math.max(0, vl) * TECLA.calma * .5);
    this.volante += tope(deseo - this.volante, -ritmo * DT, ritmo * DT);

    // motor y cambio automático
    let gas = o.gas, freno = o.freno, atras = false;
    if (freno > 0 && gas === 0 && vl < .8) { atras = true; gas = freno * .55; freno = 0; }
    if (gas > 0 && !atras && vl < -.6) { freno = gas; gas = 0; }
    this.gas = gas; this.freno = freno;
    const rpmRueda = Math.abs(vl) / C.rueda * 9.549 * C.grupo * C.marchas[this.marcha];
    if (this.cambio > 0) this.cambio -= DT;
    else if (rpmRueda > C.sube && this.marcha < C.marchas.length - 1) { this.marcha++; this.cambio = .26; }
    else if (this.marcha > 0 && Math.abs(vl) / C.rueda * 9.549 * C.grupo * C.marchas[this.marcha - 1] < 4600) { this.marcha--; this.cambio = .16; }
    const rpmObj = Math.min(C.corte, Math.max(900 + gas * 1800 * (this.marcha === 0 ? 1 : 0), rpmRueda * (1 + this.patina * .35)));
    this.rpm += (rpmObj - this.rpm) * Math.min(1, DT * 14);
    const par = rpmRueda > C.corte ? 0 : parMotor(Math.max(rpmRueda, 2600 * (this.marcha === 0))) * C.marchas[this.marcha] * C.grupo / C.rueda * C.rinde; // al arrancar patina el embrague
    let tiro = this.cambio > 0 ? 0 : par * gas * (atras ? -1 : 1);
    if (atras && vl < -9) tiro = 0;
    if (!gas && Math.abs(vl) > 1) tiro -= Math.sign(vl) * (300 + this.rpm * .07); // freno motor

    const apoyo = this.aire ? 0 : 1, W = C.masa * G * apoyo, L = C.a + C.b;
    const trans = tope(C.masa * this.axLargo * C.cg / L, -.35 * W, .35 * W);
    const Nd = W * C.b / L - trans, Nt = W * C.a / L + trans;

    const frenada = freno * C.masa * 11 * apoyo, sg = Math.sign(vl) * Math.min(1, Math.abs(vl) / .6);
    let Fd = -frenada * .72 * sg + tiro * apoyo * (1 - C.detras), Ft = -frenada * .28 * sg + tiro * apoyo * C.detras;
    if (o.mano) Ft = -sg * mu * Nt * .8;
    const maxD = mu * Nd, maxT = mu * Nt;
    this.patina += ((Math.abs(Fd) > maxD * .85 || (o.mano && v > 2) ? 1 : 0) - this.patina) * DT * 10;
    Fd = tope(Fd, -maxD * (atras ? .7 : .93), maxD * .7); Ft = tope(Ft, -maxT * .93, maxT * .93); // con gas siempre queda agarre para girar: subvira, pero no se va recto

    const cd = Math.cos(this.volante), sd = Math.sin(this.volante);
    const ld = vt - this.giro * C.a, lt = vt + this.giro * C.b;
    const longD = vl * cd - ld * sd, latD = ld * cd + vl * sd;
    const alfD = Math.atan2(latD, Math.max(Math.abs(longD), 2.5)), alfT = Math.atan2(lt, Math.max(Math.abs(vl), 2.5));
    const Yd = -neumatico(alfD) * Math.sqrt(maxD * maxD - Fd * Fd);
    const Yt = -neumatico(alfT) * Math.sqrt(maxT * maxT - Ft * Ft) * (o.mano ? .6 : 1.07);
    this.derrape = apoyo * Math.min(1, Math.max(0, Math.max(Math.abs(alfT), Math.abs(alfD)) - .13) * 5) * Math.min(1, v / 6);

    const cam = this.firme === 'asfalto' ? 0 : this.firme === 'grava' ? .025 : .075;
    const res = -sg * C.masa * G * (.012 + cam) * apoyo - C.aire * vl * Math.abs(vl);
    const Fl = Fd * cd + Yd * sd + Ft + res - W * Math.sin(this.pend);
    const Fr = Yd * cd - Fd * sd + Yt + (v > .5 ? W * Math.sin(this.peralte) : 0);
    const al = Fl / C.masa, ar = Fr / C.masa;
    this.axLargo += (al + G * Math.sin(this.pend) - this.axLargo) * DT * 12;
    this.vx += (al * fx + ar * rx) * DT; this.vz += (al * fz + ar * rz) * DT;
    this.giro += (-C.a * (Yd * cd - Fd * sd) + C.b * Yt) / C.inercia * DT;
    this.giro *= 1 - DT * (.35 + 3 / (1 + v));
    if (!o.fino && !o.mano && vl > 5) { // control de estabilidad con teclado: frena el giro que sobra antes del trompo
      const agarre = mu * G * .95 / vl, quiere = tope(-vl * Math.tan(-this.volante) / L, -agarre, agarre), desliza = Math.min(1, Math.max(0, Math.abs(Math.atan2(vt, vl)) - .03) * 12);
      if (Math.abs(this.giro) > Math.abs(quiere) || this.giro * quiere < 0) this.giro += (quiere - this.giro) * Math.min(1, DT * TECLA.estable * (.25 + desliza));
    }
    if (v < .25 && !gas && Math.abs(this.pend) < .2) { this.vx *= .96; this.vz *= .96; this.giro *= .9; }

    this.x += this.vx * DT; this.z += this.vz * DT; this.rumbo += this.giro * DT;
    this.#chocar();

    // vertical: pegado al suelo salvo en los cambios de rasante
    const ySuelo = this.suelo(), sube = tope((ySuelo - this.y) / DT, -30, 14);
    this.vy -= G * DT; this.y += this.vy * DT;
    this.aire = this.y > ySuelo + .06;
    if (this.y <= ySuelo + .02) {
      if (this.vy < -3.5) this.golpe = Math.max(this.golpe, Math.min(1, -this.vy / 12));
      this.vBal += (Math.random() - .5) * Math.max(0, -this.vy - 2) * .1;
      this.y = ySuelo; this.vy = this.#subida(vl);
    }
    // carrocería sobre muelles (solo visual)
    const oc = tope(this.axLargo * .0068, -.06, .06), ob = tope(ar * .0095, -.1, .1);
    this.vCab += ((oc - this.cabeceo) * 110 - this.vCab * 11) * DT; this.cabeceo += this.vCab * DT;
    this.vBal += ((ob - this.balanceo) * 110 - this.vBal * 11) * DT; this.balanceo += this.vBal * DT;
    this.rodado += vl / C.rueda * DT; this.velocidad = vl;
  }

  #subida(vl) { return vl * Math.tan(this.pend); }

  #empujar(nx, nz, hondo, rebote = .25, roce = .12) { // n apunta hacia fuera del obstáculo
    this.x += nx * hondo; this.z += nz * hondo;
    const vn = this.vx * nx + this.vz * nz;
    if (vn >= 0) return;
    this.vx -= nx * vn * (1 + rebote); this.vz -= nz * vn * (1 + rebote);
    const k = Math.min(.5, roce * -vn * .06); this.vx *= 1 - k; this.vz *= 1 - k;
    this.giro *= .8; this.golpe = Math.max(this.golpe, Math.min(1, -vn / 14));
  }

  #chocar() {
    const lim = this.m.medio - 60;
    this.x = tope(this.x, -lim, lim); this.z = tope(this.z, -lim, lim);
    if (!this.obstaculos) return;
    const s = Math.sin(this.rumbo), c = Math.cos(this.rumbo);
    for (const l of [.9, -1.55]) { // dos círculos: morro y zaga
      const px = this.x - s * l, pz = this.z - c * l;
      this.obstaculos(px, pz, .82, (nx, nz, d, duro = false) => { const vn = -(this.vx * nx + this.vz * nz); this.#empujar(nx, nz, d); if (vn > 1 && vn / 14 > (this.toque?.fuerza || 0)) this.toque = { x: px - nx * .82, y: this.y, z: pz - nz * .82, nx, nz, fuerza: Math.min(1, vn / 14), duro }; // solo para dibujar el choque
        const par = (-s * l * nz + c * l * nx); this.giro += par * Math.min(1, Math.abs(this.velocidad) / 20) * .02; });
    }
  }
}
