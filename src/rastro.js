// Lo que levanta y deja el coche: humo de goma, polvo, piedrecillas, chispas y huellas.
import * as THREE from 'three';
import { COCHE } from './fisica.js';
import { nieve } from './nieve.js';

const tope = (v, a, b) => Math.min(b, Math.max(a, v)), azar = (a = 1) => (Math.random() - .5) * 2 * a;
const ejeQuePatina = (f) => f.patina > .7 && f.gas > .1 && f.derrape < .3 ? -COCHE.a : COCHE.b; // tracción delantera: con gas patinan las de delante; al derrapar, las de atrás
const HUMO = [.74, .71, .67], POLVO = { grava: [.70, .60, .46], campo: [.62, .49, .30] }, NIEVE = [.86, .89, .96]; // color de lo que se levanta, según el firme
const RUEDA = .7; // del eje del coche a cada rueda

// Nubecillas: láminas que miran a la cámara, con tamaño en metros para que se vean igual de bien desde cualquier vista.
// Usan el material normal de Three, así reciben el sol, la sombra de los árboles y la de las nubes.
function crearNubecillas(esc, ruido) {
  const N = 340, g = new THREE.PlaneGeometry(2, 2), M = new THREE.Matrix4(), l = Array.from({ length: N }, () => ({ vida: 0 })); let k = 0, vivas = 0;
  const datos = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), tinte = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); g.setAttribute('datos', datos); g.setAttribute('tinte', tinte);
  const mat = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false });
  mat.onBeforeCompile = (s) => {
    s.uniforms.ruido = { value: ruido };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 datos; attribute vec3 tinte; varying vec4 vDatos; varying vec3 vTinte; varying vec2 vQ;') // datos: radio, opacidad, giro y edad
      .replace('#include <beginnormal_vertex>', /* glsl */`vDatos = datos; vTinte = tinte; vQ = position.xy;
        vec3 der = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), arr = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), aqui = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
        vec3 objectNormal = normalize(der * position.x * .7 + arr * position.y * .7 + aqui * .4 + vec3(0., .8, 0.));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = (der * position.x + arr * position.y) * datos.x;')
      // se dibuja algo adelantada: así el suelo no la corta en línea recta. Pegada a la cámara se desvanece
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 cerca = projectionMatrix * (mvPosition + vec4(0., 0., datos.x * .6, 0.)); gl_Position.z = cerca.z / cerca.w * gl_Position.w; vDatos.y *= smoothstep(1., 3.4, -mvPosition.z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D ruido; varying vec4 vDatos; varying vec3 vTinte; varying vec2 vQ;')
      .replace('#include <map_fragment>', /* glsl */`float r = length(vQ); if (r > 1.) discard;
        float cs = cos(vDatos.z), sn = sin(vDatos.z); vec2 q = mat2(cs, sn, -sn, cs) * vQ * .11 + vDatos.z * vec2(.37, .71);
        float n = texture2D(ruido, q).r * .65 + texture2D(ruido, q * 2.3 + .4).r * .35;
        float a = smoothstep(1., .15, r + (n - .5) * 1.5) * smoothstep(1., .75, r) * smoothstep(vDatos.w * .5 - .15, vDatos.w * .5 + .35, n + .12); // al envejecer se deshace por los huecos
        diffuseColor = vec4(vTinte * (.8 + .4 * n), a * vDatos.y); if (diffuseColor.a < .004) discard;`);
  };
  const o = new THREE.InstancedMesh(g, mat, N); o.frustumCulled = false; o.receiveShadow = true; o.renderOrder = 3; o.count = 0; esc.add(o);
  return {
    pon(x, y, z, vx, vy, vz, radio, crece, dura, opaca, color) { Object.assign(l[k++ % N], { x, y, z, vx, vy, vz, radio, crece, dura, opaca, color, vida: 1, giro: Math.random() * 6.283, rueda: azar(.5) }); },
    limpiar() { for (const q of l) q.vida = 0; o.count = vivas = 0; },
    actualizar(dt) {
      let n = 0; const roce = Math.exp(-dt * 1.9);
      for (const q of l) {
        if (q.vida <= 0 || (q.vida -= dt / q.dura) <= 0) continue;
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vx = q.vx * roce + .5 * dt; q.vz = q.vz * roce + .2 * dt; q.vy *= roce; q.giro += q.rueda * dt; // el viento la arrastra un poco
        const e = 1 - q.vida; M.makeTranslation(q.x, q.y, q.z); o.setMatrixAt(n, M);
        datos.setXYZW(n, q.radio + q.crece * Math.sqrt(e), q.opaca * Math.min(1, e * 12) * q.vida ** 1.3, q.giro, e); tinte.setXYZ(n++, ...q.color);
      }
      if (n || vivas) o.instanceMatrix.needsUpdate = datos.needsUpdate = tinte.needsUpdate = true; o.count = vivas = n; o.visible = n > 0;
    },
  };
}

// Piedrecillas y chispas: trozos sueltos con su peso, que botan en el suelo
function crearTrozos(esc, altura) {
  const N = 150, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(), V = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), C = new THREE.Color();
  const juego = (g, m) => { const o = new THREE.InstancedMesh(g, m, N); o.frustumCulled = false; o.count = 0; o.setColorAt(0, C); esc.add(o); return { o, k: 0, l: Array.from({ length: N }, () => ({ vida: 0 })) }; };
  const tierra = juego(new THREE.OctahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true })), chispa = juego(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }));
  const mueve = (j, dt, chispas) => {
    let n = 0;
    for (const q of j.l) {
      if (q.vida <= 0 || (q.vida -= dt / q.dura) <= 0) continue;
      q.vy -= 9.81 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      if (q.vy < 0) { const s = altura(q.x, q.z) + .02; if (q.y < s) { q.y = s; q.vy *= -.3; q.vx *= .5; q.vz *= .5; } }
      P.set(q.x, q.y, q.z); const t = q.tam * Math.min(1, q.vida * 4);
      if (chispas) { V.set(q.vx, q.vy, q.vz); Q.setFromUnitVectors(Z, V.clone().normalize()); E.set(t, t, t + V.length() * .02); } else { Q.setFromAxisAngle(Z.set(q.ax, .6, q.az).normalize(), q.vida * 14); Z.set(0, 0, 1); E.set(t, t * .6, t * .8); }
      j.o.setMatrixAt(n, M.compose(P, Q, E)); j.o.setColorAt(n++, chispas ? C.setRGB(7 * q.vida, 3.1 * q.vida ** 2, .7 * q.vida ** 3) : C.setRGB(...q.color));
    }
    j.o.count = n; j.o.visible = n > 0; if (n) j.o.instanceMatrix.needsUpdate = j.o.instanceColor.needsUpdate = true;
  };
  const pon = (j, x, y, z, vx, vy, vz, tam, dura, color) => Object.assign(j.l[j.k++ % N], { x, y, z, vx, vy, vz, tam, dura, color, vida: 1, ax: azar(), az: azar() });
  return { piedra: (...a) => pon(tierra, ...a), chispa: (...a) => pon(chispa, ...a), limpiar() { for (const j of [tierra, chispa]) { for (const q of j.l) q.vida = 0; j.o.count = 0; } }, actualizar(dt) { mueve(tierra, dt, false); mueve(chispa, dt, true); } };
}

// Marcas en el suelo: goma en el asfalto y rodada en la tierra. Multiplican el color de debajo, así conservan su luz y sus sombras.
function crearHuellas(esc, altura) {
  const N = 900, p = new Float32Array(N * 12), o = new Float32Array(N * 12), idx = []; for (let i = 0; i < N; i++) { const a = i * 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(), ap = new THREE.BufferAttribute(p, 3), ao = new THREE.BufferAttribute(o, 3); g.setAttribute('position', ap); g.setAttribute('o', ao); g.setIndex(idx); // o: fuerza, lado y si es tierra
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { nieve }, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    vertexShader: 'attribute vec3 o; varying vec3 v; void main(){ v = o; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 v; uniform float nieve; void main(){ float a = v.x * smoothstep(1., .55, abs(v.y)); gl_FragColor = vec4(mix(vec3(1.), mix(vec3(.16, .16, .18), vec3(.42, .36, .30), v.z), a), 1.); if (nieve > 0.) gl_FragColor.rgb = mix(vec3(1.), vec3(.50, .56, .70), a); }' })); m.frustumCulled = false; esc.add(m);
  let k = 0, antes = null; const ult = [null, null];
  return { limpiar() { o.fill(0); ult[0] = ult[1] = null; ao.needsUpdate = true; }, actualizar(f) {
    const v = Math.abs(f.velocidad), tierra = f.firme !== 'asfalto', eje = tierra ? COCHE.b : ejeQuePatina(f), clase = eje + f.firme; if (clase !== antes) { antes = clase; ult[0] = ult[1] = null; }
    const on = !f.aire && (nieve.value ? v > .5 : tierra ? v > 1 : f.derrape > .3 || (f.patina > .7 && v > 1)), fuerza = tierra ? .5 : tope(Math.max(f.derrape, f.patina * .7) * 1.1, .35, 1), s = Math.sin(f.rumbo), c = Math.cos(f.rumbo);
    [-RUEDA, RUEDA].forEach((l, j) => {
      if (!on) { ult[j] = null; return; }
      const e = [-.1, .1].map(w => { const x = f.x + s * eje + c * (l + w), z = f.z + c * eje - s * (l + w); return [x, tierra ? altura(x, z) + .06 : f.y + .07 - Math.sin(f.pend) * eje, z]; }), a = ult[j];
      if (a && Math.hypot(e[0][0] - a.e[0][0], e[0][2] - a.e[0][2]) < .35) return;
      if (a) { const i = k++ % N, t = +tierra; p.set([...a.e[0], ...a.e[1], ...e[0], ...e[1]], i * 12); o.set([a.fuerza, -1, t, a.fuerza, 1, t, fuerza, -1, t, fuerza, 1, t], i * 12); ap.addUpdateRange(i * 12, 12); ao.addUpdateRange(i * 12, 12); ap.needsUpdate = ao.needsUpdate = true; }
      ult[j] = { e, fuerza: a ? fuerza : 0 }; // el arranque de la marca entra desde cero
    });
  } };
}

export function crearRastro(esc, ruido, altura) {
  const nube = crearNubecillas(esc, ruido), trozos = crearTrozos(esc, altura), huellas = crearHuellas(esc, altura); let ac = 0, acP = 0, golpe = 0;
  return {
    limpiar() { nube.limpiar(); trozos.limpiar(); huellas.limpiar(); ac = acP = golpe = 0; },
    // f: el coche tal como se dibuja. toque: último choque, { x, y, z, nx, nz, fuerza, duro }
    actualizar(f, dt, toque) {
      const v = Math.abs(f.velocidad), tierra = f.firme !== 'asfalto', s = Math.sin(f.rumbo), c = Math.cos(f.rumbo), nev = nieve.value > 0, color = nev ? NIEVE : tierra ? POLVO[f.firme] : HUMO; // con nieve, lo que levantan las ruedas lo pone la ventisca
      const n = f.aire || nev ? 0 : tierra ? tope((v - 1.5) / 13, 0, 1) * (1 + f.derrape * .6) : tope(Math.max(f.derrape - .35, v > 2 ? f.patina - .6 : 0) * 1.7, 0, 1);
      const lleva = tierra ? .42 : .2; // el polvo sigue un poco al coche; el humo se queda donde sale
      const rueda = (l, eje) => [f.x + s * eje + c * l, f.y + .12 - Math.sin(f.pend) * eje, f.z + c * eje - s * l];
      for (ac += n * dt * 115; ac > 1; ac--) {
        const [x, y, z] = rueda(Math.random() < .5 ? RUEDA : -RUEDA, tierra ? COCHE.b : ejeQuePatina(f)), atras = Math.random() * dt; // repartidas a lo largo de lo recorrido: a más velocidad no salen a saltos
        nube.pon(x - f.vx * atras + azar(.12), y + .08, z - f.vz * atras + azar(.12), f.vx * lleva + azar(.7), .35 + Math.random() * .7, f.vz * lleva + azar(.7), .26, (tierra ? 1.25 : 1.05) * (.7 + Math.random() * .6), (tierra ? 1.15 : 1.3) * (.7 + Math.random() * .6), (tierra ? .30 : .22) * (.45 + .55 * n), color);
      }
      if (tierra && !nev && !f.aire) for (acP += tope((v - 4) / 16, 0, 1) * (.5 + f.derrape + f.patina * .5) * dt * 46; acP > 1; acP--) { // piedrecillas que escupen las ruedas
        const [x, y, z] = rueda(Math.random() < .5 ? RUEDA : -RUEDA, COCHE.b), t = .7 + Math.random() * .6;
        trozos.piedra(x, y, z, f.vx * .45 + azar(1.6), 1.2 + Math.random() * 2.4, f.vz * .45 + azar(1.6), .025 + Math.random() * .04, .7 + Math.random() * .5, color.map(q => q * t * .7));
      }
      if (toque && toque.fuerza > .08) { // choque: el estallido sale del punto de contacto, hacia fuera del obstáculo
        const F = toque.fuerza, { x, y, z, nx, nz } = toque, suelo = tierra || nev ? color : POLVO.grava;
        for (let i = 0; i < (toque.duro ? 2 + F * 5 : 4 + F * 12); i++) nube.pon(x + azar(.4), y + .2 + Math.random() * .5, z + azar(.4), nx * 1.5 + f.vx * .2 + azar(1.6), .4 + Math.random(), nz * 1.5 + f.vz * .2 + azar(1.6), .3, .9 + F, .9 + Math.random() * .5, .34, suelo);
        if (toque.duro) for (let i = 0; i < 10 + F * 38; i++) trozos.chispa(x - nx * .12 + azar(.1), y + .5 + Math.random() * .3, z - nz * .12 + azar(.1), f.vx * (.3 + Math.random() * .6) - nx * 1.6 + azar(2), 1 + Math.random() * 3.4, f.vz * (.3 + Math.random() * .6) - nz * 1.6 + azar(2), .028, .25 + Math.random() * .45);
        else for (let i = 0; i < 4 + F * 20; i++) { const t = .6 + Math.random() * .7; trozos.piedra(x + azar(.3), y + .3 + Math.random() * .6, z + azar(.3), nx * 2 + f.vx * .25 + azar(2.4), 1 + Math.random() * 3, nz * 2 + f.vz * .25 + azar(2.4), .03 + Math.random() * .05, .8 + Math.random() * .5, suelo.map(q => q * t)); }
      } else if (f.golpe > golpe + .15) for (let i = 0; i < 6 + f.golpe * 14; i++) { const [x, y, z] = rueda(i % 2 ? RUEDA : -RUEDA, i % 4 < 2 ? COCHE.b : -COCHE.a); nube.pon(x, y, z, f.vx * .3 + azar(1.8), .3 + Math.random() * .5, f.vz * .3 + azar(1.8), .25, 1, .8, .3, tierra || nev ? color : POLVO.grava); } // al caer tras un cambio de rasante
      golpe = f.golpe; nube.actualizar(dt); trozos.actualizar(dt); huellas.actualizar(f);
    },
  };
}
