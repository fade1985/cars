// Lo que en Strada está pensado para un sitio fijo de su recorrido (pueblos, lago, puentes, túneles…): aquí no se dibuja.
import { DataTexture, Group, Matrix4 } from 'three';
const nada = () => ({ root: new Group(), update() {} }), cargar = async () => nada();
export { cargar as loadVillages, cargar as loadBridges, cargar as loadTunnels, cargar as loadFunivia, cargar as loadStella, cargar as loadForte, cargar as loadWings, cargar as loadPorto, cargar as loadCascata, cargar as loadObservatory, cargar as loadTiming };
export async function loadBasin(u) { const t = new DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; u.lagoMap = { value: t }; u.lagoVP = { value: new Matrix4() }; return nada(); }
export class Riva { constructor() { Object.assign(this, nada()); } }
export const readRiva = async () => null, pietraData = async () => null, argineData = async () => null;
export class Pietra { constructor() { Object.assign(this, nada(), { populate() {} }); } }
export class Argine extends Pietra {}
export const sampleCarrier = () => null, capacity = 0, lowerSite = () => null;
