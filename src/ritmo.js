// Ritmo de dibujo: uno de cada N refrescos de la pantalla, siempre los mismos, sin bajar de `minimo` fps.
// A 144 Hz salen 72 fps regulares; un tope fijo de 60 alternaría 2 y 3 refrescos y se vería a tirones.
export function crearRitmo(minimo = 60) {
  const dif = []; let antes = null, ult = -1e9, refresco = 1000 / 60, cada = 1, k = 0;
  return (ahora) => { // devuelve si toca dibujar
    if (antes !== null && ahora > antes) { dif[k++ % 120] = ahora - antes; if (k % 30 === 0) { refresco = [...dif].sort((a, b) => a - b)[Math.floor(dif.length * .1)]; cada = Math.max(1, Math.floor(1000 / refresco / (minimo - 2))); } }
    antes = ahora; if (ahora - ult < (cada - .5) * refresco) return false;
    ult = ahora; return true;
  };
}
