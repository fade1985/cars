// Ritmo de dibujo: uno de cada N refrescos de la pantalla, siempre los mismos, sin bajar de `minimo` fps.
// A 144 Hz salen 72 fps regulares; un tope fijo de 60 alternaría 2 y 3 refrescos y se vería a tirones.
export function crearRitmo(minimo = 60) {
  const dif = []; let extra = 0, antes = null, ult = -1e9, refresco = 1000 / 60, cada = 1, k = 0;
  const toca = (ahora) => { // devuelve si toca dibujar
    if (antes !== null && ahora > antes) { dif[k++ % 120] = ahora - antes; if (k % 30 === 0) { refresco = [...dif].sort((a, b) => a - b)[Math.floor(dif.length * .1)]; cada = Math.max(1, Math.floor(1000 / refresco / (minimo - 2))) + extra; } }
    antes = ahora; if (ahora - ult < (cada - .5) * refresco) return false;
    ult = ahora; return true;
  };
  toca.toca = () => cada * refresco; // ms que debería haber entre un fotograma y otro
  toca.frenar = () => { if (1000 / refresco / (cada + 1) < 28) return false; extra++; cada++; return true; }; // un refresco más por fotograma, sin bajar de unos 30 fps; devuelve si se puede
  return toca;
}

// Avisa cuando se pierden demasiados fotogramas. La media no sirve: saltar entre 72 y 48 fps da unos buenos 60 y se ve a tirones.
const VENTANA = 90, PERDIDOS = .12; // fotogramas que se miran y parte de ellos que puede llegar tarde
export function crearVigia() {
  let n = 0, tarde = 0; const vigia = (ms, debe) => { n++; if (ms > debe * 1.3) tarde++; if (n < VENTANA) return false; const mal = tarde > n * PERDIDOS; n = tarde = 0; return mal; };
  vigia.olvidar = () => { n = tarde = 0; }; return vigia;
}
