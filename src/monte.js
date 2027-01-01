// La carretera entre los pueblos: la subida desde El Puente, el robledal entre Barrio y Riego y el monte hasta San Miguel. Colocado sobre la ortofoto del PNOA. Mismo formato que elpuente.js.
// `campo`: fuera de poblado, con hitos y paneles de curva, y sin despejar la vegetación más allá de la cuneta.
const BLOQUE = 0xc9b9a0, bandas = (...l) => l.map(s => [s, s + 2.2, 'bloques']); // bandas de tacos blancos antes de las curvas

const placas = (...l) => ({ placas: l }); // lo que cuelga debajo de una señal: [ancho, alto, texto, fondo, tinta, 'tachada', 'rayas' o 'roja']

export const SUBIDA = {
  nombre: 'Subida', ruta: 'lomba', campo: true, tramo: [662, 1470], despeje: 5.5, quita: [[645.6, -815.4]],
  edificios: [
    // la nave de la cuesta, con el hastial y los dos portones hacia el patio, y el cuerpo que se le añadió a un agua
    { techo: [904.4, -885, 911.2, -853.1, 14.2], alero: [965.89, 966.05], cumbre: [968.23, 8, 0, 0], vuelo: [.3, .12, 0, .12], muro: 'ladrillo', color: 0xe0c8a0, cubre: 'lisa', ctinte: 0xb5aba0, madera: 0xa9a196, bloque: 'nave', caras: {
      1: [['g', .6, null, 4.3, 3.5, { c: 0x7f8b94 }], ['caja', .6, 3.5, .03, 5, .18, .08, 0x8a3a2c], ['v', .1, 2.3, .8, .5, { m: 0x6f757a }], ['caja', .05, 0, .12, .14, 5.6, .14, 0x4a4d50]] } },
    { techo: [918.3, -887.95, 925.1, -856.05, 8.8], alero: [965.98, 965.19], cumbre: [965.98, 0, 0, 0], vuelo: [0, .12, .35, .12], muro: 'ladrillo', color: 0xfbf6ea, cubre: 'lisa', ctinte: 0xb5aba0, madera: 0xa9a196, bloque: 'nave', caras: { 1: [['g', .52, null, 5, 3.2, { c: 0x84909a }]] } },
    // los nichos del cementerio, de espaldas a la entrada
    { techo: [624.5, -814.1, 647.4, -811.2, 3.4], alero: [969.99, 970.59], cumbre: [970.59, 3.4, 0, 0], vuelo: .15, muro: 'sillar', color: 0xe9e6dd, cubre: 'lisa', ctinte: 0x565b60, madera: 0x565b60, bloque: 'nichos', caras: {} },
    { techo: [649.4, -814.2, 654.5, -813.6, 4.6], alero: [969.82, 970.58], cumbre: [970.58, 4.6, 0, 0], vuelo: .15, muro: 'sillar', color: 0xe2dfd6, cubre: 'lisa', ctinte: 0x565b60, madera: 0x565b60, bloque: 'nichos', caras: {} },
    { techo: [623.5, -681, 623.5, -674.3, 6.2], alero: [972.25, 972.25], cumbre: [972.75, 3.1, 0, 0], vuelo: .3, muro: 'ladrillo', color: 0xc07a58, madera: 0x5a4634, caras: { 0: [['p', .7, null, .9, 2, { c: 0x5a4634 }], ['v', .3, 1, .9, .9]] } }, // la caseta de la finca cercada
  ],
  // arcenes claros a los dos lados y las entradas que los cruzan
  firmes: [
    [662, 926, 3.4, 4.5, 'cemento'], [926, 946, 3.4, 9, 'cemento'], [946, 977, 3.4, 4.5, 'cemento'], // a la derecha, la cuneta estrecha de hormigón y las entradas
    [662, 792, -4.8, -3.4, 'hormigon'], [1344, 1354, -8, -3.4, 'tierra'], // a la izquierda, la acera acaba pasadas las bandas
  ],
  calles: [
    { ancho: 11, suelo: 'tierra', puntos: [[928.5, -836], [924, -844], [920, -851.5]] }, // el patio de la nave
    { ancho: 3.6, suelo: 'tierra', puntos: [[914, -848], [909.3, -851.9], [905.8, -858.1], [902.7, -863.7], [897.5, -880], [893.5, -894]] },
    { ancho: [5, 5, 4.4], boca: 4, puntos: [[673.9, -775.6], [669.9, -781], [665.7, -785.7]] }, // al cementerio: asfalto hasta donde se parten los caminos
    { ancho: 3, suelo: 'tierra', puntos: [[666.5, -784.7], [660.3, -789.5], [652.5, -791.1], [637, -793.4], [621.5, -796.8], [605.9, -800.1]] }, { ancho: 3.2, suelo: 'tierra', puntos: [[666.5, -784.7], [664.2, -793.4], [661.5, -802.7], [661.8, -815.2], [664.2, -827.6], [665.7, -840]] },
    { ancho: 15, suelo: 'tierra', puntos: [[654.1, -802], [644.8, -801.2], [633.9, -802]] },
    { ancho: 2.8, suelo: 'tierra', puntos: [[681.7, -767.8], [683.3, -762.4], [685.1, -753], [687.2, -738], [686.6, -724], [682, -706], [679, -688], [677, -664]] }, // el camino de los prados
  ],
  cierres: [
    // el pastor eléctrico de los prados, casi seguido a los dos lados
    ...[[672, 742, 7.4], [768, 877, 7.6], [884, 921, 8.2], [948, 1120, 8], [1124, 1190, 8.4], [1222, 1330, 8.2], [1340, 1468, 8.8], [700, 800, -7.4], [858, 918, -7.6]].map(c => [...c, 1, 'cinta']),
    [939.6, 945.2, 7, .85, 'jersey'], [924.4, 929.8, 6.5, .85, 'jersey'], [812, 852, -6.8, .95, 'seca'],
    [1336, 1343, -9.4, .35, 'cemento', 'malla'], [1343.5, 1349, -9.4, 1.6, 'cancela'], [[[562.3, -696.7], [590, -694.6], [631.2, -691.2], [631.5, -668.5], [620, -674.6], [600, -682.6], [564, -687.3]], .35, 'cemento', 'malla'], // la finca cercada
    [[[656, -820], [656, -826]], 1.9, 'sillar'], [[[656, -829.4], [656, -845], [613, -842], [617, -817.5], [624, -814.6]], 1.9, 'sillar'], [[[656, -826.3], [656, -829.1]], 1.7, 'reja'], // el cementerio
  ],
  pilares: [[1343.2, -9.4, 1.6], [1349.4, -9.4, 1.6]],
  // los que el monte medido no trae; los demás salen solos de arboles.bin
  arboles: [
    ['nogal', 1194.8, -879.5, .89], ['nogal', 1198.2, -868.7, .86], ['nogal', 1189.4, -868.3, .76], ['nogal', 1169.8, -846.5, 1.41], ['nogal', 1127.3, -838.2, .51], ['nogal', 1123.6, -834.4, 1.3], ['nogal', 1121.8, -852.2, .57],
    ['nogal', 1117.7, -847.9, .6], ['nogal', 1116.7, -840.4, .66], ['nogal', 1093.9, -875.1, .63], ['nogal', 1081.5, -849.6, .49], ['nogal', 973.6, -825.5, .84], ['nogal', 938.4, -852.6, .83], ['nogal', 936.1, -839.2, 1.27],
    ['nogal', 930.5, -845.9, .98], ['nogal', 923.1, -837.3, .79], ['nogal', 917, -844.1, .79], ['nogal', 918.9, -832.9, 1.13], ['nogal', 903.7, -795.1, .74], ['nogal', 881.9, -801.7, 1.62], ['nogal', 883.6, -794.5, 1.75],
    ['nogal', 869.7, -834.3, .78], ['nogal', 866.2, -797.2, .47], ['nogal', 783.4, -809.7, 1.35], ['nogal', 784.4, -789.9, .52], ['nogal', 774.3, -805, 1.75], ['nogal', 748.4, -795.5, 1.04], ['nogal', 745.2, -799.4, .56],
    ['nogal', 704.1, -783.1, .48], ['nogal', 679.8, -794.9, .68], ['nogal', 678.5, -761.5, 1.75], ['nogal', 668.9, -793.8, 1.75], ['nogal', 670.9, -760.2, .8], ['nogal', 655.7, -783, .63], ['nogal', 652, -779.2, .46],
    ['nogal', 597, -762.5, .54], ['nogal', 595.5, -766.9, .83], ['nogal', 596, -757.2, 1.29], ['nogal', 597.3, -751.5, 1.16], ['nogal', 590.2, -764.9, .61], ['nogal', 546.3, -647, 1.25], ['nogal', 540, -635.3, .99],
    ['nogal', 506.3, -660.3, .59], ['nogal', 499.6, -664.4, .85], ['nogal', 497.7, -660.2, .66], ['nogal', 497.3, -655.8, .57], ['nogal', 495.3, -645.8, .7], ['nogal', 497.3, -594.5, 1.2], ['nogal', 497.3, -589.1, 1.22],
    ['nogal', 491.3, -591.7, 1.75], ['nogal', 493.6, -585, 1.01],
    ['ciruelo', 576.2, -687.8, .9], ['nogal', 604, -684.5, 1.2], ['conifera', 561.3, -689.6, .62], // la finca cercada
  ],
  postes: [[848, -888], [812, -865], [775, -842], [728, -838], [683, -819], [650, -789], [606, -775], [532, -711], [508, -674], [417, -648]], // por el prado de la derecha: los seis últimos, cruzados desde varias fotos; los de la nave, a ojo
  farolas: [[692, 5.4], [709, -5], [744, -5.2], [777, -5.2]],
  senales: [
    [763.8, 5, 'adelantar', 0, placas([1.35, .52, 'EL PUENTE|DE SANABRIA', 0xfbfbf8, 0x15171a, 'tachada'])], [978.5, 4.8, '70'], [1017.3, 5.3, 'ciervo', 0, placas([.62, .16, '1 km'], [.3, .55, 'km|1'])], [1030, -6.4, 'peligro'],
    [1071.9, 5.3, 'curvas', 0, placas([.6, .6, '40', 0x1550a5, 0xffffff])], [1444.5, -4.8, 'curvas', 0, placas([.6, .6, '40', 0x1550a5, 0xffffff])],
    [729, -7, 'letrero', 0, { alto: 1.9, pies: [0], placas: [[.75, .8, '']] }], [880.6, 5.8, 'letrero', 0, { alto: 2.3, pies: [-.6, .6], placas: [[1.6, .8, 'DIPUTACIÓN|DE ZAMORA', 0xfbfbf8, 0x15171a, 'roja'], [1.6, .26, 'Carretera Provincial']] }],
    [1174.6, 6.1, 'letrero', [-1, .1], { alto: 1.75, pies: [-.5, .5], placas: [[1.3, .5, '', 0x7a4a2a]] }], // al que baja
    [667.8, -776, 'stop', [-.3, -1]], [668.3, -775.1, 'letrero', [1, .15], { alto: 1.15, pies: [0], placas: [[.62, .32, 'CEMENTERIO', 0xd8402f, 0x15171a]], palo: 0x6a4630 }], // el cruce del cementerio
    ...[[681, -5.6], [704, -7], [1135, -6.4], [1367.4, -5.9], [1388, -6]].map(p => [...p, 'flechas']), ...[[814, 5.8], [832.6, 5.8], [862, 5.8], [1195.3, 6.2], [1314, 6.7]].map(p => [...p, 'curva'])],
  piezas: [
    ['caja', 867.2, -818, -.3, .12, 1.6, .12, 0, 0xe9e8e2], ['caja', 867.2, -818, -.3, .34, .42, .34, 0, 0xa9a59b], ['caja', 946.9, -829, -.3, .13, 1.7, .13, 0, 0xa9a59b], // dos mojones
    ['caja', 912.6, -851.3, -.2, 1.7, 1.4, 1.3, -.21, 0xb9ad98, 'ladrillo'], ['caja', 912.6, -851.3, 1.2, 1.9, .08, 1.5, -.21, 0x6a5f54], // la caseta de la puerta de la nave
    ...[-822.5, -828, -833.5, -839].flatMap((z, i) => Array.from({ length: 9 }, (_, k) => 619.5 + k * 4 + i % 2).flatMap(x => [['caja', x, z, -.2, 1, .65, 2.1, 0, 0xb9b8b2], ['caja', x, z - .95, .4, .09, 1.15, .09, 0, 0xe3e1da], ['caja', x, z - .95, 1.15, .5, .09, .09, 0, 0xe3e1da]])), // las tumbas
    ...[627, 632.5, 638, 643.5, 652].flatMap(x => [['caja', x, -812 - (x - 636) * -.126, 3.1, .07, .75, .07, 0, 0xe9e8e2], ['caja', x, -812 - (x - 636) * -.126, 3.5, .4, .07, .07, 0, 0xe9e8e2]]), // y las cruces de los nichos
  ],
  marcas: bandas(742.4, 755.8, 771.7, 791.2),
};

export const ROBLEDAL = {
  nombre: 'Robledal', ruta: 'lomba', campo: true, tramo: [3032, 3184], despeje: 5.2,
  edificios: [ // la casa de cemento de detrás de las arizónicas
    { techo: [-984.1, 14.7, -983.05, 25, 12.4], alero: [978.26, 978.21], cumbre: [979.48, 5.9, 0, 1], vuelo: [.6, .4, .6, 0], muro: 'revoco', color: 0xa9a294, madera: 0x5a3b26, bloque: 'robledal', hueco: { m: 0x6a4630, r: null }, caras: {
      0: [['v', .3, 3, .9, 1], ['v', .7, 3, .9, 1]],
      2: [['corredor', .04, .36, 2.7, 2.2, { c: 0x7a4630, d: .9, postes: 2, macizo: true }], ['g', .22, null, 2.6, 2.1, { c: 0x7a5a48 }], ['v', .62, 3.1, .9, .75], ['v', .84, 3.1, .9, .75]] } },
  ],
  firmes: [[3112.6, 3119, 3.4, 8, 'cemento']],
  calles: [{ ancho: 2.6, suelo: 'tierra', puntos: [[-963, 32], [-962.6, 42], [-961.8, 56], [-962.4, 72], [-964, 90]] }],
  cierres: [
    [3060, 3078, -5.4, .5, 'seca'], [3098, 3112, 4.5, .5, 'seca'], [3113, 3119, 4.1, 2.4, 'marron'], [3119.3, 3135.4, 4.1, 1.7, 'cal'], [3160, 3182, 5, .5, 'seca'], [3150, 3168, -5.3, 1, 'malla'],
  ],
  pilares: [[3112.6, 4.2, 3]],
  arboles: Array.from({ length: 6 }, (_, i) => ['conifera', 3120.4 + i * 2.7, 5.5, .85 + (i * .37 % 1) * .3]), // las arizónicas de la tapia
  senales: [[3155.6, 4.2, 'estrecha']],
};

const KM4 = { alto: 1.15, pies: [0], placas: [[.38, .2, 'DIPUTACIÓN DE|ZAMORA'], [.38, .13, 'ZA-P-2667'], [.38, .38, 'km|4']] };
export const MONTE = {
  nombre: 'Monte', ruta: 'lomba', campo: true, tramo: [3736, 4229], despeje: 5.2,
  edificios: [],
  firmes: [
    [3741, 3764, -4.3, -3.2, 'cemento'], [3808, 3822, 3.4, 7, 'tierra'], [4022, 4052, -7.5, -3.3, 'tierra'], [4052, 4080, -6, -3.3, 'tierra'], [4203, 4212, 3.4, 6, 'tierra'], // la acera de la finca, apartaderos y bocas de los caminos
  ],
  calles: [
    { ancho: 2.8, suelo: 'tierra', boca: 4, por: [[3848, 4.5], [3847, 14], [3843, 22], [3838, 32]] }, { ancho: 2.8, suelo: 'tierra', boca: 4, por: [[3848, -4.5], [3849, -14], [3853, -23], [3858, -34]] },
    { ancho: [6, 4, 3, 3, 3], suelo: 'tierra', puntos: [[-1402.5, 680.5], [-1408.2, 674.9], [-1413.2, 669.3], [-1420, 664.9], [-1429.4, 659.3]] }, { ancho: [5, 3.5, 3, 3, 3], suelo: 'tierra', puntos: [[-1417.8, 702.7], [-1414.1, 708.4], [-1409.1, 714.6], [-1404.7, 719.6], [-1398.5, 727.1]] },
    { ancho: [6, 7, 6, 4], suelo: 'tierra', puntos: [[-1391.5, 684], [-1385, 691], [-1376, 697], [-1364, 702]] },
  ],
  cierres: [
    [3741.7, 3746, -4.5, .5, 'piedra', 'reja'], [3746.4, 3749.8, -4.5, 1.5, 'cancela'], [3750.2, 3757, -4.5, .5, 'piedra', 'reja'], [3757.4, 3764, -4.7, .5, 'piedra', 'reja'], [[[-1354.3, 400.5], [-1346, 402.3], [-1338.6, 403.8]], 1, 'piedra'], // la finca de las coníferas
    [3738, 3762, 4.9, .4, 'seca'], [3764, 3800, 4.6, .35, 'seca'], [3850.5, 3864, -4.3, 1, 'seca'], [3876, 3888, 5.6, .5, 'seca'], [4018, 4029, 4.3, .5, 'seca'], [4092, 4106, 4.6, .8, 'seca'],
    [4112, 4150, 4.5, 1, 'seca'], [4153.5, 4186, 4.6, 1.1, 'seca'], [4120, 4206, -4.3, .45, 'seca'], [4206.3, 4229, -4.5, 1, 'seca'],
  ],
  pilares: [[3741.4, -4.5, 1.6], [3746.2, -4.5, 1.6], [3750, -4.5, 1.6], [3757.2, -4.6, 1.6]],
  arboles: [
    ['conifera', -1347.9, 404.6, 1.6], ['conifera', -1340.5, 407.5, 1.4], ...Array.from({ length: 14 }, (_, i) => ['chopo', 3806 + i * 3, 9 + (i % 3) * 5.5 + (i * .61 % 1) * 2, .95 + (i * .37 % 1) * .3]), // la chopera
    ...[[3796, -7.2], [3870, -7], [4140, 7], [4166, 7.2], [4198, -6.4], [4204, -6.2], [4211, -6.6], [4217, -6.4], [4223, -6.6]].map(([s, l], i) => ['zarza', s, l, .7 + (i * .37 % 1) * .5]),
  ],
  senales: [
    [-1364.9, 441.3, 'letrero', [-.64, .77], { alto: 1.85, pies: [-.35, .35], disco: '30', placas: [[1.15, .5, 'RIEGO|DE LOMBA', 0xfbfbf8, 0x15171a, 'pueblo']] }], [3822.6, -4.6, 'estrecha'],
    [3978.1, 5.3, 'letrero', 0, KM4], [3980.9, -3.9, 'letrero', 0, KM4], [4027.5, -4.3, 'flechas', 0, 3], [4152.8, 4.4, 'estrecha'], [-1544.1, 767.5, 'curva', [.59, -.8], 2], [-1544.3, 773.6, 'flechas', [.53, .85], 2],
    [-1545.2, 774.9, 'letrero', [.58, .82], { alto: 1.75, pies: [-.3, .3], disco: '40', placas: [[.9, .5, 'SAN MIGUEL|DE LOMBA', 0xfbfbf8, 0x15171a, 'tachada']] }],
    [-1541.4, 789.5, 'letrero', [.07, -1], { alto: 1.9, pies: [-.4, .4], disco: '30', placas: [[1.3, .5, 'SAN MIGUEL|DE LOMBA', 0xfbfbf8, 0x15171a, 'pueblo']] }],
  ],
  postes: [[3741.2, -4.1, false], [-1381.3, 456.2], [], [-1492, 709.6], [4204, 7.6]], // entre el segundo y el tercero la línea va por dentro del monte y no se ve; el último, a ojo
};
