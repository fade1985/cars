// El Puente de Sanabria, de la plaza a la salida hacia Barrio. Anotado recorriendo la calle: qué hay y dónde.
// `s` = metros de la vía ZA-P-2667 y `lat` = metros a la derecha del eje (negativo, a la izquierda). Sin dependencia de Three.js.

const CREMA = 0xe3d3b2, BLANCO = 0xe9e5da, HUESO = 0xd8cdb8, GRIS = 0xa9a59d, OCRE = 0xcdb98c, ROSADO = 0xc9b3a0;
export const EL_PUENTE = {
  nombre: 'El Puente', ruta: 'lomba', tramo: [0, 360], despeje: 17, camaraIzquierda: [0, 98], barandilla: 0x3d6b4c, // hasta el puente, la fila de casas taparía la calle desde la derecha
  // Con `en` se viste un edificio que ya está en los datos (el más cercano a ese punto); con `s` y `lat` (fachada) se añade uno que falta. `ocupa` recorta la huella (ancho, fondo) sin mover la fachada, donde los datos se pisan.
  // plantas: qué hay en cada una, de abajo arriba. v ventana, b balcón, B balconada corrida, g galería acristalada, p puerta, G garaje, e escaparate, C corredor de madera, a balcón cerrado de tablas, h hueco de obra sin cerrar, . pared. `bloque`: piezas de un mismo edificio, que sí se solapan
  edificios: [
    { s: 12, lat: 7.2, ancho: 9, fondo: 11, muro: 'piedra', plantas: ['G', 'v'], tejado: 'dos' },
    { en: [1524.5, -1234.5], muro: 'enlucido', color: CREMA, bajo: 'piedra', plantas: ['epe', 'vvv'], marco: 0x7a4a26, grande: true, tejado: 'dos', toldo: 0xe8dfc8, medianera: true },
    { en: [1517, -1226.5], color: CREMA, plantas: ['Gp', 'B', 'B'], tejado: 'dos', medianera: true },
    { en: [1510.8, -1219.4], color: HUESO, plantas: ['Gp', 'bb', 'bv'], tejado: 'dos', medianera: true },
    { en: [1505.2, -1214], color: CREMA, plantas: ['ee', 'B', 'B'], flores: true, tejado: 'dos', toldo: 0x17181a, rotulo: 'RESTAURANTE', medianera: true },
    { en: [1501, -1209], color: BLANCO, plantas: ['pe', 'bv', 'bv'], tejado: 'dos', medianera: true },
    { en: [1496.2, -1204.5], color: OCRE, bajo: 'piedra', plantas: ['Gp', 'vv'], tejado: 'dos', medianera: true },
    { en: [1494.1, -1197.7], color: BLANCO, plantas: ['pG', 'vv'], tejado: 'dos', escalera: true },
    { en: [1475.5, -1207.6], color: HUESO, plantas: ['vvv', 'vvv'], tejado: 'dos' },
    { en: [1473.3, -1194.7], muro: 'piedra', plantas: ['pv', 'vv'], tejado: 'dos' },
    { en: [1565.8, -1216.5], ocupa: [12.4, 12.4], color: CREMA, plantas: ['eee', 'bvb', 'vvv'], tejado: 'cuatro', toldo: 0x7c2430 },
    { en: [1555.5, -1207], muro: 'ladrillo', color: 0xb5694c, plantas: ['GG', 'BB', 'BB'], tejado: 'dos' },
    { en: [1546.2, -1190.3], color: HUESO, plantas: ['vv', 'vvv'], tejado: 'dos' },
    { en: [1534.2, -1198.1], ocupa: [6, 2.1], color: BLANCO, plantas: ['G'], tejado: 'dos' },
    { en: [1523.5, -1186], muro: 'piedra', plantas: ['pvpv'], tejado: 'cuatro', marco: 0x24382c },
    // al otro lado del río
    { huella: [1461.7, -1133.1, 21.4, 16, -1.41], color: CREMA, bajo: 'gris', plantas: ['..G..', 'gvvg', 'gvvg'], tejado: 'mansarda' },
    { huella: [1444.6, -1135.6, 20, 17.6, 1.74], color: CREMA, plantas: ['.v.v.', 'vvvv', 'vvvv', 'v..v'], tejado: 'dos' }, { huella: [1443.4, -1119.9, 9.8, 9.2, 1.75], color: HUESO, plantas: ['v.p', 'v.v'], tejado: 'dos' },
    { en: [1488, -1121.9], muro: 'piedra', plantas: ['G', 'v.v'], tejado: 'dos' },
    { huella: [1458.4, -1102.2, 20, 10.8, 1.73], color: HUESO, plantas: ['Gp.v', 'vBv'], tejado: 'dos' }, { huella: [1446.4, -1109, 9.8, 9.6, .17], color: GRIS, plantas: ['v.p'], altura: 3, tejado: 'dos' },
    { en: [1487.1, -1083.6], muro: 'piedra', plantas: ['vpv'], tejado: 'cuatro', buhardas: 3 },
    { en: [1479, -1067.7], color: ROSADO, plantas: ['GpG', 'BvB', 'BvB', 'vvv'], tejado: 'dos' },
    { en: [1473.7, -1053.4], muro: 'ladrillo', color: 0xb4583a, plantas: ['hh.h', 'hhhh', 'hhhh', '.hh.'], forjados: true, tejado: 'dos' }, // en obras, parada: ladrillo visto y huecos sin cerrar
    { en: [1446.7, -1058.1], muro: 'ladrillo', color: 0xd2b684, plantas: ['vpv', 'v.v'], tejado: 'cuatro' },
    { en: [1427.1, -1099.2], muro: 'piedra', plantas: ['vpv', 'vBv', 'v.v'], tejado: 'cuatro', buhardas: 3, hierro: 0xe9e5da },
    { huella: [1411.8, -1068.2, 9.4, 5.4, 1.8], color: BLANCO, plantas: ['v.p', 'v.v'], tejado: 'dos' },
    { en: [1395.4, -1078.4], muro: 'ladrillo', color: 0xd2b684, plantas: ['vpv', 'gvv'], tejado: 'dos' },
    // el bloque que sigue la curva: tres piezas, con el bajo de ladrillo metido tras los pilares
    ...[[268, 12.4, ['oov', 'bvb', 'bvb', 'v.v']], [280, 13, ['oov', 'bvb', 'bvb', 'v.v']], [295, 18.6, ['oovv', 'bvvb', 'bvvb', 'v..v']]].map(([s, ancho, plantas]) => ({ s, lat: -5.7, ancho, fondo: 10, color: CREMA, bajo: 'ladrillo', plantas, tejado: 'dos', medianera: true, hierro: 0x26324a, bloque: 'curva' })),
    { en: [1405.3, -1117.7], color: CREMA, plantas: ['vpv', 'v.v'], tejado: 'cuatro', marco: 0x5b3b28 },
    { en: [1391.5, -1128.9], color: BLANCO, plantas: ['Gv', 'C'], tejado: 'hastial', marco: 0x5b3b28 },
    { en: [1341.2, -1150.4], color: BLANCO, plantas: ['vpv', 'vBv'], tejado: 'mansarda' },
    { en: [1305, -1102.9], color: BLANCO, plantas: ['G.G'], altura: 5.15, tejado: 'dos' },
  ],
  // solados: s0, s1, lat0, lat1, material
  firmes: [
    [13, 95, -14, -3.38, 'asfalto'], [13, 60, 3.38, 5.7, 'asfalto'], [13, 60, 5.7, 8.6, 'acera'], [60, 97, 3.5, 8.6, 'acera'], [97, 139, 3.4, 4.5, 'cemento'], [95, 138, -4.5, -3.4, 'cemento'], // las del puente, de hormigón
    [1, 7, 3.4, [7.5, 3.6], 'cruce'], [1, 6, [-9, -6], -3.4, 'cruce'], [7, 13, 3.4, 8.6, 'acera'], [6, 13, -10, -3.4, 'acera'], // la salida de la ZA-104
    [139, 164, 3.4, 11.6, 'acera'], [138, 190, -5.7, -3.5, 'acera'],
    [164, 296, 3.5, 5.3, 'acera'], [296, 306, 3.4, 9, 'acera'], [306, 356, 3.5, 5.3, 'acera'], [203, 262, -5.4, -3.5, 'acera'], [262, 305, -8.8, -3.4, 'acera'],
  ],
  calles: [{ ancho: 5, puntos: [[1461.3, -1077.8], [1460, -1068], [1456.5, -1050], [1451, -1030]] }],
  // cierres: s0, s1, lat, alto, tipo, remate
  cierres: [
    [84, 91, 7.2, 1.9, 'bloque'], [91, 96, 7.2, 1.5, 'madera'], [86, 95, -13.6, 1, 'blanca'],
    [156, 163, -5.9, .9, 'seca', 'malla'], [167, 172, -5.9, .9, 'seca', 'malla'], [163.2, 166.8, -5.9, 1.7, 'cancela'],
    [161.5, 167.5, 6.3, 1.2, 'seca', 'seto'], [174, 181, -6, .5, 'seca', 'reja'], [184.5, 189, -6, .5, 'seca', 'seto'],
    [180, 194, 6.1, .8, 'seca', 'blanca'], [194, 213, 6.1, 1.1, 'seca'], [213, 229, 6.1, 1.7, 'malla'], [229, 247, 5.9, 1.9, 'piedra'],
    [214, 233, -6.4, 0, 'nada', 'seto'], [244, 259, -6.2, .5, 'ladrillo', 'reja'], [259, 282, 6, .7, 'piedra', 'laminas'],
    [306, 330, 6, .9, 'piedra', 'reja'], [330, 358, 6, 0, 'nada', 'seto'], [307, 323, -5.9, .9, 'seca'], [328, 356, -5.9, .9, 'seca'],
  ],
  pilares: [[180.9, -6, 2.1], [184.6, -6, 2.1], [257.6, 6.6, 2.7, 'tejadillo'], [296, 7.4, 2.1], [306, 6.2, 2.1], [323.4, -5.9, 1.4], [327.6, -5.9, 1.4]],
  arboles: [
    ...[18, 27, 40, 49, 58, 67, 76, 85, 93].map((s, i) => ['platano', s, -8.6, .92 + (i * .37 % 1) * .2]), ...[71, 79, 88, 96].map((s) => ['platano', s, 5.5, .74]),
    ['nogal', 159, -9, 1], ['nogal', 169, -9.6, .95], ['nogal', 187, 8.6, 1], ['nogal', 196, 9, .9], ['nogal', 205, 9.5, 1.05], ['nogal', 219, 8.8, .8], ['nogal', 225, 9.2, .85],
    ['nogal', 219, -9.5, .8], ['ciruelo', 263, 8.6, 1], ['ciruelo', 269, 9, .85], ['conifera', 310, 9.5, 1.05], ['conifera', 317, 10.5, .9], ['conifera', 304.5, 12.5, .95],
    ['nogal', 323, 9, .95], ['nogal', 333, 9.6, 1], ['nogal', 345, 9.2, 1.05], ['nogal', 354, 10, .9], ...[312, 322, 332, 342, 352].map(s => ['nogal', s, -8.4, .62]),
  ],
  ribera: { s: [92, 143], lat: [8.5, 24], cuantos: 46 }, // chopos y alisos junto al puente
  // coches aparcados: s, lat, giro respecto a la calle (0 = en línea, 90 = en batería), color
  coches: [
    [23, -11.4, 90, 0x1b1d20], [31.5, -11.4, 90, 0xe6e6e2], [36, -11.2, 90, 0x9a9da0], [44, -7.9, 90, 0x8f1d22], [53, -7.9, 90, 0x20262e], [62.2, -7.9, 90, 0xb4b8bb], [71.4, -7.9, 90, 0xdcdedd], [80.4, -7.9, 90, 0x1f2f4d], [88.6, -7.9, 90, 0x6f7479],
    [44.5, 5.55, 0, 0xd9dad8], [50, 5.55, 0, 0x5b6770], [132.5, 6.2, 90, 0xe9e9e5], [138.4, 6.2, 90, 0x3c4146], [144.2, 6.2, 90, 0xb9bcbe], [150, 6.2, 90, 0xe4e4e0], [187.5, -8.6, 20, 0x31443c], [334, -10.4, 15, 0x8a2436],
  ],
  farolas: [[35, -6.2], [65.4, -6.2], [88, 6.4], [143.4, -5.5], [191, -5.4], [226.4, -5.6], [261, -5], [303.5, -4.8], [338, 5.1]],
  postes: [[90, 7.9], [140.5, -6.8], [188, 6.9], [212, 7], [248, 7.2], [286, 7.4], [324, 7.2], [357, 7.4]],
  contenedores: [[30.2, -6.2], [32.2, -6.2], [99, 6.4], [101, 6.4]],
  sombrillas: [[25.5, 6.2], [34.6, 6.2], [38.6, 6.1], [60.4, 6]], macetas: [[56, 5.5], [58.2, 5.5], [62.6, 5.5], [64.6, 5.5]], bancos: [[75, 5.4], [83.5, 5.4], [92, 5.4]],
  senales: [[20.4, -5.4, 'paso'], [15.4, 5.4, 'paso'], [78, 4.9, '20'], [96, 5, 'rumbos'], [138.4, -4.9, '30']],
  marcas: [[17.3, 21.6, 'cebra'], [58.2, 61.3, 'medios'], [62.5, 71, 'ovalo'], [72.3, 75.3, 'medios'], [79.4, 80.4, 'banda'], [80.5, 83.3, 'medios-'], [84.8, 93.2, 'ovalo-'], [95, 98, 'medios-'],
    [163.5, 166.5, 'medios'], [168, 176, 'ovalo'], [178, 180.8, 'medios'], [233.5, 236.5, 'medios-'], [237.3, 245, 'ovalo-'], [246.3, 249.3, 'medios-']],
};
