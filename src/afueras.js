// Entre pueblos: la salida de El Puente (chalés, pisos y las cabañas del pinar) y las naves y fincas de antes de Barrio de Lomba. Mismo formato que elpuente.js y sanmiguel.js.
const CREMA = 0xe6dcc6, BLANCO = 0xebe8df, TABLA = 0xa87a4c, TEJO = 0x7a3a2a;
const cabana = (x, z) => ({ en: [x, z], color: TABLA, plantas: ['vp'], altura: 2.4, tejado: 'dos', marco: 0x5b3b28 });
export const AFUERAS = {
  nombre: 'Afueras', ruta: 'lomba', tramo: [360, 660], despeje: 12,
  edificios: [
    // izquierda: chalés tras la tapia y bloques de pisos
    { en: [1305, -1102.9], muro: 'sillar', plantas: ['v.pv', 'vbbv'], tejado: 'cuatro', marco: TEJO },
    { en: [1254.5, -1039.4], muro: 'sillar', plantas: ['v.pvv', 'vvBv'], tejado: 'cuatro', buhardas: 2 },
    { en: [1230, -1008.6], color: BLANCO, bajo: 'piedra', plantas: ['v.pv', 'vbbv', 'v..v'], tejado: 'dos', marco: 0x8a5a34 },
    { en: [1230.5, -990.1], color: BLANCO, plantas: ['.G.'], altura: 3, tejado: 'dos' },
    { en: [1214.8, -950.8], color: CREMA, bajo: 'piedra', plantas: ['GpG', 'bvb', 'v.v'], tejado: 'dos', marco: 0x8a5a34 },
    { en: [1204.4, -935.2], color: BLANCO, plantas: ['v.p', 'vbv'], tejado: 'hastial', marco: 0x8a5a34 },
    { en: [1220.2, -934.9], color: BLANCO, plantas: ['v.p', 'vbv'], tejado: 'hastial', marco: 0x8a5a34 },
    // derecha: cabañas de madera entre pinos
    { en: [1293.6, -1142.4], muro: 'piedra', plantas: ['.p'], altura: 2.6, tejado: 'dos' },
    { en: [1176, -942.2], color: TABLA, plantas: ['vp.v'], altura: 3, tejado: 'dos', marco: 0x5b3b28 },
    ...[[1181.5, -968.5], [1168.6, -969.9], [1158.8, -971.4], [1163.3, -961.3], [1180.8, -958.4], [1170.5, -919.3], [1164.2, -915.5], [1182.1, -907.8], [1154.8, -913.8], [1150.2, -922.1]].map(p => cabana(...p)),
  ],
  firmes: [[362, 455, 3.4, 5.3, 'acera'], [452, 548, -5.6, -3.4, 'acera'], [558, 604, -5, -3.4, 'acera']],
  cierres: [
    [366, 440, -5.4, .8, 'seca'], [450, 477, -6.2, .8, 'sillar', 'reja'], [477.6, 483, -6.2, 1.8, 'cancela'], [483.6, 512, -6.2, .8, 'sillar', 'reja'], [512, 548, -6.2, .8, 'sillar', 'seto'],
    [562, 602, -5.4, 1, 'sillar', 'blanca'], [370, 448, 6, 1.4, 'malla'], [574, 625, 4.9, 1.5, 'seca', 'malla'], [625, 656, 4.9, 2.1, 'seca', 'malla'],
  ],
  pilares: [[477.3, -6.2, 1.9], [483.3, -6.2, 1.9], [463, -6.2, 1.6], [498, -6.2, 1.6], [512, -6.2, 1.7], [548, -6.2, 1.7]],
  arboles: [
    ['nogal', 372, -9, .9], ['nogal', 392, -9.5, .9], ['nogal', 406, -8.5, .95], ['nogal', 420, -10, .85], ['nogal', 434, -9, .9], ['nogal', 385, 9, .95], ['nogal', 403, 10, .85], ['nogal', 428, 9.5, .8],
    ['nogal', 456, -9.5, .8], ['conifera', 470, -10, .8], ['conifera', 488, -9.5, .85], ['nogal', 498, -10, .7], ['conifera', 509, -9.5, .7], ['nogal', 524, -9, .65],
    ['conifera', 573, 9, 1.05], ['conifera', 595, 7.4, 1.1], ['conifera', 603, 7, 1], ['conifera', 616, 8.4, 1.15], ['conifera', 622, 14, 1.1], ['conifera', 632, 9, 1.2], ['conifera', 634, 15.5, 1], ['conifera', 650, 8.6, 1.1], ['conifera', 652, 15, 1.05], ['conifera', 642, 17, .95], ['conifera', 590, 18, 1.1], ['conifera', 575, 17.5, 1],
  ],
  farolas: [[384, 4.8], [424, 4.8], [470, -5.2], [520, -5.2], [570, -4.6], [598, -4.6], [625, -4.8], [652, -4.8]],
  postes: [[376, 5.7, true], [418, 5.7], [452, 5.2], [500, 5.4], [545, 5.6], [580, -8.4], [606, -4.6]],
  contenedores: [[553, -5.6], [555, -5.6]],
  coches: [[572, -9.5, 90, 0x9aa1a6]],
};

export const FINCAS = {
  nombre: 'Fincas', ruta: 'lomba', tramo: [1470, 2215], despeje: 11,
  edificios: [
    { en: [440.4, -619.3], color: 0xe2d8c0, plantas: ['.G.'], altura: 4.4, tejado: 'hastial' },
    { en: [365, -579.4], muro: 'ladrillo', color: 0xc9b596, plantas: ['p'], altura: 2.6, tejado: 'dos' },
    { en: [351.2, -573], muro: 'piedra', plantas: ['v.pv'], altura: 3, tejado: 'dos' },
    { en: [370.5, -509.2], color: 0xe8c9a0, plantas: ['v.vv.pp.vv.v'], altura: 3.6, tejado: 'dos', marco: BLANCO },
    { en: [241.7, -492.2], color: CREMA, plantas: ['v.pv'], altura: 2.8, tejado: 'cuatro' },
    { en: [142.3, -542.2], muro: 'piedra', plantas: ['v.vp.v'], altura: 3.3, tejado: 'dos', marco: 0x8a4a34 },
    { en: [109.8, -530.8], color: 0xa5523a, bajo: 'piedra', plantas: ['vpv', 'v.v'], tejado: 'hastial', marco: 0xe3d3b2 },
    { en: [54.5, -449.6], color: CREMA, plantas: ['v.pv', 'v.vv'], tejado: 'cuatro' },
    { en: [74.7, -452.2], color: CREMA, plantas: ['v.v', 'vbv'], tejado: 'cuatro' },
    { en: [45, -508.5], muro: 'piedra', plantas: ['v.pv'], altura: 3.4, tejado: 'dos' },
    { en: [-46.1, -497.3], ocupa: [20, 35.6], muro: 'ladrillo', color: 0xd8c7a4, plantas: ['v.G.v.p'], altura: 3.1, tejado: 'dos' },
    { en: [-69.9, -491], muro: 'ladrillo', color: 0xd8c7a4, plantas: ['.pv'], altura: 3, tejado: 'dos' },
    { en: [-95.4, -493.7], color: CREMA, plantas: ['v.pv'], altura: 3, tejado: 'dos' },
    { en: [-167.3, -494.7], muro: 'ladrillo', color: 0xc9a27c, plantas: ['v.p'], altura: 3, tejado: 'dos' },
    { en: [-184.2, -481.1], muro: 'ladrillo', color: 0xc9a27c, plantas: ['v.p'], altura: 2.8, tejado: 'dos' },
  ],
  firmes: [[1476, 1500, 3.4, 8.5, 'cemento'], [1915, 1920.5, -8.5, -3.4, 'cemento'], [2006, 2214, 3.4, 6.2, 'cemento'], [1828, 1834, 3.4, 9, 'cemento']],
  cierres: [
    [1478, 1498, 8.8, 1.7, 'verde'], [1498, 1530, 8.8, .8, 'bloque'], [1584, 1622, -8.4, .8, 'bloque', 'malla'], [1560, 1584, -8.4, .8, 'bloque', 'malla'],
    [1796, 1827, 9.2, 0, 'nada', 'seto'], [1834.5, 1856, 9.2, 0, 'nada', 'seto'],
    [1896, 1914, -8.6, .9, 'piedra', 'reja'], [1914.6, 1920.4, -8.6, 1.5, 'cancela'], [1921, 1932, -8.6, .9, 'piedra', 'reja'],
    [2006, 2029, 6.6, 1, 'ladrillo', 'reja'], [2029.5, 2035, 6.6, 1.7, 'cancela'], [2035.5, 2088, 6.6, 1, 'ladrillo', 'reja'],
    [2108, 2140, 6.6, 1.7, 'pintada'], [2140.5, 2145, 6.6, 2, 'cancela'], [2145.5, 2182, 6.6, 1.5, 'pintada'],
  ],
  pilares: [[1914.2, -8.6, 1.6], [1920.8, -8.6, 1.6], [1932.4, -8.6, 1.5], [2029.2, 6.6, 1.6], [2035.2, 6.6, 1.6]],
  arboles: [
    ['nogal', 1566, -11.5, .95], ['nogal', 1580, -12, 1.05], ['nogal', 1596, -11.5, 1.1], ['nogal', 1611, -12, 1.1], ['nogal', 1620, -11.8, .9], ['conifera', 1604, -15, .7],
    ['conifera', 1893, -12, 1], ['nogal', 1904, -13, .7], ['nogal', 1910, -14, .65], ['nogal', 1927, -13, .7], ['conifera', 1936, -14, .6], ['nogal', 1846, 14, .7],
    ['nogal', 2030, 12, .85], ['nogal', 2041, 10.5, .8], ['nogal', 2048, 10, .8], ['nogal', 2060, 11.5, .9], ['nogal', 2076, 10.5, .8], ['ciruelo', 2084, 9.6, .9], ['nogal', 2122, 11.5, .6], ['nogal', 2131, 12, .65], ['nogal', 2168, 12.5, .7],
    ...[[1938, -7.5], [1944, -8], [1951, -7.4], [1959, -8.2], [1966, -7.6], [1974, -8.4], [1540, 8.6], [1548, 9.2], [2094, 8.6], [2190, 8.4]].map(([s, l], i) => ['zarza', s, l, .9 + (i * .37 % 1) * .5]),
  ],
  postes: [[1480, -6.5], [1530, -6.5], [1578, -6.6], [1626, -6.6], [1680, -6.6], [1740, -6.6], [1800, 7.6], [1850, 7.6], [1900, 6.6], [1950, 6.6], [2002, 6.4], [2050, 7.4, true], [2106, 5.6, true], [2160, 7.4], [2210, 7.2, true]],
  coches: [[1490, 14.5, 90, 0x2f7a33], [2032, 12.5, 90, 0x6d7478]],
};
