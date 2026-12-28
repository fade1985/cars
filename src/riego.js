// Riego de Lomba: la carretera entra por la calle de Abajo, estrecha entre casas y corrales, y sale junto a la iglesia. El camino de hormigón de arriba queda a la derecha.
// Mismo formato que elpuente.js y sanmiguel.js. Colocado sobre la ortofoto del PNOA y las huellas y plantas del Catastro; los colores y los huecos son aproximados.
// `huella` = [este, sur, largo, ancho, giro] pone un edificio que falta en los datos con su orientación real, recortado donde la calle del juego es más ancha que la de verdad.
const BLANCO = 0xe9e4d8, OCRE = 0xe3bd84, ROJIZO = 0x7a3a2a, CASTANO = 0x5b3b28, ARRIBA = [-1, -1]; // mirando al camino de arriba
export const RIEGO = {
  nombre: 'Riego', ruta: 'lomba', tramo: [3185, 3735], despeje: 14,
  edificios: [
    { en: [-1055.2, 40.9], muro: 'sillar', plantas: ['v.p', '.vv'], tejado: 'cuatro', marco: 0x9aa7ad }, // la casa sola, antes del pueblo
    { en: [-1156.3, 34.3], mira: [1, .5], color: BLANCO, plantas: ['.G'], altura: 4, tejado: 'dos' }, // la nave de la curva
    // derecha, a pie de calle
    { huella: [-1163, 111.8, 14.6, 4.3, 2.31], muro: 'sillar', color: 0xd6c7a6, plantas: ['v..p.', 'v.v.b'], tejado: 'dos', marco: ROJIZO },
    { huella: [-1171.9, 140.6, 11, 5.9, 1.71], color: 0xf1ebdf, plantas: ['..v.v.'], altura: 4, tejado: 'dos', marco: 0xf4f3ee, faja: 0xb58a5c },
    { en: [-1180.5, 147], muro: 'piedra', plantas: ['v.p', 'vvv'], tejado: 'dos' },
    { en: [-1186.2, 155.1], color: BLANCO, bajo: 'piedra', plantas: ['.p', 'v.'], tejado: 'dos', marco: ROJIZO },
    { en: [-1190.2, 159.1], muro: 'piedra', plantas: ['v.', 'vv'], tejado: 'dos', marco: BLANCO },
    { huella: [-1195.8, 176.7, 6.7, 7, .85], muro: 'piedra', plantas: ['G'], altura: 2.9, tejado: 'dos', porton: 0xb39a62 },
    { huella: [-1202.6, 180.6, 6.4, 5, .85], muro: 'piedra', plantas: ['.p'], altura: 2.3, tejado: 'dos', madera: CASTANO },
    { huella: [-1229.9, 213.8, 8.2, 3.8, -.81], color: 0xcdb3a0, plantas: ['p..v', 'B..v'], tejado: 'dos', marco: ROJIZO },
    { en: [-1234.1, 209.4], ocupa: [8.4, 6.6], mira: ARRIBA, muro: 'piedra', plantas: ['.p.'], altura: 3, tejado: 'dos' },
    { en: [-1240.7, 219], muro: 'piedra', plantas: ['p.', '.v'], tejado: 'hastial' },
    { huella: [-1240.7, 230.1, 5.7, 2.8, 2.45], color: 0xf0efe9, plantas: ['.v.'], altura: 2.4, tejado: 'dos', marco: 0x4f8a4a },
    { huella: [-1262.5, 238.3, 8.6, 4.8, 1.15], color: 0x303335, plantas: ['....'], altura: 2.8, tejado: 'dos', medianera: true },
    { huella: [-1275, 236, 17.5, 7.4, 2.33], mira: [-1, 1], iglesia: true }, // Santa Eulalia
    { en: [-1262.3, 224.8], mira: ARRIBA, muro: 'piedra', plantas: ['.p'], altura: 2.1, tejado: 'dos', madera: CASTANO },
    // la hilera del camino de arriba, que asoma por detrás de los huertos
    { en: [-1177.9, 133.1], mira: [1, 1], color: 0xe8d3a2, plantas: ['..v.p', 'CgC.v'], tejado: 'cuatro', galeria: 0x5e2b22, madera: 0x5e2b22, marco: BLANCO, lados: true }, { huella: [-1186.8, 138.8, 5.2, 5.2, .73], mira: ARRIBA, muro: 'piedra', plantas: ['.p', 'v.'], tejado: 'dos', bloque: 'arriba' },
    { en: [-1190.9, 143.3], mira: ARRIBA, muro: 'piedra', plantas: ['.p.'], altura: 3, tejado: 'dos', bloque: 'arriba' },
    { en: [-1194.9, 154], mira: ARRIBA, muro: 'piedra', plantas: ['.p', 'v.'], tejado: 'dos', marco: BLANCO },
    { en: [-1201.4, 163.4], mira: ARRIBA, color: BLANCO, plantas: ['p.v', 'v.v'], tejado: 'dos', marco: 0x3f7a4a, bloque: 'hilera' }, { huella: [-1209, 172.1, 8.6, 5.6, .79], mira: ARRIBA, muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos', bloque: 'hilera' },
    { en: [-1213.3, 178.1], mira: ARRIBA, color: 0xe6d6cc, plantas: ['.vp', 'v.v'], tejado: 'dos', marco: 0x8a6a58, bloque: 'hilera' },
    { en: [-1240, 196.3], mira: ARRIBA, muro: 'piedra', plantas: ['.v.'], altura: 3, tejado: 'dos', marco: 0x4a3a30 },
    { en: [-1249.5, 207.8], ocupa: [17, 7.8], mira: ARRIBA, color: 0xf0eee8, plantas: ['v.p.v', 'v.v.v'], tejado: 'dos', marco: 0x8a4a34 },
    { en: [-1246.3, 139.3], mira: [1, 1], color: BLANCO, plantas: ['v.pv'], altura: 3.2, tejado: 'cuatro', marco: ROJIZO },
    { en: [-1231.3, 147.3], mira: [1, 0], muro: 'piedra', plantas: ['G'], altura: 2.6, tejado: 'dos' },
    // la plazuela donde se juntan los dos caminos
    { en: [-1287, 227.6], mira: [0, 1], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos' },
    { en: [-1295.1, 228.6], ocupa: [6.6, 6], mira: [0, 1], muro: 'piedra', plantas: ['G.', 'CC'], tejado: 'dos', madera: ROJIZO },
    { en: [-1293.1, 234.7], ocupa: [5.2, 5], muro: 'ladrillo', color: 0xd9bfa0, plantas: ['.v'], altura: 2.7, tejado: 'dos', marco: 0x9db9cf },
    { en: [-1300.3, 236.6], ocupa: [8, 7.4], color: OCRE, plantas: ['v.p'], altura: 3, tejado: 'cuatro', marco: CASTANO },
    { en: [-1303.4, 228.6], ocupa: [9.2, 6.9], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos' },
    { en: [-1341.5, 233.2], color: 0xb4b6b3, plantas: ['.p.'], altura: 3, tejado: 'dos' },
    { en: [-1323.6, 228.8], mira: [1, 1], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos', bloque: 'salida' }, { en: [-1317.3, 232.7], mira: [1, 1], muro: 'piedra', plantas: ['.G'], altura: 2.8, tejado: 'dos', bloque: 'salida' },
    // a la salida: cochera con terraza de balaustres, nave amarilla de esquinas de cantería y la casa de detrás
    { huella: [-1302, 248, 6.8, 4.5, 1.21], color: 0xead9a0, plantas: ['G', 'h'], tejado: 'dos', balaustre: 0xf1eee4, porton: 0x4b4f52, medianera: true, bloque: 'salida' },
    { huella: [-1308.8, 249.4, 9, 8.6, -.33], color: 0xecd9a4, plantas: ['.G.', '...'], tejado: 'hastial', porton: 0x7d8790, medianera: true, bloque: 'salida' },
    { huella: [-1311.6, 240.3, 10.4, 8.3, -1.88], mira: [-1, 0], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos', bloque: 'salida' },
    { huella: [-1362.1, 287.3, 9.5, 9.2, -.35], mira: [0, 1], color: 0xc9cbc8, plantas: ['v.p', 'vbv'], tejado: 'hastial', marco: BLANCO, bloque: 'gris' }, { huella: [-1360.3, 294.8, 4.8, 6, -.35], mira: [1, 0], color: BLANCO, plantas: ['.p'], altura: 2.8, tejado: 'dos', marco: 0x8e9496, bloque: 'gris' },
    // izquierda
    { en: [-1140.3, 115.4], muro: 'sillar', plantas: ['.G'], altura: 3, tejado: 'cuatro', madera: ROJIZO },
    { huella: [-1155.4, 133.8, 10.9, 5.8, 1.73], muro: 'piedra', plantas: ['v.v', 'v.v', 'v.v'], tejado: 'dos', marco: 0x3d4245, hierro: 0x2c2f31 },
    { en: [-1146.5, 136.7], muro: 'piedra', plantas: ['v.v', 'v.v'], tejado: 'dos' },
    { huella: [-1160.1, 153.3, 13.2, 5, 2.13], color: 0xaaa79f, bajo: 'piedra', plantas: ['G..p.', 'v..v.'], tejado: 'dos', marco: ROJIZO, porton: ROJIZO },
    { huella: [-1165, 168.3, 9.4, 9.6, -2.51], muro: 'piedra', plantas: ['v.p', 'CCC'], tejado: 'dos', madera: 0x9aa2a8, marco: 0x9aa2a8 },
    { en: [-1180.2, 195.7], ocupa: [13, 3.8], mira: [1, -1], muro: 'piedra', plantas: ['..p...'], altura: 2.2, tejado: 'dos' },
    { en: [-1193.5, 200.7], color: 0xcfbca4, plantas: ['..p.v', '.b.vb'], tejado: 'cuatro', marco: 0xefe9dc },
    { huella: [-1207, 211.2, 11, 7.6, 2.2], muro: 'piedra', plantas: ['v.p', 'vbv'], tejado: 'cuatro', marco: CASTANO, bloque: 'corrala' },
    { huella: [-1196.7, 217.6, 9.8, 9, 2.2], muro: 'piedra', plantas: ['v.v', 'v.v'], tejado: 'dos', bloque: 'corrala' }, { huella: [-1206.6, 220.6, 5.6, 5, 1.11], muro: 'piedra', plantas: ['.p'], altura: 2.7, tejado: 'dos', bloque: 'corrala' },
    { huella: [-1218.4, 223.2, 8.9, 7, 2.14], muro: 'piedra', plantas: ['.v.p', 'v.vv', 'v.vv'], tejado: 'dos', marco: 0xd9b98a, bloque: 'corrala' },
    { en: [-1219.5, 236.4], muro: 'piedra', plantas: ['.p.'], altura: 2.8, tejado: 'dos' },
    { huella: [-1229, 239.5, 10, 4, 1.76], muro: 'piedra', plantas: ['v.v.', '.v.v'], tejado: 'dos', marco: 0xeef0ee, bloque: 'calleja' },
    { en: [-1231.6, 251], muro: 'sillar', color: 0xe6dcc6, plantas: ['v.p', 'CCC'], tejado: 'dos', madera: CASTANO, bloque: 'calleja' }, { huella: [-1229, 256.4, 10, 7, 3.04], mira: [-1, .4], muro: 'piedra', plantas: ['.G', 'v.'], tejado: 'dos', bloque: 'calleja' },
    { en: [-1222.2, 263.7], muro: 'piedra', plantas: ['.p', 'v.'], tejado: 'dos' },
    { en: [-1212.5, 262.9], muro: 'piedra', plantas: ['p.', '.v'], tejado: 'dos' },
    { en: [-1202.4, 260.5], mira: [-.5, 1], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos' },
    { en: [-1215, 273.9], ocupa: [6.6, 6], mira: [-1, 1], muro: 'piedra', plantas: ['.G'], altura: 2.7, tejado: 'dos' },
    { en: [-1251.3, 260.4], color: BLANCO, plantas: ['.G.'], altura: 2.9, tejado: 'dos', porton: 0x8a4a34 },
    { huella: [-1268.6, 255.6, 11, 5.6, -.17], muro: 'piedra', plantas: ['.p.p.', 'gg.bb'], tejado: 'cuatro', galeria: 0xf2f0ea, marco: 0x2f6b45 },
    { huella: [-1267.6, 264.3, 10, 5, 1.22], mira: [-1, 0], muro: 'piedra', plantas: ['...', 'v.v'], tejado: 'dos' },
    { en: [-1262.8, 274.8], mira: [-1, 0], muro: 'piedra', plantas: ['..p'], altura: 3, tejado: 'dos' },
    { en: [-1340.4, 369.4], color: 0xd8b39c, plantas: ['.p'], altura: 2.5, tejado: 'dos' },
  ],
  firmes: [
    [3199, 3209, -7.8, -3.4, 'cemento'], [3269, 3277, 3.4, 9, 'cemento'], [3333, 3346, 3.4, 7, 'cemento'], [3412, 3421, -5, -3.4, 'tierra'], [3432, 3452, -5, -3.4, 'tierra'],
    [3379, 3389, -9.4, -3.4, 'cemento'], [3426, 3434, 3.4, 4.4, 'cemento'], [3486, 3496, -10.5, -3.4, 'cemento'], [3506, 3523, -9.6, -3.4, 'asfalto'], [3552, 3568, 3.4, 12, 'cemento'], [3568, 3582, 3.4, 5.6, 'cemento'], [3617, 3625, 3.4, 9, 'tierra'],
  ],
  calles: [
    // el camino de arriba, de hormigón, de un cruce al otro
    { ancho: 3, suelo: 'cemento', puntos: [[-1151.5, 97], [-1160, 101.5], [-1168.5, 110.5], [-1174.8, 119], [-1183, 127], [-1194, 137.8], [-1200.8, 149.5], [-1211.2, 162.8], [-1221.6, 173.8], [-1232, 181.3], [-1242.6, 189.4], [-1250.8, 197.3], [-1259.8, 206.8], [-1268.4, 218.3], [-1277.9, 228.4], [-1286.6, 240], [-1290.5, 249]] },
    { ancho: 2.4, suelo: 'cemento', puntos: [[-1222, 175.5], [-1217.3, 182.4], [-1211.5, 189], [-1206, 194.5]] }, // el atajo entre los dos
    { ancho: 3.6, suelo: 'cemento', puntos: [[-1244.5, 246.5], [-1242.6, 256.5], [-1236.4, 263.6], [-1228.2, 270.8], [-1217.8, 280.6], [-1209.5, 289.3], [-1201, 299]] }, // hacia el barrio de abajo
    { ancho: 3, suelo: 'cemento', puntos: [[-1118.5, 42], [-1126, 40], [-1138, 33], [-1150, 24.5], [-1162, 18]] }, // a la nave
    { ancho: 2.8, suelo: 'cemento', puntos: [[-1274.5, 222], [-1272.6, 212], [-1272.5, 200], [-1276, 189], [-1283, 183]] },
  ],
  cierres: [
    // izquierda
    [3338, 3362, -5.4, .7, 'seca'], [3411, 3426, -5.2, 1, 'seca'], [3454, 3458, -5, .8, 'seca', 'reja'],
    [3558, 3576, -5.6, .9, 'seca'], [3578.8, 3591.8, -5.4, 1.1, 'seca'], [3592.3, 3596.8, -5.4, 1.5, 'cancela'], [3597.3, 3615.8, -5.4, 1, 'seca'], [3691.8, 3729.8, -5, .7, 'seca', 'reja'],
    // derecha
    [3240, 3276, 5, .75, 'bionda'], [3362.4, 3367, 6.6, .95, 'madera'], [3398, 3413, 5, 1.2, 'seca'], [3413.4, 3416, 5, 1.7, 'cancela'], [3416.4, 3422, 5, 1.9, 'seca'], [3441, 3447.5, 5.2, .9, 'seca', 'malla'], [3456, 3471, 5, 1.2, 'seca'], [3505, 3523, 5.2, 1.1, 'seca'], [3523.4, 3546, 5.2, 1.4, 'seca'], [3641, 3652, 7, .8, 'bloque', 'reja'],
  ],
  pilares: [[3411, -5.2, 1.4], [3447.9, 5.2, 1.6], [3455.6, 5, 1.6], [3592, -5.4, 1.6], [3597, -5.4, 1.6]],
  arboles: [
    ['nogal', 3193, -9, .9], ['nogal', 3215, -9, .95], ['nogal', 3318, -8.6, .85], ['nogal', 3326, -8.2, .9], ['nogal', 3290, 8.6, .9], ['nogal', 3304, 9, 1], ['nogal', 3316, 9.2, .95],
    // entrada: arbolado a la izquierda
    ['nogal', 3338, -9, .95], ['nogal', 3351, -6.6, .8], ['nogal', 3358, -9.4, 1], ['nogal', 3361, -7, .75],
    // huertos entre las dos calles
    ['nogal', 3402, 7.4, .65], ['nogal', 3409, 7.8, .85], ['nogal', 3417, 8.6, .95], ['ciruelo', 3422, 11, .9], ['nogal', 3444, 8.4, .9], ['nogal', 3458, 8.4, .85], ['nogal', 3466, 9, .95], ['nogal', 3464, 16, .9], ['nogal', 3456, 21, .85],
    ['nogal', 3508, 12, .9], ['nogal', 3515, 9.4, .85], ['nogal', 3522, 11, .8], ['nogal', 3526, 12, .5],
    // izquierda
    ['nogal', 3412, -8.4, .9], ['nogal', 3420, -9.6, 1], ['nogal', 3476, -13, .7], ['nogal', 3530, -9, .8], ['nogal', 3528, -13, .75],
    ['nogal', 3548, -9.5, .7], ['nogal', 3560, -8.4, .65], ['nogal', 3568, -7.6, .95], ['nogal', 3574, -9.4, .95], ['nogal', 3587.8, -9.5, .9], ['nogal', 3601.8, -9, .95], ['nogal', 3612.8, -10, .9],
    ['nogal', 3580.8, 8.6, 1], ['nogal', 3589.8, 8, .9], ['nogal', 3598.8, 8.8, .95], ['nogal', 3695.8, -9, .7], ['chopo', 3720.8, -9.5, .7], ['chopo', 3727.8, -11, .8], ['chopo', 3714.8, -10, .6],
    ...Array.from({ length: 6 }, (_, i) => ['zarza', 3399 + i * 4.4, 6.6 + (i * .61 % 1) * .8, .7 + (i * .37 % 1) * .4]), ...Array.from({ length: 4 }, (_, i) => ['zarza', 3457 + i * 4.2, 6.6 + (i * .61 % 1), .8 + (i * .37 % 1) * .4]), ...Array.from({ length: 5 }, (_, i) => ['zarza', 3506 + i * 4, 6.9 + (i * .61 % 1), .8 + (i * .37 % 1) * .4]),
    ['zarza', 3342, -7, .8], ['zarza', 3353, -7.2, .9], ['zarza', 3415, -6.8, .8], ['zarza', 3574.8, 7.4, .9], ['zarza', 3583.8, 6.6, .9], ['zarza', 3595.8, 6.8, 1],
  ],
  postes: [[3330, 4.9], [3366, 5, true], [3395, 5.6], [3424, 5, true], [3453.8, 5, true], [3474, 5.6], [3503, 4.9, true], [3533, 5, true], [3549, -4.9], [3581.8, -4.8], [3615.8, -4.8]],
  contenedores: [[3428, -6], [3551, -6], [3553.2, -6], [3555.4, -6]],
  senales: [[3246, 6, 'curva'], [3258, 6, 'curva']],
  bancos: [[3556, 10.4]],
  macetas: [[3378.4, -4.6], [3434.6, 5], [3563, 9.6]],
  coches: [[3439, -5.2, 4, 0xe9ebea], [3512, -8.4, 78, 0xe4e4e0]],
};
