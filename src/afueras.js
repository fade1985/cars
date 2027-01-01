// Entre pueblos: la salida de El Puente (chalés, pisos y las cabañas del pinar) y las naves y fincas de antes de Barrio de Lomba. Mismo formato que elpuente.js y sanmiguel.js.
const CREMA = 0xe6dcc6, BLANCO = 0xebe8df, TABLA = 0xa87a4c, TEJO = 0x7a3a2a;
const cabana = (x, z) => ({ en: [x, z], color: TABLA, plantas: ['vp'], altura: 2.4, tejado: 'dos', marco: 0x5b3b28 });
export const AFUERAS = {
  nombre: 'Afueras', ruta: 'lomba', tramo: [360, 660], despeje: 12,
  edificios: [
    // izquierda: chalés tras la tapia y bloques de pisos
    { en: [1292.2, -1082.7], color: BLANCO, plantas: ['v.p.v', 'vv.vv', 'v...v'], tejado: 'dos' }, { huella: [1243.4, -1040.6, 6, 5, -2.62], muro: 'sillar', plantas: ['G'], altura: 2.8, tejado: 'dos' },
    { en: [1254.5, -1039.4], muro: 'sillar', plantas: ['v.pvv', 'vvBv'], tejado: 'cuatro', buhardas: 2 },
    { en: [1230, -1008.6], color: BLANCO, plantas: ['....', '.v..', '.v..'], tejado: 'mansarda' },
    { en: [1230.5, -990.1], muro: 'piedra', plantas: ['.G.', '.v.'], tejado: 'hastial' },
    { en: [1214.8, -950.8], muro: 'sillar', plantas: ['GpG', 'bvb'], tejado: 'dos', marco: 0x8a5a34 },
    ...[[1204.4, -935.2], [1220.2, -934.9], [1235.9, -933.8], [1253.8, -931.9]].map(en => ({ en, mira: [0, 1], color: CREMA, plantas: ['v.v', 'vbbv', 'v.v'], tejado: 'hastial', marco: 0x8a5a34 })), // cuatro casas pareadas
    // derecha: la nave amarilla en su explanada, una casa y las cabañas de madera entre pinos
    { huella: [1185.6, -1030.8, 17.8, 10, -2.87], color: 0xe6cf8f, plantas: ['v.vp.v.v'], altura: 3.1, tejado: 'dos', marco: 0x2f3b4a }, { en: [1151.6, -992.4], color: CREMA, bajo: 'piedra', plantas: ['v.pv', 'vb.v'], tejado: 'cuatro' },
    { en: [1293.6, -1142.4], muro: 'piedra', plantas: ['.p'], altura: 2.6, tejado: 'dos' },
    { en: [1176, -942.2], color: TABLA, plantas: ['vp.v'], altura: 3, tejado: 'dos', marco: 0x5b3b28 },
    ...[[1181.5, -968.5], [1168.6, -969.9], [1158.8, -971.4], [1163.3, -961.3], [1180.8, -958.4], [1170.5, -919.3], [1164.2, -915.5], [1182.1, -907.8], [1154.8, -913.8], [1150.2, -922.1]].map(p => cabana(...p)),
  ],
  firmes: [[362, 455, 3.4, 5.3, 'acera'], [452, 548, -5.6, -3.4, 'hormigon'], [558, 604, -5, -3.4, 'hormigon'], [514, 521, 3.4, 7, 'cemento'], [455, 514, 3.4, 4.9, 'cemento'], [521, 662, 3.4, 4.9, 'cemento'], [604, 662, -4.7, -3.4, 'cemento']],
  calles: [{ ancho: 23, suelo: 'cemento', puntos: [[1205.5, -1027], [1190, -1031], [1163, -1038]] }, { ancho: 4.4, puntos: [[1193.5, -986.5], [1181, -983], [1168, -981.4], [1150, -979]] }],
  cierres: [
    [366, 440, -5.4, .8, 'seca'], [441, 446, -5.6, 1.5, 'gris'], [450, 473, -6.2, .8, 'sillar', 'granate'], [473.6, 479, -6.2, 1.8, 'granate'], [479.6, 498, -6.2, .8, 'sillar', 'granate'], [498, 511, -6.2, .6, 'sillar', 'seto'], [544, 560, -5.9, .5, 'seca'],
    [568, 580, -5.5, .5, 'ocre', 'reja'], [580.6, 587, -5.5, 1.6, 'cancela'], [587.6, 597, -5.5, .8, 'ocre', 'reja'], [597.6, 601, -5.5, 2, 'madera'], [602, 608, -5.3, 1.8, 'ocre'], [608.6, 612, -5.3, 1.7, 'porton'],
    [366, 396, 6.2, 0, 'nada', 'seto'], [400, 426, 6, .6, 'bloque', 'oxido'], [426, 446, 6, .9, 'seca'], [450, 504, 6.2, 1.1, 'oxido'], [505, 511, 6.4, .6, 'bloque', 'malla'], [511.6, 517.5, 6.5, 1.7, 'porton'], [518.4, 523.3, 6.5, 1.8, 'ocre'], [524.2, 527.2, 6.5, 1.7, 'porton'], [528.2, 533.4, 6.3, 1, 'seca'], [534, 546, 5.7, 1.5, 'ocre'], [546.6, 555, 5.7, .9, 'seca', 'brezo'], [574, 600, 4.9, 1.3, 'seca', 'malla'], [600, 625, 4.9, 1.3, 'seca'], [625, 656, 5.4, 1.2, 'seca'],
  ],
  pilares: [[518, 6.5, 2], [523.7, 6.5, 2], [527.7, 6.5, 2], [533.7, 5.8, 1.8], [540, 5.7, 1.8], [546.3, 5.7, 1.8], [473.3, -6.2, 1.9, null, 'sillar'], [479.3, -6.2, 1.9, null, 'sillar'], [462, -6.2, 1.6, null, 'sillar'], [489, -6.2, 1.6, null, 'sillar'], [498, -6.2, 1.6, null, 'sillar'], [511.4, -6.2, 1.7, null, 'sillar'], [580.3, -5.5, 1.9], [587.3, -5.5, 1.9], [612.6, -5.3, 1.9, null, 'revoco']],
  arboles: [
    ['nogal', 372, -9, .9], ['nogal', 392, -9.5, .9], ['nogal', 406, -8.5, .95], ['nogal', 420, -10, .85], ['nogal', 434, -9, .9], ['nogal', 385, 9, .95], ['nogal', 403, 10, .85], ['nogal', 428, 9.5, .8], ...[[404, 7.4], [415, 7.6], [430, 7.4], [438, 7.8], [444, 7.2], [607, 6.4], [613, 6.6], [627, 7], [631, 6.8], [636, 7.2], [641, 6.8], [647, 7], [619, -7.6]].map(([s, l], i) => ['zarza', s, l, .9 + i % 3 * .2]),
    ['nogal', 456, -9.5, .8], ['conifera', 470, -10, .8], ['conifera', 488, -9.5, .85], ['nogal', 498, -10, .7], ['conifera', 509, -9.5, .7], ['nogal', 524, -9, .65],
    ['conifera', 573, 9, 1.05], ['conifera', 595, 7.4, 1.1], ['conifera', 603, 7, 1], ['conifera', 616, 8.4, 1.15], ['conifera', 622, 14, 1.1], ['conifera', 632, 9, 1.2], ['conifera', 634, 15.5, 1], ['conifera', 650, 8.6, 1.1], ['conifera', 652, 15, 1.05], ['conifera', 642, 17, .95], ['conifera', 590, 18, 1.1], ['conifera', 575, 17.5, 1],
  ],
  farolas: [[384, 4.8], [424, 4.8], [470, -5.2], [520, -5.2], [570, -4.6], [592, -4.6], [622, 4.4], [652, -4.8]],
  postes: [[376, 5.7, true], [418, 5.7], [452, 5.2], [500, 5.4], [550, 5], [580, -8.4], [606, -4.6]],
  contenedores: [[563, -5.8], [565, -5.8]],
  coches: [[572, -9.5, 90, 0x9aa1a6]],
};

export const FINCAS = {
  nombre: 'Fincas', ruta: 'lomba', tramo: [1470, 2215], despeje: 11,
  edificios: [
    { en: [440.4, -619.3], color: 0xe2d8c0, plantas: ['.G.'], altura: 4.4, tejado: 'hastial' },
    { en: [365, -579.4], muro: 'ladrillo', color: 0xc9b596, plantas: ['p'], altura: 2.6, tejado: 'dos' },
    { en: [351.2, -573], muro: 'piedra', plantas: ['v.pv', 'v.v'], tejado: 'cuatro' },
    { en: [370.5, -509.2], color: 0xe8c9a0, plantas: ['v.vv.pp.vv.v'], altura: 3.6, tejado: 'dos', marco: BLANCO },
    { en: [241.7, -492.2], color: CREMA, plantas: ['v.pv'], altura: 2.8, tejado: 'cuatro' },
    { en: [142.3, -542.2], muro: 'piedra', plantas: ['v.vp.v'], altura: 3.3, tejado: 'dos', marco: 0x8a4a34 },
    { en: [109.8, -530.8], color: 0xa5523a, bajo: 'piedra', plantas: ['vpv', 'v.v'], tejado: 'hastial', marco: 0xe3d3b2 },
    { en: [54.5, -449.6], color: CREMA, plantas: ['G.p'], altura: 3, tejado: 'dos' },
    { en: [74.7, -452.2], color: CREMA, plantas: ['v.v'], altura: 3, tejado: 'dos' },
    { en: [45, -508.5], color: BLANCO, plantas: ['..p.', 'vvvv'], tejado: 'dos' },
    { en: [-46.1, -497.3], ocupa: [17, 35.6], color: CREMA, plantas: ['....'], altura: 4, tejado: 'hastial', medianera: true, bloque: 'nave' }, { huella: [-42.4, -482.6, 27.8, 7.2, -.01], muro: 'ladrillo', color: 0xd8c7a4, plantas: ['v.G.v.p'], altura: 3.1, tejado: 'dos', bloque: 'nave' }, // nave en L: cuerpo largo hacia el fondo y otro bajo junto a la carretera
    { en: [-69.9, -491], muro: 'ladrillo', color: 0xd8c7a4, plantas: ['.pv'], altura: 3, tejado: 'dos' },
    { en: [-95.4, -493.7], color: CREMA, plantas: ['v.pv', 'v..v'], tejado: 'dos' },
    { en: [-167.3, -494.7], color: 0xb23a30, plantas: ['v.p', 'v.v'], tejado: 'dos', marco: 0x2c2a2a },
    { en: [-184.2, -481.1], muro: 'ladrillo', color: 0xc9a27c, plantas: ['v.p'], altura: 2.8, tejado: 'dos' },
  ],
  firmes: [[1476, 1500, 3.4, 8.5, 'cemento'], [1915, 1920.5, -8.5, -3.4, 'cemento'], [2006, 2214, 3.4, 6.2, 'cemento'], [1828, 1834, 3.4, 9, 'cemento'],
    [1586, 1614, 3.4, 7.8, 'cemento'], [1697, 1710, -6.6, -3.4, 'cemento'], [1975, 2006, 3.4, 6, 'cemento']], // entradas a las fincas y, desde 1975, la acera ancha
  cierres: [
    [1478, 1492, 8.8, .85, 'jersey', 'malla'], [1492.5, 1498, 8.8, 1.7, 'verde'], [1498.5, 1512, 8.8, .85, 'jersey'], [1512, 1530, 8.8, 1.2, 'bloque'], [1558, 1566.5, -8.4, 1.9, 'granate'], [1567, 1622, -8.4, .7, 'bloque', 'malla'], [1574, 1598, 8.4, 1.3, 'piedra'],
    [1697.5, 1702.5, -7, 1.8, 'cancela'], [1703, 1738, -7, 0, 'nada', 'seto'], [1796, 1827, 9.2, 0, 'nada', 'seto'], [1828, 1833.8, 9.2, 1.7, 'cancela'], [1834.5, 1856, 9.2, 1.3, 'bloque'], [1880, 1914, 7.6, 1.1, 'alambre'], [1932, 1984, 6.8, 1.4, 'malla'],
    [1896, 1914, -8.6, .9, 'piedra', 'reja'], [1914.6, 1920.4, -8.6, 1.5, 'cancela'], [1921, 1932, -8.6, .9, 'piedra', 'reja'],
    [2006, 2029, 6.6, 1, 'ladrillo', 'reja'], [2029.5, 2035, 6.6, 1.7, 'cancela'], [2035.5, 2059, 6.6, 1, 'ladrillo', 'reja'], [2059.5, 2065, 6.6, 1.7, 'cancela'], [2066, 2086, 6.6, .9, 'piedra', 'reja'], [2086.5, 2091, 6.6, 1.7, 'cancela'],
    [2107, 2111, 6.6, 1.8, 'celosia'], [2111.6, 2121, 6.6, .9, 'piedra', 'celosia'], [2121.5, 2127, 6.6, 1.6, 'cesped'], [2144, 2155, 6.6, 1.6, 'pintada'], [2155.5, 2161, 6.6, 2, 'cancela'], [2161.5, 2182, 6.6, 1.5, 'pintada'],
  ],
  pilares: [[1557.6, -8.4, 1.9], [1566.8, -8.4, 1.9], [2065.5, 6.6, 1.7], [2111.3, 6.6, 1.9], [1914.2, -8.6, 1.6], [1920.8, -8.6, 1.6], [1932.4, -8.6, 1.5], [2029.2, 6.6, 1.6], [2035.2, 6.6, 1.6]],
  arboles: [
    ['nogal', 1566, -11.5, .95], ['nogal', 1580, -12, 1.05], ['nogal', 1596, -11.5, 1.1], ['nogal', 1611, -12, 1.1], ['nogal', 1620, -11.8, .9], ['conifera', 1604, -15, .7],
    ['conifera', 1893, -12, 1], ['nogal', 1904, -13, .7], ['nogal', 1910, -14, .65], ['nogal', 1927, -13, .7], ['conifera', 1936, -14, .6], ['nogal', 1846, 14, .7],
    ['nogal', 2030, 12, .85], ['nogal', 2041, 10.5, .8], ['nogal', 2048, 10, .8], ['nogal', 2060, 11.5, .9], ['nogal', 2076, 10.5, .8], ['ciruelo', 2084, 9.6, .9], ['nogal', 2122, 11.5, .6], ['nogal', 2131, 12, .65], ['nogal', 2168, 12.5, .7],
    ...[[1938, -7.5], [1944, -8], [1951, -7.4], [1959, -8.2], [1966, -7.6], [1974, -8.4], [1540, 8.6], [1548, 9.2], [2094, 8.6], [2190, 8.4]].map(([s, l], i) => ['zarza', s, l, .9 + (i * .37 % 1) * .5]),
  ],
  postes: [[1480, -6.5], [1530, -6.5], [1578, -6.6], [1626, -6.6], [1680, -6.6], [1740, -6.6], [1800, 7.6], [1850, 7.6], [1902, -6.6], [1950, -6.6, true], [2002, -6.6], [2054, -6.6, true], [2108, -6.6], [2160, -6.6], [2208, -6.4, true]],
  senales: [[1605, -7.4, 'anuncio'], [1505, -5.8, 'flechas'], [1800, -5.5, 'peligro'], [1660, 5, '30'], [1664, 5, 'peligro'], [2188, 6.7, '40']],
  marcas: [...[1521.3, 1540.9, 1557.8, 1571.5].map(s => [s, s + 3, 'bloques']), [1722.8, 1723.8, 'linea'], [1724.2, 1725.4, 'linea-']],
  coches: [[1603, 6.4, 0, 0xe2e2de], [1609, 6.4, 0, 0x5d666e], [1490, 14.5, 90, 0x2f7a33], [2032, 12.5, 90, 0x6d7478]],
};
