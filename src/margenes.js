// Lo que hay de verdad a los lados de la carretera, mirado en Street View metro a metro. La forma de la cuneta y el sitio y la altura de cada planta los mide el láser (tools/medir/); aquí solo se dice qué es cada cosa. Sin dependencia de Three.js.

// Por cada separación de SEPARA (mundo.js), cuánta gravilla: más de 1, piedra blanca suelta; menos de 0, hojas secas
const GRAVA = [1.6, 1.6, 1.55, 1.45, 1.2, .62, .3, .1, 0, 0, 0, 0], TIERRA = [1, .85, .66, .5, .4, .28, .16, .08, 0, 0, 0, 0], HIERBA = [.8, .4, .18, .06, 0, 0, 0, 0, 0, 0, 0, 0], HOJAS = [.5, 0, -.5, -.85, -1, -1, -1, -1, -.9, -.7, -.35, 0];
// suelo del borde; alta: cuánto levanta la hierba; seca: de verde a dorada; plantas: reparto de escobas, zarzas, brotes de roble y helechos
export const TIPOS = {
  monte: { suelo: GRAVA, alta: 1, seca: 1, plantas: [.8, .1, .1, 0] }, // metro de piedra blanca, pasto dorado y escobas
  talud: { suelo: TIERRA, alta: 1, seca: 1, plantas: [.6, .25, .15, 0] }, // lo mismo sin la piedra
  finca: { suelo: TIERRA, alta: .75, seca: .8, plantas: [.25, .5, .25, 0] },
  pinar: { suelo: TIERRA, alta: .25, seca: 1, plantas: [.5, .3, .2, 0], pinos: true },
  prado: { suelo: HIERBA, alta: .5, seca: .35, plantas: [.05, .4, .5, .05] },
  seto: { suelo: HIERBA, alta: .3, seca: .2, plantas: [0, .45, .55, 0] },
  bosque: { suelo: HOJAS, alta: 0, seca: .5, plantas: [0, .25, .35, .4] },
  pueblo: { suelo: TIERRA, alta: .2, seca: .6, plantas: [0, .6, .4, 0] },
};
// `tramos`: desde qué metro, lado izquierdo y lado derecho. `railes`: los quitamiedos que existen, además de los de los puentes: desde, hasta y lado. `cortes`: donde no llegan ni esos. Aquí no hay hitos, y los paneles de curva van con las señales de cada calle
export const LOMBA = {
  ref: 'ZA-P-2667', ini: 22, fin: 4547,
  tramos: [
    [0, 'pueblo', 'pueblo'], [400, 'pueblo', 'finca'], [500, 'finca', 'pueblo'], [604, 'talud', 'pinar'], [662, 'talud', 'talud'], [975, 'monte', 'monte'], [1530, 'finca', 'finca'], [1640, 'talud', 'finca'], [1696, 'seto', 'finca'], [1746, 'talud', 'finca'],
    [1925, 'finca', 'pinar'], [1972, 'talud', 'pueblo'], [2590, 'prado', 'prado'], [2735, 'pueblo', 'pueblo'], [2925, 'prado', 'seto'], [3010, 'bosque', 'bosque'], [3270, 'bosque', 'pueblo'], [3330, 'pueblo', 'pueblo'], [3568, 'seto', 'seto'],
    [3650, 'bosque', 'bosque'], [3740, 'prado', 'prado'], [3800, 'bosque', 'bosque'], [4025, 'bosque', 'talud'], [4056, 'bosque', 'bosque'], [4140, 'prado', 'bosque'], [4185, 'seto', 'bosque'], [4230, 'pueblo', 'pueblo'],
  ],
  railes: [], cortes: [[126, 160, 1], [139.5, 160, -1]],
};
// El tipo de margen de un lado de la vía, o nulo si esa carretera no está revisada
export function margenEn(m, v, s, lado) {
  const g = m.margen; if (!g || v.ref !== g.ref || s < g.ini - 10 || s > g.fin + 30) return null;
  let t = g.tramos[0]; for (const k of g.tramos) if (s >= k[0]) t = k; else break; return TIPOS[t[lado < 0 ? 1 : 2]];
}
