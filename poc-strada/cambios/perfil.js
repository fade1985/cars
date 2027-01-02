// Medidas de la calzada y de la rejilla del terreno. Lo comparten el generador del tramo y el juego.
export const MEDIA = 2.25; // media calzada: entre Riego y San Miguel la medida va de 1,9 a 2,4 m
export const NOMINAL = 4.25, ANCHO = MEDIA / NOMINAL; // la de Strada, a la que están hechos sus materiales
export const PASO_D = 2;
// Metros desde el eje en los que se dibuja el terreno. Strada cuenta con que haya 33 y con que el decimocuarto sea 32
export const CORTES = [1.95, 2.3, 2.7, 3.25, 3.95, 4.9, 6.1, 7.5, 9.4, 12, 15.5, 20, 25.9, 32, 36.4, 41, 46.6, 53, 59.7, 66, 71, 79.7, 88, 97, 108.5, 121, 135, 150.5, 167, 182, 202, 331, 468];
// Hasta 32 m, en perpendicular a la carretera; más allá, en perpendicular al rumbo general, para que las curvas no plieguen la ladera
export function desviar(r, i, l) {
  const q = Math.max(-32, Math.min(32, l)), e = l - q;
  return [r.x[i] + q * Math.cos(r.a[i]) + e * Math.cos(r.a2[i]), r.z[i] + q * Math.sin(r.a[i]) + e * Math.sin(r.a2[i])];
}
