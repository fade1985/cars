// Riego de Lomba: la calle de Abajo, estrecha entre corrales, hasta la iglesia. Mismo formato que elpuente.js y sanmiguel.js.
const BLANCO = 0xe9e4d8, OCRE = 0xe3bd84, ROJIZO = 0x7a3a2a, CASTANO = 0x5b3b28;
export const RIEGO = {
  ruta: 'lomba', tramo: [3185, 3720], despeje: 14,
  edificios: [
    { en: [-1055.2, 40.9], muro: 'sillar', plantas: ['v.p', '.vv'], tejado: 'cuatro', marco: 0x9aa7ad }, // la casa sola, antes del pueblo
    // izquierda
    { en: [-1140.3, 115.4], muro: 'sillar', plantas: ['.G', 'CC'], tejado: 'cuatro', madera: ROJIZO },
    { en: [-1156.6, 133.6], color: BLANCO, bajo: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos', marco: ROJIZO },
    { en: [-1170.9, 141.3], color: OCRE, plantas: ['..v'], altura: 3.8, tejado: 'dos', marco: BLANCO },
    { en: [-1180.5, 147], muro: 'piedra', plantas: ['v.p', 'vvv'], tejado: 'dos' },
    { en: [-1186.2, 155.1], muro: 'piedra', plantas: ['.p'], altura: 2.4, tejado: 'dos' },
    { en: [-1190.2, 159.1], muro: 'piedra', plantas: ['v.', 'vv'], tejado: 'dos', marco: BLANCO },
    { s: 3425.5, lat: -5.2, ancho: 10, fondo: 7, color: BLANCO, plantas: ['p.v', 'v.v'], tejado: 'dos', marco: 0x3f7a4a },
    { s: 3435.6, lat: -5, ancho: 8.6, fondo: 7, color: 0xe6d6cc, plantas: ['.v', 'v.'], tejado: 'dos', marco: 0x8a6a58, medianera: true },
    { en: [-1195.4, 177.1], muro: 'piedra', plantas: ['vp', '.v'], tejado: 'dos' },
    { s: 3465, lat: -5, ancho: 10, fondo: 6, muro: 'piedra', plantas: ['.v.'], altura: 3, tejado: 'dos', marco: 0x4a3a30 },
    { s: 3475.4, lat: -5, ancho: 9.4, fondo: 7, color: 0xf0eee8, plantas: ['v.p', 'v.v'], tejado: 'dos', marco: 0x8a4a34 },
    { en: [-1240.7, 219], muro: 'piedra', plantas: ['p.', '.v'], tejado: 'hastial' },
    { en: [-1262.3, 224.8], muro: 'piedra', plantas: ['.p'], altura: 2.1, tejado: 'dos', madera: CASTANO },
    { en: [-1261.4, 240.3], muro: 'sillar', plantas: ['..v'], altura: 3, tejado: 'cuatro' }, // sacristía
    { en: [-1268.7, 261.5], iglesia: true },
    { en: [-1251.3, 260.4], muro: 'piedra', plantas: ['vp', 'bb'], tejado: 'dos', marco: 0x2f6b45 },
    // derecha
    { en: [-1231.3, 147.3], muro: 'piedra', plantas: ['v.pv', 'v.vv'], tejado: 'cuatro' },
    { en: [-1295.1, 228.6], ocupa: [7.3, 6], muro: 'piedra', plantas: ['G.', 'CC'], tejado: 'dos', madera: ROJIZO },
    { en: [-1293.1, 234.7], ocupa: [5.2, 5.8], muro: 'ladrillo', color: 0xd9bfa0, plantas: ['.v'], altura: 2.7, tejado: 'dos', marco: 0x9db9cf },
    { en: [-1300.3, 236.6], ocupa: [8, 7.4], color: OCRE, plantas: ['v.p'], altura: 3, tejado: 'cuatro', marco: CASTANO },
    { en: [-1303.4, 228.6], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos' },
    { en: [-1341.5, 233.2], color: 0xb4b6b3, plantas: ['.p.'], altura: 3, tejado: 'dos' },
    { en: [-1340.4, 369.4], color: 0xd8b39c, plantas: ['.p'], altura: 2.5, tejado: 'dos' },
  ],
  firmes: [[3199, 3209, -7.8, -3.4, 'cemento'], [3334, 3346, -10.5, -3.4, 'cemento'], [3394, 3399, -8.8, -3.4, 'cemento'], [3447, 3452, -9, -3.4, 'cemento'], [3512, 3527, 3.4, 6.4, 'cemento'], [3527, 3548, 3.4, 8.6, 'cemento'], [3526, 3549, -13.8, -3.4, 'cemento']],
  calles: [{ ancho: 3.4, por: [[3436, 3.6], [3441, 8], [3445, 15], [3447, 24]] }, { ancho: 4, por: [[3553, -3.6], [3557, -9], [3560, -18], [3560, -30]] }],
  cierres: [
    // izquierda
    [3314, 3333, -5.2, .7, 'seca'], [3348, 3358, -5.4, .8, 'seca'], [3441, 3447, -5.2, .8, 'seca'], [3452.5, 3459.5, -5, .7, 'seca', 'verde'], [3481, 3499, -5.2, .8, 'piedra', 'reja'], [3563, 3576, -5.4, 1.1, 'seca'], [3576.5, 3581, -5.4, 1.5, 'cancela'], [3581.5, 3600, -5.4, 1, 'seca'],
    [3676, 3714, -5, .7, 'seca', 'reja'],
    // derecha
    [3384, 3433, 5.2, 1.1, 'seca'], [3447, 3482, 5.2, 1.3, 'seca'], [3482, 3500, 5.4, 1.5, 'piedra', 'seto'], [3500.5, 3506, 5.4, 1.5, 'cancela'], [3506.5, 3511, 5.4, 1.4, 'piedra'], [3549, 3558, 8.8, 1.1, 'blanca'],
  ],
  pilares: [[3480.6, -5.2, 1.8], [3490, -5.2, 1.7], [3499.4, -5.2, 2], [3576.2, -5.4, 1.6], [3581.2, -5.4, 1.6], [3500.2, 5.4, 1.7], [3506.2, 5.4, 1.7]],
  arboles: [
    ['nogal', 3193, -9, .9], ['nogal', 3215, -9, .95], ['nogal', 3318, -8.6, .85], ['nogal', 3326, -8.2, .9], ['nogal', 3352, -9, .8], ['nogal', 3403, -7.2, 1], ['nogal', 3455, -8.6, .95], ['nogal', 3445, -9.5, .8],
    ['nogal', 3346, 9, 1], ['nogal', 3357, 8.4, 1.05], ['nogal', 3369, 9.4, .95], ['nogal', 3380, 8.6, 1], ['nogal', 3395, 9.6, .9], ['conifera', 3416, 11, .8], ['nogal', 3430, 9.4, .9],
    ['nogal', 3454, 8.6, 1], ['nogal', 3463, 9.2, 1.05], ['nogal', 3473, 8.6, 1.1], ['nogal', 3482, 10, .95], ['platano', 3494, 9.6, 1], ['conifera', 3507, 12, .6],
    ['nogal', 3486, -8.8, .65], ['nogal', 3493, -9.4, .7], ['nogal', 3548, -17, 1], ['nogal', 3565, 8.6, 1], ['nogal', 3574, 8, .9], ['nogal', 3583, 8.8, .95], ['nogal', 3572, -9.5, .9], ['nogal', 3586, -9, .95], ['nogal', 3597, -10, .9],
    ['nogal', 3680, -9, .7], ['chopo', 3705, -9.5, .7], ['chopo', 3712, -11, .8], ['chopo', 3699, -10, .6],
    ...Array.from({ length: 16 }, (_, i) => ['zarza', 3342 + i * 5.7, 6.9 + (i * .61 % 1) * 1.4, 1 + (i * .37 % 1) * .5]), ...Array.from({ length: 7 }, (_, i) => ['zarza', 3449 + i * 4.8, 6.9 + (i * .61 % 1), 1 + (i * .37 % 1) * .4]),
    ['zarza', 3487, -7.2, .8], ['zarza', 3559, 7.4, .9], ['zarza', 3568, 6.6, .9], ['zarza', 3580, 6.8, 1], ['parra', 3546, 8.2, .6],
  ],
  postes: [[3330, 4.9], [3382, 4.6], [3434, 4.7, true], [3448, 4.8], [3482, 4.7], [3501, -4.7, true], [3529, 6, true], [3566, -4.8], [3600, -4.8]],
  farolas: [[3526.6, 5.6]],
  contenedores: [[3569, -6.6], [3571, -6.6]],
  bancos: [[3531, -13], [3535, -13]],
  macetas: [[3483, -6.4], [3488, -6.4], [3542, 8], [3538, 8]],
  coches: [[3343, -7.6, 80, 0x5b6a75]],
};
