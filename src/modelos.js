// Los modelos de coche y el que se está usando. El primero es el principal; los `legacy` se conservan, pero ya no se trabaja en ellos.
// Cada uno se baja o se construye la primera vez que se usa.
import { crearCoche, crearGhia } from './coche.js';
import { crearDeFotos } from './orion.js';
import { crearCivic } from './civic.js';
import { conducir } from './fisica.js';
import { aligerarCoche } from './ligero.js';
import { nevable } from './nieve.js';

export const MODELOS = [
  { id: 'fotos', nombre: 'Orion de las fotos', archivo: 'orion-fotos.glb', hacer: crearDeFotos }, // de Tripo, a partir de fotos; trae las sombras en su propia textura
  { id: 'civic', nombre: 'Honda Civic', archivo: 'civic.glb', hacer: crearCivic }, // el de 2008, también de Tripo; con su propia física
  { id: 'ghia', nombre: 'Ford Orion Ghia', archivo: 'orion-ghia.glb', sombras: 'orion-ghia.bin', legacy: true }, // modelado en Blender
  { id: 'orion', nombre: 'Ford Orion', sombras: 'orion.bin', legacy: true }, // hecho por código
];
export const RESERVA = MODELOS.find(m => !m.archivo); // no hay que bajarlo: es el que sale si falla el elegido
const baja = (n) => fetch('./datos/' + n).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${n}: ${r.status}`)));
const sombrea = (coche, m) => baja(m.sombras).then(d => { if (!coche.sombrear(d)) throw 'no es de esta forma; ejecuta node tools/sombras.mjs'; }).catch(e => console.warn('Coche sin sombras propias:', e)); // sin ellas se ve algo más plano, pero se juega igual

const NEVADAS = ['pintura', 'hondo', 'pliegue', 'brillo', 'negro', 'plastico', 'llanta', 'panel', 'chapa', 'tapacubos'];
export async function leerGhia(datos, hacer = crearGhia) { // de los bytes del .glb al coche
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); return hacer((await new GLTFLoader().parseAsync(datos, '')).scene);
}

// Hace de coche para el resto del juego: se le cambia el modelo sin que nadie más se entere
export function crearFlota(movil) { // hasta el primer `usar` no hay coche
  const hechos = new Map(); let usa, pintura, postura, pedido = 0;
  const prepara = (m, coche) => {
    if (m.sombras) sombrea(coche, m); const deLejos = movil && !m.hacer ? aligerarCoche(coche) : null; // el de las fotos ya trae su versión de lejos
    for (const k of NEVADAS) if (coche.mats[k]) nevable(coche.mats[k], { coche: true }); return { m, coche, deLejos };
  };
  const trae = (m) => { // el que falla no se guarda: se puede volver a intentar
    if (!hechos.has(m.id)) hechos.set(m.id, (m.archivo ? baja(m.archivo).then(d => leerGhia(d, m.hacer)) : Promise.resolve().then(() => crearCoche())).then(c => prepara(m, c)).catch(e => { hechos.delete(m.id); throw e; }));
    return hechos.get(m.id);
  };
  return {
    get modelo() { return usa.m; }, get raiz() { return usa.coche.raiz; }, get caja() { return usa.coche.caja; }, get mats() { return usa.coche.mats; }, get ojo() { return usa.coche.ojo; }, get ficha() { return usa.coche.ficha; },
    async usar(m) { // devuelve si al final se ha puesto: mientras baja se puede haber elegido otro
      const este = ++pedido, n = await trae(m); if (este !== pedido) return false; if (n === usa) return true;
      const padre = usa?.coche.raiz.parent; usa?.coche.raiz.removeFromParent(); usa = n; conducir(n.coche.ficha); padre?.add(n.coche.raiz);
      if (pintura) n.coche.pintar(...pintura); if (postura) n.coche.actualizar(postura); return true;
    },
    pintar(...p) { pintura = p; usa?.coche.pintar(...p); },
    actualizar(f, alfa) { postura = f; usa.coche.actualizar(f, alfa); },
    deLejos(si) { usa.deLejos?.(si); },
  };
}
