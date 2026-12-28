// Los modelos de coche y el que se está usando. El Orion se hace por código al arrancar; los que vienen en un archivo se bajan al elegirlos.
import { crearCoche, crearGhia } from './coche.js';
import { aligerarCoche } from './ligero.js';

export const MODELOS = [
  { id: 'orion', nombre: 'Ford Orion', sombras: 'orion.bin' },
  { id: 'ghia', nombre: 'Ford Orion Ghia', archivo: 'orion-ghia.glb', sombras: 'orion-ghia.bin' }, // modelado en Blender
];
const baja = (n) => fetch('./datos/' + n).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${n}: ${r.status}`)));
const sombrea = (coche, m) => baja(m.sombras).then(d => { if (!coche.sombrear(d)) throw 'no es de esta forma; ejecuta node tools/sombras.mjs'; }).catch(e => console.warn('Coche sin sombras propias:', e)); // sin ellas se ve algo más plano, pero se juega igual

export async function leerGhia(datos) { // de los bytes del .glb al coche
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); return crearGhia((await new GLTFLoader().parseAsync(datos, '')).scene);
}

// Hace de coche para el resto del juego: se le cambia el modelo sin que nadie más se entere
export function crearFlota(movil) {
  const hechos = new Map(); let usa, pintura, postura, pedido = 0;
  const prepara = (m, coche) => { sombrea(coche, m); return { m, coche, deLejos: movil ? aligerarCoche(coche) : null }; };
  const trae = (m) => { // el que falla no se guarda: se puede volver a intentar
    if (!hechos.has(m.id)) hechos.set(m.id, baja(m.archivo).then(leerGhia).then(c => prepara(m, c)).catch(e => { hechos.delete(m.id); throw e; }));
    return hechos.get(m.id);
  };
  usa = prepara(MODELOS[0], crearCoche()); hechos.set(usa.m.id, Promise.resolve(usa));
  return {
    get modelo() { return usa.m; }, get raiz() { return usa.coche.raiz; }, get caja() { return usa.coche.caja; }, get mats() { return usa.coche.mats; },
    async usar(m) { // devuelve si al final se ha puesto: mientras baja se puede haber elegido otro
      const este = ++pedido, n = await trae(m); if (este !== pedido) return false; if (n === usa) return true;
      const padre = usa.coche.raiz.parent; usa.coche.raiz.removeFromParent(); usa = n; padre?.add(n.coche.raiz);
      if (pintura) n.coche.pintar(...pintura); if (postura) n.coche.actualizar(postura); return true;
    },
    pintar(...p) { pintura = p; usa.coche.pintar(...p); },
    actualizar(f, alfa) { postura = f; usa.coche.actualizar(f, alfa); },
    deLejos(si) { usa.deLejos?.(si); },
  };
}
