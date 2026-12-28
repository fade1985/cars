// Barrio de Lomba: las casas a lo largo de la carretera hasta el cruce de la ZA-L-2694 y, pasado este, el núcleo viejo. Mismo formato que elpuente.js y sanmiguel.js.
const CREMA = 0xe6dcc6, BLANCO = 0xebe8df, TOSTADO = 0xe9cba6, ROJIZO = 0x7a3a2a, CASTANO = 0x6a4a34;
export const BARRIO = {
  nombre: 'Barrio', ruta: 'lomba', tramo: [2215, 2665], despeje: 17, camaraIzquierda: [2312, 2596],
  edificios: [
    // derecha
    { en: [-362, -443.2], color: CREMA, bajo: 'piedra', plantas: ['vv.pv', 'vgBvv'], tejado: 'cuatro', galeria: 0x8a3f2a, marco: 0x8a3f2a, buhardas: 1 },
    { en: [-375.6, -439.2], muro: 'sillar', color: 0xf0eee8, plantas: ['G.pv', 'vv.v'], tejado: 'dos', marco: 0x7d8488 },
    { en: [-387, -436.4], color: TOSTADO, plantas: ['vpvv', 'v.gv'], tejado: 'dos', galeria: 0xa98a66, marco: 0xf2f0ea },
    { en: [-405.1, -432.9], muro: 'piedra', plantas: ['vbpbv', 'vb.bv'], tejado: 'cuatro', marco: 0x5a3b26 },
    { en: [-431.1, -425], muro: 'piedra', plantas: ['pG.v'], altura: 2.7, tejado: 'dos', marco: 0x7a4a30 },
    { en: [-453.5, -422.9], muro: 'piedra', plantas: ['.G.', '.v.'], tejado: 'dos' },
    { en: [-464.3, -412.9], muro: 'piedra', plantas: ['vp.v', 'vv.v'], tejado: 'dos', marco: BLANCO },
    { en: [-467.9, -420.9], muro: 'piedra', plantas: ['.p..', '.v.v'], tejado: 'dos' },
    { en: [-497.4, -390.4], ocupa: [10.2, 6.4], muro: 'sillar', plantas: ['GG.', '...'], tejado: 'hastial', marco: 0x6a3b2a },
    { en: [-502.4, -397.7], color: BLANCO, plantas: ['v.v', 'v.v'], tejado: 'cuatro' },
    { en: [-515.3, -406.8], muro: 'sillar', plantas: ['v.pv', 'v.vv'], tejado: 'dos', marco: ROJIZO },
    { en: [-525.8, -394], color: 0xb9cfa6, bajo: 'piedra', plantas: ['v.pv', 'gB.v'], tejado: 'cuatro', galeria: 0xa9c69a },
    { en: [-582.8, -353.4], muro: 'sillar', color: 0xe4e4de, plantas: ['v.pv', 'vv.v'], tejado: 'dos', marco: 0xa5602e },
    { en: [-591.9, -341.4], color: BLANCO, bajo: 'piedra', plantas: ['pG.', 'B.v', '.g.'], tejado: 'hastial', marco: 0x6d4a33, galeria: 0xb9b2a4 },
    // las casas de la cuesta, por encima del cruce
    { en: [-619, -335.7], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos' },
    { en: [-638.9, -316.4], muro: 'piedra', plantas: ['vp.', 'gBv'], tejado: 'dos', galeria: ROJIZO },
    { en: [-656, -299.4], color: BLANCO, plantas: ['vp.G.', 'gBvBg'], tejado: 'dos', galeria: 0xdfe4e6 },
    { en: [-666.2, -291.5], color: TOSTADO, plantas: ['v.p', 'vbv'], tejado: 'dos' },
    // izquierda
    { en: [-262.2, -412.8], color: 0xf0ece2, plantas: ['vv.pvv'], altura: 3.1, tejado: 'cuatro' },
    { en: [-266.3, -438.7], color: CREMA, plantas: ['G.'], altura: 2.9, tejado: 'dos' },
    { en: [-293, -421.1], color: CREMA, plantas: ['.G'], altura: 3.6, tejado: 'hastial' },
    { en: [-312.1, -412.2], color: 0xf4f2ec, plantas: ['vG.p', 'v.vv'], tejado: 'cuatro', marco: 0x9a8f80 },
    { en: [-347.5, -404.8], color: TOSTADO, plantas: ['v.p', 'v.v'], tejado: 'dos' },
    { en: [-421.7, -367.8], color: CREMA, plantas: ['v.p'], altura: 3, tejado: 'dos', marco: ROJIZO },
    { en: [-500.2, -354.7], color: 0xd9c49c, plantas: ['eep'], altura: 2.7, tejado: 'cuatro', marco: CASTANO }, // el quiosco de la carretera
    { en: [-516.9, -334], color: TOSTADO, plantas: ['vp'], altura: 2.6, tejado: 'dos' },
  ],
  firmes: [
    [2215, 2318, 3.4, 6.2, 'cemento'], [2318, 2368, 3.4, 7.6, 'cemento'], [2368, 2392, 3.4, 8.7, 'cemento'], [2392, 2430, 3.4, 9.3, 'cemento'], [2430, 2466, 3.4, 7.4, 'cemento'], [2466, 2482, 3.4, 6.8, 'cemento'], [2482, 2552, 3.4, 7.4, 'cemento'], [2552, 2590, 3.4, 7.7, 'cemento'],
    [2276, 2283, 6.2, 14, 'cemento'], [2252, 2258, -14, -3.4, 'cemento'], [2480, 2499, -13.4, -3.4, 'cemento'], [2574, 2584, -7, -3.4, 'cemento'],
  ],
  calles: [{ ancho: 3.8, por: [[2394, -3.6], [2399, -9], [2403, -18], [2402, -30], [2396, -38]] }],
  cierres: [
    // derecha
    [2284, 2316, 7.4, 1.1, 'blanca'], [2316, 2339, 6.4, .6, 'sillar', 'reja'], [2391, 2395, 10.5, 1, 'reja'], [2444, 2458, 10.6, .9, 'nada', 'seto'],
    [2481, 2488.5, 8.6, 1.5, 'verde'], [2489, 2496, 8.6, 1.9, 'bloque'], [2496.5, 2502, 8.6, 1.5, 'cancela'], [2502.5, 2508, 8.4, 1, 'seca', 'reja'], [2546, 2568, 7.9, 1.1, 'bloque', 'brezo'],
    // izquierda
    [2218, 2234, -8.6, .9, 'bloque', 'verde'], [2234, 2249, -8.6, .9, 'bloque', 'seto'], [2452, 2472, -8.4, .5, 'seca'], [2506, 2534, -7.6, .9, 'madera'], [2536, 2548, -7.6, .9, 'nada', 'seto'], [2586, 2598, -7.4, .9, 'madera'],
  ],
  pilares: [[2316, 6.4, 1.5], [2324, 6.4, 1.5], [2332, 6.4, 1.5], [2339.4, 6.4, 1.5], [2496.2, 8.6, 1.9], [2502.2, 8.6, 1.9]],
  arboles: [
    ['nogal', 2224, 10, .95], ['nogal', 2271, 9.4, .85], ['nogal', 2288, 10.5, .75], ['nogal', 2296, 11, .7], ['nogal', 2311, 9.8, .85], ['ciruelo', 2343, 6.6, .55], ['nogal', 2390, 15, .8], ['nogal', 2412, 23, .8], ['parra', 2433, 8, 1], ['parra', 2438.5, 8, 1], ['conifera', 2426.6, 8.8, .32],
    ['nogal', 2516, 11, 1.15], ['nogal', 2526, 10.5, 1.3], ['nogal', 2536, 12, 1.2], ['nogal', 2543, 14, 1],
    ['nogal', 2261, -9.5, .7], ['nogal', 2279, -10, .85], ['nogal', 2284, -14, .85], ['nogal', 2306, -12, .9], ['nogal', 2316, -14, .85],
    ['nogal', 2334, -11, .95], ['nogal', 2342, -13, .9], ['nogal', 2352, -9, .8], ['nogal', 2358, -7.6, .95], ['ciruelo', 2369, -9, .9], ['nogal', 2380, -10, .8], ['conifera', 2392, -10.5, .5],
    ['nogal', 2409, -8.4, .95], ['nogal', 2418, -7.6, .95], ['nogal', 2428, -8, 1], ['conifera', 2437, -8.4, .6], ['ciruelo', 2443, -9.5, .8], ['chopo', 2461, -15, .6], ['conifera', 2458, -10.4, .35], ['ciruelo', 2476.5, -9.4, 1],
    ['platano', 2502, -11, .8], ['platano', 2512, -13, .8], ['platano', 2524, -11.5, .95], ['chopo', 2532, -14, .7], ['platano', 2541, -12, .95], ['platano', 2556, -14, .85], ['platano', 2566, -13, .85], ['nogal', 2560, -7.4, .6], ['platano', 2590, -13, .9], ['platano', 2603, -13, .9],
    ...[[2230, -10.4], [2448, -7.6], [2466, -10], [2583, -8.6], [2588, -9.2], [2511, 9], [2547, 11], [2391.5, 12.5], [2447, 13]].map(([s, l], i) => ['zarza', s, l, .8 + (i * .37 % 1) * .5]),
  ],
  postes: [[2246, -7.4, true], [2282, -7.4], [2322, -7.6, true], [2362, -9.6], [2388, -8, true], [2432, -6.8], [2478, -6.4, true], [2504, -6.4], [2535, -6.2, true], [2572, -6.4, true], [2600, -8.4]],
  contenedores: [[2453, 6.6], [2500.6, -6], [2502.4, -6]],
  coches: [[2494, -6.2, 8, 0x26343f], [2465, 5.6, 0, 0x2b4a55], [2510, 6, 0, 0x8d1f24], [2447.5, 16.5, 90, 0xdfe2e2], [2371, -13, 70, 0x9aa1a6]],
  sombrillas: [[2483, -8.4], [2487, -7.6], [2486, -11], [2490, -10.6]],
  macetas: [[2481, -6.4], [2488, -5.4], [2347, 7.2], [2365, 7.4]],
  senales: [[2388, 4.9, '30'], [2452, 5, 'peligro'], [2470, 4.9, '20'], [2498, 4.9, 'paso'], [2498, -4.7, 'paso']],
  marcas: [[2499, 2502.5, 'cebra'], [2545, 2551, 'ovalo-']],
};

// Aquí las casas pisan la carretera por los dos lados
export const BARRIO_VIEJO = {
  nombre: 'Barrio viejo', ruta: 'lomba', tramo: [2700, 3030], despeje: 17, camaraIzquierda: [2848, 3004],
  edificios: [
    // derecha
    { en: [-725.8, -173.7], muro: 'piedra', plantas: ['vp.v', 'v.vv'], tejado: 'dos' },
    { en: [-738.4, -173.1], muro: 'piedra', plantas: ['.pv', 'v.v'], tejado: 'dos' },
    { en: [-751.3, -166], muro: 'piedra', plantas: ['Gp.', 'CCC'], tejado: 'dos', madera: ROJIZO },
    { en: [-748.7, -145.8], muro: 'piedra', plantas: ['v.p', 'g.v'], tejado: 'cuatro', galeria: 0xeef0ee },
    { en: [-753.2, -137], muro: 'sillar', color: 0xb9b5ac, plantas: ['vv.p', 'vv.g'], tejado: 'dos', galeria: 0xa9c8dc, marco: 0x7fae9f },
    { en: [-763, -157.6], ocupa: [8.4, 5.4], muro: 'piedra', plantas: ['.p.v', 'v..v'], tejado: 'dos' },
    { en: [-770.3, -141.7], muro: 'piedra', plantas: ['.p'], altura: 2.6, tejado: 'dos' },
    { en: [-772.7, -120.5], muro: 'piedra', plantas: ['..p.'], altura: 2.8, tejado: 'dos' },
    { en: [-793.2, -132.8], muro: 'piedra', plantas: ['p.v', 'v.v'], tejado: 'dos' },
    { en: [-800.8, -116], muro: 'piedra', plantas: ['vp', 'g.'], tejado: 'dos', galeria: 0x5a2f26 },
    { en: [-808, -114.3], ocupa: [8, 12], muro: 'piedra', plantas: ['vG', 'v.'], tejado: 'dos' },
    { en: [-867, -57.7], muro: 'piedra', plantas: ['pGv', 'vbv'], tejado: 'dos', marco: 0x2f6b45 },
    { en: [-862.5, -47.1], muro: 'piedra', plantas: ['pv', 'vv'], tejado: 'hastial', marco: 0x8a4a3a },
    { en: [-869.4, -45.1], muro: 'piedra', plantas: ['v.', 'CC'], tejado: 'dos', madera: ROJIZO },
    { en: [-885.2, -48.1], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos' },
    // izquierda
    { en: [-643.6, -175.2], color: CREMA, plantas: ['vp.', 'v.v'], tejado: 'cuatro' },
    { en: [-710.8, -128.3], muro: 'piedra', plantas: ['v.p.', 'v..v'], tejado: 'dos' },
    { en: [-727, -129.7], color: BLANCO, plantas: ['G'], altura: 2.7, tejado: 'dos' },
    { s: 2842, lat: -5, ancho: 11, fondo: 7.4, muro: 'sillar', color: 0xcfc6b8, plantas: ['.p.v', 'v.vv'], tejado: 'dos', marco: 0x6a4a34 },
    { en: [-742.2, -108.6], muro: 'piedra', plantas: ['.p', 'C.'], tejado: 'dos', madera: 0x4a3a30 },
    { en: [-759.4, -105.3], muro: 'piedra', plantas: ['vG'], altura: 2.8, tejado: 'dos', marco: 0x9a5a3a },
    { en: [-764.6, -102.2], muro: 'piedra', plantas: ['G.'], altura: 2.8, tejado: 'dos' },
    { s: 2898, lat: -5, ancho: 11, fondo: 6, muro: 'piedra', plantas: ['v.p.'], altura: 3.2, tejado: 'dos' },
    { en: [-858.6, -19.1], muro: 'piedra', plantas: ['.p'], altura: 2.4, tejado: 'dos' },
  ],
  firmes: [[2788, 2803, 3.4, 5.2, 'cemento'], [2848, 2859, 3.4, 13.5, 'cemento'], [2856, 2873, -5.8, -3.4, 'cemento'], [2886, 2893, 3.4, 11.5, 'cemento'], [2963, 2980, 3.4, 15.5, 'cemento']],
  calles: [{ ancho: 4, por: [[2806, 3.6], [2810, 9], [2814, 15], [2817, 20.5]] }, { ancho: 3, por: [[2738, -3.6], [2743, -9], [2749, -17], [2752, -26]] }],
  cierres: [
    // derecha
    [2738, 2764, 6.4, .8, 'seca', 'reja'], [2766, 2794, 5.8, 1, 'seca', 'reja'], [2794.5, 2799, 5.8, 1.6, 'cancela'], [2824, 2831, 5.4, 1, 'piedra', 'reja'], [2876, 2886, 5.6, 1, 'seca', 'malla'], [2912, 2962, 5.6, 1.1, 'seca'], [2997, 3012, 5.8, 1.3, 'seca'],
    // izquierda
    [2756, 2778, -5.4, 1, 'seca'], [2778, 2795, -5.2, .9, 'seca', 'brezo'], [2795.5, 2799, -5.2, 1.6, 'reja'], [2799.5, 2820, -5.2, 1.2, 'seca'], [2820.5, 2826, -5.2, 1.4, 'madera'], [2826.5, 2835.5, -5.2, .8, 'seca', 'reja'],
    [2876, 2887, -5.2, 1.1, 'seca'], [2887.5, 2891.5, -5.2, 1.7, 'cancela'], [2906, 2930, -5.6, 1, 'seca'], [2950, 2982, -4.9, 1.1, 'piedra'], [2982.4, 2984.4, -4.9, 1.1, 'reja'], [2984.8, 3010, -4.9, 1.1, 'piedra'],
  ],
  pilares: [[2794.2, 5.8, 1.8], [2799.4, 5.8, 1.8], [2795.2, -5.2, 1.8], [2799.3, -5.2, 1.8], [2820.2, -5.2, 1.7], [2826.3, -5.2, 1.7], [2887.2, -5.2, 1.7], [2891.8, -5.2, 1.7]],
  arboles: [
    ['nogal', 2718, -9, .95], ['nogal', 2728, -8.6, .9], ['nogal', 2733, 9, 1.1], ['nogal', 2745, 9.4, 1.15], ['nogal', 2757, 10, .95], ['nogal', 2772, 9.6, .8], ['nogal', 2784, 8.8, 1],
    ['nogal', 2763, -9, .7], ['nogal', 2772, -9.6, .75], ['nogal', 2781, -8.4, .8], ['nogal', 2789, -8.6, .8], ['nogal', 2808, -8.8, .7], ['nogal', 2818, -10.6, .6], ['parra', 2801.5, -5.8, .9],
    ['nogal', 2857, -11, .75], ['nogal', 2857, 12.6, 1.1], ['nogal', 2883, -10, 1], ['nogal', 2879, -14, .9], ['nogal', 2882, 11, .7], ['nogal', 2878, 14, .7], ['nogal', 2916, 9, .8], ['nogal', 2930, 9.6, .9],
    ['nogal', 2940, -8.6, .95], ['nogal', 2954, -9, .95], ['nogal', 2966, -8.6, 1], ['nogal', 2978, -9.4, 1.05], ['nogal', 2988, -9, .95], ['nogal', 3006, -8.4, 1], ['nogal', 3017, -8.6, 1],
    ...[[2747, -13], [2836, 7.4], [2862, 4.9], [2918, 7.6], [2925, 7.8], [2938, 7.5], [2948, 7.7], [2912, -7.8], [2922, -8], [3015, 8]].map(([s, l], i) => ['zarza', s, l, .7 + (i * .37 % 1) * .5]),
  ],
  postes: [[2752, -5.2], [2801, -4.7, true], [2856, -4.8], [2884, 4.9, true], [2905, -4.8], [2934, 4.9], [2968, 4.9, true], [3010, 4.9]],
  coches: [[2973, 8.6, 60, 0xe9ebea], [2889.5, 8.5, 80, 0x23262b]],
  macetas: [[2992, 6.4]],
  senales: [[2736, 4.9, 'peligro']],
};
