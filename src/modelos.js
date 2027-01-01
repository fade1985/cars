// Los modelos de coche y el que se está usando. El primero es el principal. Cada uno se baja la primera vez que se usa.
import { crearOrion, crearOrionAntiguo } from './orion.js';
import { crearCivic } from './civic.js';
import { crearSuzuki } from './suzuki.js';
import { conducir } from './fisica.js';
import { nevable } from './nieve.js';
import { ligero } from './comprimidos.js';
import { conReflejo } from './reflejo.js';
import { desvanecible } from './maqueta.js';

export const MODELOS = [
  { id: 'fotos', nombre: 'Ford Orion Ghia Si', archivo: 'orion.glb', hacer: crearOrion }, // de Tripo, a partir de fotos
  { id: 'civic', nombre: 'Honda Civic', archivo: 'civic.glb', hacer: crearCivic, cuadro: 'civic' }, // el de 2008, también de Tripo; con su propia física y su cuadro en dos piezas
  { id: 'suzuki', nombre: 'Suzuki Samurai', archivo: 'suzuki.glb', hacer: crearSuzuki, color: 'rojo', cuadro: 'samurai' }, // el largo, con techo duro; de Tripo y con su propia física y su cuadro de mandos (los que no dicen `cuadro` llevan el del Orion). `color`: el suyo de serie, que se elige aparte del de los demás
  { id: 'antiguo', nombre: 'Orion antiguo', archivo: 'orion-antiguo.glb', hacer: crearOrionAntiguo }, // el Orion que hubo antes del principal: otra malla de Tripo, con la chapa repintada
];
export const reserva = (m) => MODELOS.find(o => o !== m); // el que sale si falla el elegido
const baja = async (n) => fetch('./datos/' + await ligero(n)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${n}: ${r.status}`)));

const NEVADAS = ['negro', 'chapa', 'tapacubos'];
async function leer(datos) { // de los bytes del .glb a la escena, que se guarda sin tocar: de ella sale cada coche
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')]);
  return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(datos, '')).scene;
}
// Otra igual que comparte mallas y texturas, pero con sus propios materiales: así cada coche lleva su color
function copia(escena) { const mats = new Map(), e = escena.clone(); e.traverse((o) => { if (!o.isMesh) return; if (!mats.has(o.material)) mats.set(o.material, o.material.clone()); o.material = mats.get(o.material); }); return e; }

// Hace de coche para el resto del juego: se le cambia el modelo sin que nadie más se entere
export function crearFlota() { // hasta el primer `usar` no hay coche
  const escenas = new Map(), hechos = new Map(), libres = []; let usa, pintura, postura, pedido = 0;
  const prepara = (m, coche) => { for (const k of NEVADAS) if (coche.mats[k]) nevable(coche.mats[k], { coche: true }); for (const m of Object.values(coche.mats)) conReflejo(m); return { m, coche }; };
  const una = (mapa, m, haz) => { if (!mapa.has(m.id)) mapa.set(m.id, haz().catch(e => { mapa.delete(m.id); throw e; })); return mapa.get(m.id); }; // el que falla no se guarda: se puede volver a intentar
  const hacer = async (m) => prepara(m, m.hacer(copia(await una(escenas, m, () => baja(m.archivo).then(leer))))), trae = (m) => una(hechos, m, () => hacer(m));
  return {
    get modelo() { return usa.m; }, get raiz() { return usa.coche.raiz; }, get caja() { return usa.coche.caja; }, get mats() { return usa.coche.mats; }, get ojo() { return usa.coche.ojo; }, get ficha() { return usa.coche.ficha; },
    async usar(m) { // devuelve si al final se ha puesto: mientras baja se puede haber elegido otro
      const este = ++pedido, n = await trae(m); if (este !== pedido) return false; if (n === usa) return true;
      const padre = usa?.coche.raiz.parent; usa?.coche.raiz.removeFromParent(); usa = n; conducir(n.coche.ficha); padre?.add(n.coche.raiz);
      if (pintura) n.coche.pintar(...pintura); if (postura) n.coche.actualizar(postura); return true;
    },
    pintar(...p) { pintura = p; usa?.coche.pintar(...p); },
    actualizar(f, alfa) { postura = f; usa.coche.actualizar(f, alfa); },
    // Otro coche más, para un rival: { m, coche, presencia }. Al acabar se devuelve y sirve para el siguiente
    async otro(m) { const i = libres.findIndex(o => o.m === m); if (i >= 0) return libres.splice(i, 1)[0]; const n = await hacer(m); n.presencia = desvanecible(n.coche.raiz); return n; },
    devolver(n) { n.coche.raiz.removeFromParent(); libres.push(n); },
  };
}
