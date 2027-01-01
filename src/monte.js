// La carretera entre los pueblos: la subida desde El Puente, el robledal entre Barrio y Riego y el monte hasta San Miguel. Colocado sobre la ortofoto del PNOA. Mismo formato que elpuente.js.
// `campo`: fuera de poblado, con hitos y paneles de curva, y sin despejar la vegetación más allá de la cuneta.
const BLOQUE = 0xc9b9a0, bandas = (...l) => l.map(s => [s, s + 2.2, 'bloques']); // bandas de tacos blancos antes de las curvas

export const SUBIDA = {
  nombre: 'Subida', ruta: 'lomba', campo: true, tramo: [662, 1470], despeje: 5.5,
  edificios: [
    { en: [919.4, -871.1], ocupa: [23.1, 34.9], mira: [.2, 1], muro: 'ladrillo', color: BLOQUE, plantas: ['v.G.p.G.v'], altura: 4.6, tejado: 'dos' }, // la nave de la cuesta
    { en: [645.6, -815.4], mira: [0, 1], color: 0xb9b5ac, plantas: ['.p..G.'], altura: 3, tejado: 'dos' },
    { en: [628.1, -677.8], mira: [-1, 0], muro: 'piedra', plantas: ['v.p'], altura: 2.8, tejado: 'dos' }, // la caseta de la finca cercada
  ],
  // arcenes claros a los dos lados y las entradas que los cruzan
  firmes: [
    [662, 926, 3.4, 4.5, 'cemento'], [926, 946, 3.4, 9, 'cemento'], [946, 977, 3.4, 4.5, 'cemento'], [1194, 1207, 3.4, 9, 'cemento'], // a la derecha, la cuneta estrecha de hormigón y las entradas
    [662, 792, -4.8, -3.4, 'hormigon'], [1186, 1196, -8, -3.4, 'tierra'], [1344, 1354, -8, -3.4, 'tierra'], // a la izquierda, la acera acaba pasadas las bandas
  ],
  calles: [
    { ancho: 11, puntos: [[928.5, -836], [925, -844], [921.5, -851.5]] }, // el patio de la nave
    { ancho: 4, suelo: 'tierra', puntos: [[914, -845], [907, -853], [901.5, -868], [897, -884], [893, -896]] },
    { ancho: 3.6, suelo: 'tierra', puntos: [[673, -776.5], [668.5, -784], [663, -795], [656, -806]] },
    { ancho: 2.8, suelo: 'tierra', puntos: [[684, -768], [686.6, -756], [688.6, -738], [686.6, -724], [682, -706], [679, -688], [677, -664]] }, // el camino de los prados
  ],
  cierres: [
    [1336, 1343, -9.4, .8, 'bloque', 'malla'], [1343.5, 1349, -9.4, 1.6, 'cancela'], [860, 905, 7.4, 1.1, 'alambre'], [672, 742, 7.4, 1.1, 'alambre'], [788, 826, 7.4, 1.1, 'alambre'], [985, 1120, 8, 1.1, 'alambre'], [1225, 1330, 8.2, 1.1, 'alambre'], [929, 936, 9.6, .85, 'jersey'], [941, 945.5, 9.6, .85, 'jersey'], [830, 852, -6.8, .7, 'seca'], [1448, 1468, 8.8, 1.1, 'alambre'],
  ],
  pilares: [[1343.2, -9.4, 1.6], [1349.4, -9.4, 1.6]],
  arboles: [
    // el patio de la nave
    ['nogal', 922, 10.6, .85], ['nogal', 921, 18, 1.1], ['nogal', 918.5, 23.5, 1], ['nogal', 950, 9.4, 1], ['nogal', 950, 14.6, .85],
    // la hilera junto al prado y los robles del camino
    ...[0, 1, 2, 3, 4].map(i => ['nogal', 808 + (i % 2) * 2, -8.5 - i * 5.6, .85 + (i * .37 % 1) * .3]), ['nogal', 836, -14, .8], ['nogal', 844, -11.5, .65],
    ['nogal', 1202, -9.5, 1.15], ['nogal', 1208, -11, 1.2], ['nogal', 1204, -16, 1.25], ['nogal', 1203, -23, 1.2], ['nogal', 1204, -31, 1.1], ['nogal', 1258, 21, 1.1], ['nogal', 1263, 24, 1],
    ['nogal', 1006, -13, 1.1], ['nogal', 1009, -20, 1.2], ['nogal', 1002, -21, 1.1], ['nogal', 1430, -34, 1.3], ['nogal', 1438, -30, 1.1], ['nogal', 1374, 24, .8], ['conifera', 1353, -10.6, .62], ['ciruelo', 1347, -17, 1.1],
  ],
  coches: [[934, 19, 70, 0xe4e4e0]],
  postes: [962, 1014, 1066, 1118, 1170, 1222, 1274, 1326, 1378, 1430].map(s => [s, -9.8]),
  farolas: [[692, 5.4], [712, -5.2], [744, -5.2], [776, -5.2]],
  senales: [[1016, 5.4, 'peligro'], [1010, -5.4, 'peligro'], [762, 5.4, 'adelantar'], [762, -5.4, 'adelantar'], [983, 5.5, '70'], [1068, 5.5, 'peligro'], [1445, -5.5, 'peligro'],
    ...[[681, -5.6], [706, -5.6], [1135, -6.4], [1370, -6], [1388, -6]].map(p => [...p, 'flechas']), ...[[814, 5.8], [831, 5.8], [862, 5.8], [1192, 6.6], [1317, 5.8]].map(p => [...p, 'curva'])],
  marcas: bandas(742.4, 755.8, 771.7, 791.2),
};

export const ROBLEDAL = {
  nombre: 'Robledal', ruta: 'lomba', campo: true, tramo: [3032, 3184], despeje: 5.2,
  edificios: [
    { huella: [-978, 20.1, 10, 10.2, .02], muro: 'sillar', plantas: ['G.p', 'v.vv'], tejado: 'cuatro', marco: 0x7a5236 },
  ],
  firmes: [[3103, 3111, 3.4, 12, 'cemento']],
  calles: [{ ancho: 2.6, suelo: 'tierra', puntos: [[-963, 32], [-962.6, 42], [-961.8, 56], [-962.4, 72], [-964, 90]] }],
  cierres: [[3032, 3052, -5.6, .8, 'seca'], [3066, 3096, 5.4, .7, 'seca'], [3140, 3182, 5.6, .8, 'seca'], [3138, 3178, -5.6, .7, 'seca']],
  arboles: [
    ['nogal', 3034, 8, 1.15], ['nogal', 3046, 9.4, 1.2], ['nogal', 3040, -7.6, 1.1], ['nogal', 3054, -8, 1.15], ['nogal', 3072, -7.6, 1.2], ['nogal', 3084, -8.4, 1.1], ['nogal', 3090, 8.2, 1.15], ['nogal', 3096, -7.8, 1.15],
    ['nogal', 3132, -8, 1.05], ['nogal', 3146, -8.6, 1.15], ['nogal', 3158, -8, 1.1], ['nogal', 3172, -8.6, 1.1], ['nogal', 3141, 9.4, 1.1], ['nogal', 3155, 8.4, 1.2], ['nogal', 3169, 9, 1.05], ['nogal', 3181, 8, 1.1],
  ],
  postes: [[3052, 6.6], [3100, 5.8], [3150, 6.8]],
  senales: [[3158, 5.2, 'peligro']],
};

export const MONTE = {
  nombre: 'Monte', ruta: 'lomba', campo: true, tramo: [3736, 4229], despeje: 5.2,
  edificios: [],
  firmes: [
    [3808, 3822, 3.4, 7, 'tierra'], [3808, 3820, -6.4, -3.4, 'tierra'], // apartaderos y bocas de los caminos
    [3844, 3852, 3.4, 8, 'tierra'], [3844, 3852, -8, -3.4, 'tierra'], [4042, 4054, 3.4, 10, 'tierra'], [4062, 4076, -8.6, -3.4, 'tierra'], [4110, 4122, -6.4, -3.4, 'tierra'],
  ],
  calles: [
    { ancho: 2.8, suelo: 'tierra', por: [[3848, 7], [3847, 14], [3843, 22], [3838, 32]] }, { ancho: 2.8, suelo: 'tierra', por: [[3848, -7], [3849, -14], [3853, -23], [3858, -34]] },
    { ancho: 3, suelo: 'tierra', por: [[4048, 9], [4046, 15], [4042, 23], [4038, 32]] }, { ancho: 3, suelo: 'tierra', por: [[4069, -7.6], [4066, -13], [4058, -20], [4048, -28]] },
  ],
  cierres: [
    [3738, 3762, 5.6, .7, 'seca'], [3764, 3806, 6, .6, 'seca'], [3858, 3892, -5.2, 1, 'seca'], [3856, 3904, 5.6, .8, 'seca'], [3920, 3966, -5.6, .7, 'seca'], [3984, 4030, 5.6, .8, 'seca'],
    [4082, 4106, 5.6, .7, 'seca'], [4114, 4144, -5.4, .9, 'seca'], [4118, 4182, 5.6, .7, 'seca'], [4146, 4206, -6, .8, 'seca'], [4206.5, 4211, -6, 1.5, 'cancela'], [4196, 4226, 5.8, .8, 'seca'],
  ],
  pilares: [[4206.2, -6, 1.5], [4211.3, -6, 1.5]],
  arboles: [
    ['nogal', 3742, -8.6, 1.1], ['nogal', 3752, -8, 1.2], ['nogal', 3747, 17, 1.1], ['nogal', 3788, -13, 1], ...Array.from({ length: 12 }, (_, i) => ['chopo', 3768 + i * 3.6, 9.6 + (i % 3) * 2.3, .95 + (i * .37 % 1) * .3]), // la chopera del prado
    ['nogal', 3826, -7.8, 1.1], ['nogal', 3831, 8.4, 1.15], ['nogal', 3838, -8.4, 1.05], ['nogal', 3860, -8, 1.1], ['nogal', 3864, 8.6, 1.2],
    ...Array.from({ length: 11 }, (_, i) => ['nogal', 3880 + i * 15.4, (i % 2 ? 1 : -1) * (7.8 + (i * .61 % 1) * 1.6), 1 + (i * .37 % 1) * .25]),
    ['nogal', 4086, 8, 1.1], ['nogal', 4096, -8, 1.1], ['nogal', 4102, 8.8, 1.15], ['nogal', 4126, -8.6, 1.1], ['nogal', 4124, 8, .9], ['nogal', 4180, 9, .9], ['nogal', 4192, 10.4, 1],
    ...[[3796, 7.4], [3772, -7.6], [3796, -7.2], [3870, -7], [4140, 7], [4152, 7.8], [4166, 7.2], [4158, -7.6], [4176, -7.4], [4198, -7.8], [4216, 7.6]].map(([s, l], i) => ['zarza', s, l, .7 + (i * .37 % 1) * .5]),
  ],
  senales: [[4224, 5.2, 'curva']],
  postes: [[3750, 7.8], [3799, 7.6], [3857, 8.6], [3900, 7.4], [3950, 7.4], [4000, 7.4], [4058, 7.6], [4108, 7.4], [4156, 7.8], [4204, 7.6]],
};
