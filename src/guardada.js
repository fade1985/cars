// La sombra del sol, guardada. Lo que no se mueve solo se vuelve a dibujar en el mapa al avanzar unos metros; en cada fotograma se copia ese mapa y encima van los coches.
import * as THREE from 'three';

const AVANCE = .07; // cuánto se deja avanzar antes de rehacerla, en partes de lo que abarca el mapa a cada lado. La sombra lejana entra antes del borde contando con ello (lejanas.js)

export class SombraGuardada {
  constructor(gl, sol) {
    Object.assign(this, { gl, sol, fija: null, vale: false, clave: '', activa: true }); this.centro = new THREE.Vector3(1e9, 0, 0); this.moviles = new THREE.Object3D(); // moviles: no se añade a la escena, solo lleva los coches de paso
    const mapa = gl.shadowMap, hacer = mapa.render; mapa.render = (luces, esc, cam) => { if (this.activa && luces.length === 1 && luces[0] === sol && (mapa.autoUpdate || mapa.needsUpdate)) this.#dibujar((e) => hacer.call(mapa, luces, e, cam), esc); else hacer.call(mapa, luces, esc, cam); };
  }
  // Dónde tiene que mirar el sol. `clave`: todo lo que, si cambia, obliga a rehacerla; sin ella se rehace siempre. Devuelve si toca moverlo ahí
  toca(x, z, S, clave, coches) {
    this.moviles.children = coches; if (this.activa && clave && clave === this.clave && Math.hypot(x - this.centro.x, z - this.centro.z) < S * AVANCE) return false;
    this.clave = clave; this.centro.set(x, 0, z); this.vale = false; return true;
  }
  #dibujar(hacer, esc) {
    const { gl, sol: { shadow: s }, moviles: { children: coches } } = this, n = s.mapSize.x;
    if (!this.fija) { this.fija = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat }); this.fija.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); } // igual que la de Three, para poder copiarla
    if (!this.vale) { const viva = s.map, vis = coches.map(o => o.visible); for (const o of coches) o.visible = false; s.map = this.fija; try { hacer(esc); } finally { s.map = viva; coches.forEach((o, i) => { o.visible = vis[i]; }); } this.vale = true; }
    const borrar = gl.clear; gl.clear = () => this.#copiar(n); try { hacer(this.moviles); } finally { gl.clear = borrar; } // en vez de borrar el mapa, se empieza por la copia
  }
  #copiar(n) {
    const c = this.gl.getContext(), de = (t) => this.gl.properties.get(t).__webglFramebuffer;
    c.bindFramebuffer(c.READ_FRAMEBUFFER, de(this.fija)); c.blitFramebuffer(0, 0, n, n, 0, 0, n, n, c.DEPTH_BUFFER_BIT, c.NEAREST); c.bindFramebuffer(c.READ_FRAMEBUFFER, de(this.sol.shadow.map));
  }
}
