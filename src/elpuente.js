// El Puente de Sanabria, de la plaza a la salida hacia Barrio. Anotado recorriendo la calle: qué hay y dónde.
// `s` = metros de la vía ZA-P-2667 y `lat` = metros a la derecha del eje (negativo, a la izquierda). Sin dependencia de Three.js.

const CREMA = 0xe3d3b2, BLANCO = 0xe9e5da, HUESO = 0xd8cdb8, GRIS = 0xa9a59d;
export const EL_PUENTE = {
  nombre: 'El Puente', ruta: 'lomba', tramo: [0, 360], despeje: 17, camaraIzquierda: [0, 98], barandilla: 0x3d6b4c, // hasta el puente, la fila de casas taparía la calle desde la derecha
  // Con `en` se viste un edificio que ya está en los datos (el más cercano a ese punto); con `s` y `lat` (fachada) se añade uno que falta. `ocupa` recorta la huella (ancho, fondo) sin mover la fachada, donde los datos se pisan.
  // plantas: qué hay en cada una, de abajo arriba. v ventana, b balcón, B balconada corrida, g galería acristalada, p puerta, G garaje, e escaparate, C corredor de madera, a balcón cerrado de tablas, h hueco de obra sin cerrar, T terraza metida en la fachada, w cuerpo saliente con dos ventanas, A balcón de antepecho macizo, . pared. `dcha` e `izq`: lo mismo para los costados vistos desde la calle; sin ellos salen ventanas al azar. `bloque`: piezas de un mismo edificio, que sí se solapan
  edificios: [
    // la fila de la plaza, a la derecha
    { s: 12, lat: 7.2, ancho: 9, fondo: 11, muro: 'laja', plantas: ['GG', 'A'], dcha: ['vpG', 'v.v'], izq: ['', ''], tejado: 'cuatro', marco: 0xe9e7e0, porton: 0x8b8f92, pie: 0xb48a7a },
    { en: [1524.5, -1234.5], color: 0xe9e2cf, bajo: 'laja', plantas: ['epe', 'vvv'], marco: 0x6a4426, recerco: 0xe9e2cf, grande: true, tejado: 'dos', toldo: 0xe8dfc8, vuelo: 2.4, medianera: true },
    { en: [1517, -1226.5], color: 0xb9b8b6, plantas: ['pee', 'TwT', 'TwT'], tejado: 'dos', medianera: true, celosia: 0xa9bccb, junta: 0xe6e8e8, marco: 0x4b4f54, letreros: [['aire · ALOJAMIENTO TURÍSTICO', 0, 3.3, 3.2, .8, '#8a3f28', '#f4efe6']] },
    { en: [1510.8, -1219.4], color: 0xeae0c0, plantas: ['Gvp', 'B', 'B'], tejado: 'dos', medianera: true, porton: 0xc3c6c6, pie: 0xb9b4a6, hierro: 0x1f2224 },
    { en: [1505.2, -1214], color: 0xc9c8c4, plantas: ['Gp', 'bv', 'B'], tejado: 'dos', medianera: true, porton: 0x55585b, chapa: true, marco: 0x6a4a34, hierro: 0x6b4c3c, letreros: [['ALUMINIOS', 1.9, 2.75, 1.3, .55, '#f3f3ef', '#27458c']] },
    { en: [1501, -1209], color: 0xd8d2c2, plantas: ['ee', 'B', 'B'], flores: true, tejado: 'dos', toldo: 0x17181a, rotulo: 'LOS HERREROS', medianera: true, marco: 0x5a3b26, hierro: 0x6b4630 },
    { en: [1496.2, -1204.5], color: 0xd6d1c4, bajo: 'gris', plantas: ['eG', '.b'], tejado: 'dos', medianera: true, junta: 0xa8823a, porton: 0x2b2a28, portonAlto: 2.9, flores: true, marco: 0x5a3b26, hierro: 0x6b4630 },
    { en: [1494.1, -1197.7], color: 0xd9c096, plantas: ['.G.', 'gv'], tejado: 'dos', escalera: true, porton: 0xb4b7b8, chapa: 0x8d8f8f, galeria: 0xe9e9e4 },
    { en: [1475.5, -1207.6], color: 0xe7e3d8, plantas: ['vvv', 'vvv'], tejado: 'dos' },
    { en: [1473.3, -1194.7], muro: 'laja', plantas: ['pv', 'vv'], tejado: 'dos' },
    // y a la izquierda: el hotel, el bloque de ladrillo, la nave de cemento con la casa crema y el almacén de piedra
    { en: [1565.8, -1216.5], ocupa: [12.4, 12.4], muro: 'aplacado', color: 0xe4ddce, plantas: ['eeee', 'gvvg', 'gvvg'], tejado: 'mansarda', galeria: 0x2b3a58, junta: 0x2b3a58, marco: 0x2b3a58 },
    { en: [1555.5, -1207], muro: 'ladrillo', color: 0xb9694a, bajo: 'hormigon', plantas: ['pGGp', 'B', 'B'], tejado: 'dos', porton: 0x43322a, marco: 0xe9e7e0, persiana: 0xe9e7e0, hierro: 0x24282c },
    { en: [1546.2, -1190.3], ocupa: [11, 20, -4.35], color: 0xa9a59b, plantas: ['GG'], altura: 5.2, tejado: 'dos', porton: 0x8f9394, portonAncho: 4.4, portonAlto: 4.1, chapa: 0x7a4030, bloque: 'nave', izq: [''], dcha: [''] },
    { huella: [1537.36, -1193.52, 8.6, 12, -3.73], color: 0xe6d8b6, plantas: ['pGv', 'vvv'], tejado: 'dos', porton: 0x8d9092, chapa: true, marco: 0x5a3b26, bloque: 'nave' },
    { en: [1523.5, -1186], muro: 'laja', plantas: ['vp.pv'], altura: 3, tejado: 'cuatro', marco: 0x2a211b },
    // al otro lado del río
    { huella: [1461.7, -1133.1, 21.4, 16, -1.41], color: 0xe6dcc0, bajo: 'gris', plantas: ['..G..', 'vgvvgv', 'vgvvgv'], tejado: 'mansarda', cadenas: 0x9aa5b2, galeria: 0x5a3a28, marco: 0x5a3a28, porton: 0x6f7376, chapa: true, izq: ['', '', ''] },
    { huella: [1444.6, -1135.6, 20, 17.6, 1.74], color: CREMA, plantas: ['.v.v.', 'vvvv', 'vvvv', 'v..v'], tejado: 'dos' }, { huella: [1443.4, -1119.9, 9.8, 9.2, 1.75], color: HUESO, plantas: ['v.p', 'v.v'], tejado: 'dos' },
    { en: [1488, -1121.9], muro: 'laja', plantas: ['vpvG', 'vvvv'], tejado: 'dos', recerco: 0xa6a39b, marco: 0x5a3226, porton: 0x7a3a28, izq: ['', 'v'] },
    { huella: [1459.2, -1107.1, 10, 10.8, 1.73], color: 0xe4e2dc, bajo: 'gris', plantas: ['pvG', 'gT'], porche: 1.6, pilares: 3, tejado: 'dos', galeria: 0x5a3a28, marco: 0x5a3a28, porton: 0x6d7174, portonAlto: 2.7, imposta: false, bloque: 'cuatro', dcha: ['', ''] },
    { huella: [1457.6, -1097.3, 10, 10.8, 1.73], color: 0xeceae4, plantas: ['v.p', 'v.v'], tejado: 'dos', marco: 0x5b3b28, bloque: 'cuatro' }, { huella: [1446.4, -1109, 9.8, 9.6, .17], color: GRIS, plantas: ['v.p'], altura: 3, tejado: 'dos' },
    { en: [1487.1, -1083.6], muro: 'laja', plantas: ['vpv'], tejado: 'cuatro', buhardas: 3 },
    { en: [1479, -1067.7], muro: 'aplacado', color: 0xdccaa8, plantas: ['GGp', 'b.T', 'b.T'], tejado: 'dos', porton: 0xe9e8e3, marco: 0x5a3b26, imposta: false },
    { en: [1473.7, -1053.4], muro: 'ladrillo', color: 0xc07048, plantas: ['hh.h', 'hhhh', 'hhhh', '.hh.'], forjados: true, tejado: 'dos' }, // en obras, parada: ladrillo visto y huecos sin cerrar
    { en: [1446.7, -1058.1], muro: 'ladrillo', color: 0xd9bd86, bajo: 'gris', plantas: ['v..', 'vTv'], tejado: 'cuatro', terraza: .1 },
    { en: [1427.1, -1099.2], muro: 'laja', plantas: ['vpv', 'vBv', 'v.v'], tejado: 'cuatro', buhardas: 3, hierro: 0xe9e5da },
    { huella: [1411.8, -1068.2, 9.4, 5.4, 1.8], color: 0xeceae3, plantas: ['v', 'v'], tejado: 'hastial', marco: 0xf2f0ea, imposta: false },
    { en: [1395.4, -1078.4], muro: 'ladrillo', color: 0xd9bd86, plantas: ['vpv', 'ggg'], tejado: 'dos', galeria: 0xe9e7df },
    // el bloque que sigue la curva: tres piezas, con el bajo de ladrillo metido tras los pilares
    ...[[268, 12.4, ['vvv', 'vvv', 'bbb']], [280, 13, ['v.v', 'vvv', 'bbb']], [295, 18.6, ['vG.pv', 'vvvv', 'bbbb']]].map(([s, ancho, plantas]) => ({ s, lat: -5.7, ancho, fondo: 10, color: 0xe6dcc6, bajo: 'ladrillo', porche: 1.3, pilares: 4, plantas, tejado: 'dos', medianera: true, hierro: 0x26324a, balcon: 1.8, marco: 0x6a5a4a, persiana: 0x8d8272, porton: 0x35507a, imposta: false, bloque: 'curva' })),
    { en: [1405.3, -1117.7], color: CREMA, plantas: ['vpv', 'v.v'], tejado: 'cuatro', marco: 0x5b3b28 },
    { en: [1391.5, -1128.9], color: BLANCO, plantas: ['Gv', 'C'], tejado: 'hastial', marco: 0x5b3b28 },
    { en: [1341.2, -1150.4], color: BLANCO, plantas: ['vpv', 'vBv'], tejado: 'mansarda' },
    { en: [1305, -1102.9], color: BLANCO, plantas: ['G.G'], altura: 5.15, tejado: 'dos' },
  ],
  quita: [[1534.2, -1198.1]], // un saliente de los datos que en la calle no existe
  llanos: [[264, 304, 9.5]], // s0, s1, metros a cada lado que quedan a ras de la calzada
  // solados: s0, s1, lat0, lat1, material. Casi todas las aceras son de cemento alisado (`hormigon`); `acera`, las de losa
  firmes: [
    [13, 88, -14, -3.38, 'asfalto'], [88, 104, -14, -4.6, 'tierra'], [13, 60, 3.38, 6.3, 'asfalto'], [13, 60, 6.3, 8.6, 'hormigon'], [60, 84, 3.5, 8.6, 'cemento'], [84, 97, 3.4, 5.2, 'cemento'], [97, 139, 3.4, 4.5, 'cemento'], [95, 138, -4.5, -3.4, 'cemento'], // las del puente, de hormigón
    [1, 7, 3.4, [7.5, 3.6], 'cruce'], [1, 6, [-9, -6], -3.4, 'cruce'], [7, 13, 3.4, 8.6, 'hormigon'], [6, 13, -10, -3.4, 'hormigon'], // la salida de la ZA-104
    [139, 155, 3.4, 11.6, 'cemento'], [155, 164, 3.4, 6, 'cemento'], [138, 154, -6.6, -3.5, 'cemento'], [154, 190, -5.7, -3.5, 'cemento'],
    [164, 186, 3.5, 6.4, 'cemento'], [186, 296, 3.5, 5.3, 'hormigon'], [296, 306, 3.4, 9, 'cemento'], [306, 356, 3.5, 5.3, 'hormigon'], [203, 262, -5.4, -3.5, 'hormigon'], [262, 305, -7.4, -3.4, 'hormigon'],
  ],
  calles: [{ ancho: 5, puntos: [[1461.3, -1077.8], [1460, -1068], [1456.5, -1050], [1451, -1030]] }],
  // cierres: s0, s1, lat, alto, tipo, remate
  cierres: [
    [17.8, 22.6, 7.8, 1.1, 'madera'], [83.4, 86, 7.4, 2.4, 'cemento'], [86.3, 90.4, 7.4, 1.4, 'calado'], [90.6, 95.6, 7.4, 1.25, 'laja'], [96, 99.4, 7.4, 1.6, 'gris'], [99.8, 104, 7.4, 1, 'laja'],
    [156, 163, -5.9, .9, 'seca', 'malla'], [167, 172, -5.9, .9, 'seca', 'malla'], [163.2, 166.8, -5.9, 1.7, 'gris'],
    [155.6, 162, 6.3, 1.1, 'seca', 'seto'], [174, 180.2, -6, .5, 'laja', 'reja'], [185.3, 189, -6, .5, 'laja', 'seto'], [181.4, 184.1, -6, 1.7, 'reja'],
    [186.5, 194, 6.1, .6, 'laja', 'gris'], [194, 213, 6.1, 1.5, 'oxido'], [213, 229, 6.1, 1.6, 'oxido'], [229, 247, 5.9, 1.8, 'tapia', 'balaustre'],
    [214, 243, -6.4, 0, 'nada', 'seto'], [234, 243, -7.1, .3, 'seca', 'seto'], [244, 259, -6.2, .5, 'ladrillo', 'reja'], [259, 282, 6, 1, 'laja', 'laminas'],
    [306, 330, 6, .9, 'laja', 'reja'], [330, 358, 6, 0, 'nada', 'seto'], [307, 323, -5.9, .9, 'seca'], [328, 356, -5.9, .7, 'seca', 'oxido'],
  ],
  pilares: [[180.8, -6, 1.9, 'farol'], [184.7, -6, 1.9, 'farol'], [257.6, 6.6, 2.7, 'tejadillo'], [296, 7.4, 2.1], [306, 6.2, 2.1], [323.4, -5.9, 1.4], [327.6, -5.9, 1.4]],
  arboles: [
    ...[[9, -6.4], [19.4, -6.6], [30.5, -5.6], [59, -6.4], [65, -6.4], [70.6, -6.4], [77.5, -6.2], [83.5, -6.2]].map(([s, l], i) => ['platano', s, l, .84 + (i * .37 % 1) * .18]), ['platano', 66.4, 5.4, .84], ['platano', 77, 5.3, .8], // los de la foto aérea
    ['nogal', 156.6, -8.2, 1.65], ['nogal', 169, -9.6, .95], ['nogal', 187, 8.6, 1], ['nogal', 198.5, 9, 1.5], ['nogal', 209, 10.5, .9], ['nogal', 219, 8.8, .8], ['nogal', 225, 9.2, .85],
    ['nogal', 219, -9.5, .8], ...[[101, -6.6], [103.5, -8], [106, -6.2], [101, 8.8], [104, 9.6], [80.6, 7], [192, 8.2], [217, 7.6]].map(([s, l], i) => ['zarza', s, l, .9 + i % 3 * .2]), ['ciruelo', 262, 8, 1.5], ['ciruelo', 275, 8.4, 1.3], ['conifera', 310, 9.5, 1.05], ['conifera', 317, 10.5, .9], ['conifera', 304.5, 12.5, .95],
    ['nogal', 323, 9, .95], ['nogal', 333, 9.6, 1], ['nogal', 345, 9.2, 1.05], ['nogal', 354, 10, .9], ...[312, 322, 332, 342, 352].map(s => ['nogal', s, -8.4, .62]),
  ],
  ribera: { s: [92, 143], lat: [8.5, 24], cuantos: 46 }, // chopos y alisos junto al puente
  // coches aparcados: s, lat, giro respecto a la calle (0 = en línea, 90 = en batería), color
  coches: [
    [24.5, -8.6, 60, 0x15171a, 1], [27.8, -11, 90, 0x1b1d20], [36, -8.4, 80, 0xe6e6e2, 0], [62.2, -8.6, 90, 0xdcdedd], [67.6, -8.6, 90, 0x2a4a80], [73.6, -8.6, 90, 0xe2e2de, 1], [80.5, -8.6, 90, 0x6f7479], [91, -8.4, 80, 0x3a3d42, 1], [95.4, -8.6, 85, 0xd9dad8, 0],
    [31.6, 5, 0, 0xe4e4e0, 0], [37.2, 4.7, 0, 0xc2c6c9, 0], [46, 4.6, 0, 0xc9ccce, 2], [52, 4.6, 0, 0x1f4a9c, 0], [132.5, 6.2, 90, 0xe9e9e5], [138.4, 6.2, 90, 0x3c4146], [144.2, 6.2, 90, 0xb9bcbe], [150, 6.2, 90, 0xe4e4e0], [187.5, -8.6, 20, 0x31443c], [334, -10.4, 15, 0x8a2436],
  ],
  farolas: [[14.4, -6.4], [40, -6.2], [80, 6.8], [143.4, -5.5], [191, -5.4], [226.4, -5.6], [261, -5], [303.5, -4.8], [338, 5.1]],
  postes: [[82.4, 6.9, true], [92, 6.8], [140.5, -6.8], [188, 6.9], [212, 7], [248, 7.2], [286, 7.4], [324, 7.2], [357, 7.4]],
  contenedores: [[11.6, -7.8], [13.3, -7.8], [101.2, 6.2], [103, 6.2]],
  sombrillas: [[20.2, 9.8], [25.6, 6.6], [62.6, 6.1], [70.6, 6.1]], macetas: [[60, 6.8], [60.4, 4.8], [64.8, 4.8], [67.6, 7]],
  senales: [[20.4, -5.4, 'paso'], [15.4, 5.4, 'paso'], [78.6, 4.9, '20'], [96, 5.6, 'rumbos'], [98.6, -8.4, 'obra'], [168.4, 6.1, 'peligro'], [170.6, 6.1, '20'], [213.4, -6, 'espejo'], [138.4, -4.9, '30']],
  marcas: [[17.3, 21.6, 'cebra'], [58.2, 61.3, 'medios'], [62.5, 71, 'ovalo'], [72.3, 75.3, 'medios'], [79.4, 80.4, 'banda'], [80.5, 83.3, 'medios-'], [84.8, 93.2, 'ovalo-'], [95, 98, 'medios-'],
    [163.5, 166.5, 'medios'], [168, 176, 'ovalo'], [178, 180.8, 'medios'], [233.5, 236.5, 'medios-'], [237.3, 245, 'ovalo-'], [246.3, 249.3, 'medios-']],
};
