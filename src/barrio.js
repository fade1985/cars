// Barrio de Lomba: las casas a lo largo de la carretera hasta el cruce de la ZA-L-2694 y, pasado este, el núcleo viejo. Mismo formato que elpuente.js y sanmiguel.js.
const CREMA = 0xe6dcc6, BLANCO = 0xebe8df, TOSTADO = 0xe9cba6, ROJIZO = 0x7a3a2a, CASTANO = 0x6a4a34;
// Juntas de sillería, sin pasar por delante de los huecos: [u0, u1, y0, y1]
const juntas = (n, huecos) => Array.from({ length: n }, (_, i) => .45 + i * .48).flatMap(y => { const t = []; let u = 0; for (const [a, b] of huecos.filter(h => y > h[2] && y < h[3]).sort((p, q) => p[0] - q[0])) { if (a > u) t.push([u, a]); u = Math.max(u, b); } if (u < 1) t.push([u, 1]); return t.map(([a, b]) => ['banda', a, b, y, .03, 0xc3c0b8, .012]); });
export const BARRIO = {
  nombre: 'Barrio', ruta: 'lomba', tramo: [2215, 2665], despeje: 17, camaraIzquierda: [2312, 2596],
  edificios: [
    // ---- derecha. La casa grande de sillares claros, a cuatro aguas y con buhardilla, su ala de la galería y el garaje bajo de delante
    { techo: [-365.6, -437.5, -352.6, -440.4, 10.9], alero: [979.12, 979.03], cumbre: [982.33, 5.5, 6.3, 6.4], vuelo: .6, color: 0xdcd9d2, madera: 0x5b6470, bloque: 'galeria', chimeneas: [[-366.2, -443.5, .8, .7, 982.4, 0x8a5a44, 'ladrillo']], hueco: { m: 0x8a3f2a, r: 0xe9dcc0, ra: .16 }, caras: {
      0: [...juntas(14, [[.07, .25, 0, 2.7], [.42, .58, 1.3, 3.05], [.1, .22, 3.8, 6.5], [.42, .58, 4.6, 6.45], [.69, .97, 4.3, 7]]), ['b', .16, 4, 1.2, 2.3, { b: .01, d: .1, p: .8, pc: 0x9a4a34 }], ['caja', .15, 3.75, 0, 3.6, .18, 1.05, 0xe4dccb], ['balaustrada', .02, .28, 3.93, 0xe9e0cc, 1], ['v', .5, 4.8, 1.5, 1.45, { p: .9, pc: 0x9a4a34 }], ['v', .83, 4.5, 3.1, 2.3, { h: 4, p: .6, pc: 0x9a4a34 }], ['p', .16, null, 2.1, 2.5, { c: 0x4a3a30, vidrio: .7 }], ['v', .5, 1.5, 1.4, 1.35, { reja: 0x2c3036, p: .5, pc: 0x9a4a34 }], ['bajante', .01, 0x4a4f54], ['bajante', .99, 0x4a4f54]],
      1: [['v', .3, 4.6, 1.3, 1.3], ['v', .7, 4.6, 1.3, 1.3], ['v', .3, 1.4, 1.3, 1.2], ['v', .7, 1.4, 1.3, 1.2]], 2: [['v', .25, 4.6, 1.3, 1.3], ['v', .7, 4.6, 1.3, 1.3], ['v', .5, 1.4, 1.3, 1.2]], 3: [['v', .6, 4.9, 1, 1]] } },
    { techo: [-361.3, -443, -358.4, -443.7, 3.4], alero: [982.3, 982.2], cumbre: [982.75, 1.7, 1.2, 1.2], vuelo: .25, color: 0xe3ddd0, bloque: 'galeria', choque: [-359.9, -445, 2, 2, 0], hueco: { m: 0x8a3f2a }, caras: { 0: [['v', .5, -.85, 1.7, .6, { h: 3 }]] } },
    { techo: [-370.7, -437.6, -365.8, -438.7, 8.9], alero: [978.56, 978.48], cumbre: [980.21, 4.1, 1.2, 0], vuelo: [.35, 0, .3, .2], color: 0xe8e2d4, madera: 0x5b6470, bloque: 'galeria', hueco: { m: 0x9a5236 }, caras: { 0: [['v', .5, 3.6, 4, 2.1, { h: 5, t: .7 }]], 2: [['v', .5, 4, 1.2, 1.2]], 3: [['v', .2, 3.6, 1.8, 2.1, { h: 2 }]] } },
    { techo: [-370.3, -434, -364, -435.4, 2.6], alero: [974.42, 975.1], cumbre: [975.12, 2.55, 0, 2.4], vuelo: [.3, .25, 0, .2], color: 0xe9e2d2, madera: 0x5b6470, bloque: 'galeria', caras: { 0: [['g', .44, null, 2.9, 2.2, { c: 0x7c868c }]] } },
    { techo: [-372.7, -447.1, -366.6, -448.4, 2.9], alero: [975.25, 974.67], cumbre: [975.27, .05, 0, 0], vuelo: [0, .2, .2, .2], color: 0xe3ddd0, bloque: 'galeria', caras: { 2: [['v', .5, 1, 1, .9]] } },
    // las dos casas pegadas: la blanca de la verja y la tostada del tejadillo
    { techo: [-382.2, -433.74, -370.9, -436.3, 8.2], alero: [977.38, 977.37], cumbre: [979.58, 4.4, 0, 0], vuelo: [.45, 0, .4, .1], color: 0xf1efe9, madera: 0x6a4a34, canes: 0x6a4a34, bloque: 'verja', hueco: { m: BLANCO, r: 0xa9aaa8, ra: .2 }, caras: {
      0: [['v', .14, 3.75, 1.2, 1.2, { p: .6 }], ['v', .46, 3.65, 1.9, 1.4, { h: 3, p: .7 }], ['v', .76, 3.8, 1.2, 1.25, { p: .6 }], ['g', .145, null, 2.9, 2.3, { c: 0x8a4527 }], ['v', .4, 1.2, .9, 1.2], ['p', .59, null, 1.3, 2.3, { c: 0x6d757b, vidrio: .6 }], ['v', .78, 1.2, 1.3, 1.2], ['bajante', .01, 0x3a2f2a]], 2: [['v', .25, 3.8, 1, 1.1], ['v', .7, 3.8, 1, 1.1]] } },
    { techo: [-393.4, -431.2, -382.2, -433.74, 8.2], alero: [977.3, 977.29], cumbre: [979.5, 4.4, 3.3, 0], vuelo: [.45, 0, .4, .4], color: 0xf0d8bc, esquinas: 0xd6cfc0, madera: 0x6a4a34, canes: 0x6a4a34, bloque: 'verja', hueco: { m: 0x4a3a30, r: 0xe6e0d4, ra: .17 }, caras: {
      0: [['v', .24, 4, .9, 1.15], ['v', .54, 3.45, 2.3, 1.8, { h: 2, p: 1, pc: 0xa98a66 }], ['v', .885, 4.1, .9, 1.1, { p: .6, pc: 0xd9d2c2 }], ['v', .175, 1.35, .8, 1.3, { reja: 0x2c3036 }], ['p', .36, .25, .9, 2.1, { c: 0x4a3a30 }], ['tejadillo', .33, 2.9, 2.4, 1, 'lisa', 0x4a4e56], ['caja', .36, 0, 0, 1.3, .25, .6, 0xd6cfc0], ['v', .62, 1.3, 2.3, 1.35, { h: 3, reja: 0x2c3036 }], ['v', .91, 1.25, .8, 1.5, { reja: 0x2c3036 }], ['bajante', .985, 0x3a2f2a], ['zocalo', .4, 0xcdbda6, .04]],
      3: [['b', .35, 3.4, 1, 2, {}], ['v', .7, 1.3, 1, 1.2]], 2: [['v', .3, 4, 1, 1.1], ['v', .7, 4, 1, 1.1]] } },
    { techo: [-395.3, -440.3, -378.3, -443, 3.5], alero: [974.55, 973.87], cumbre: [974.57, .05, 0, 0], vuelo: [0, .2, .2, .2], color: 0xc9c0ae, cubre: 'lisa', ctinte: 0xa9a59b, bloque: 'verja', caras: { 3: [['p', .5, null, .9, 1.9, { c: 0x6a5a48 }]] } },
    // la de mampostería con balcones, su garaje de un agua y la cuadra de detrás
    { techo: [-413.1, -425.4, -399.9, -428.7, 11.1], alero: [977.34, 977.45], cumbre: [980.83, 5.6, 6.5, 6.5], vuelo: .75, muro: 'piedra', color: 0xfff6e2, esquinas: 0xe3dccd, madera: 0x7a4327, canes: 0x7a4327, bloque: 'balcones', hueco: { m: 0x4a2f22, r: 0xe6e0d2, ra: .22 }, caras: {
      0: [['b', .165, 3.3, 1.05, 2, { b: 1.3, d: .2, losa: 0xd9d2c2, p: .5, pc: 0x6a4a3a }], ['b', .52, 3.35, 2.2, 1.95, { b: 3.6, d: .85, losa: 0x5b6068, p: 1, pc: 0x6a4a3a }], ['b', .82, 3.3, 1.1, 2.1, { b: 1.4, d: .2, losa: 0xd9d2c2, p: .5, pc: 0x6a4a3a }], ['v', .165, 1.3, .95, 1.2, { reja: 0x2c3036 }], ['v', .37, 1.3, .95, 1.2, { reja: 0x2c3036 }], ['p', .6, null, 1.1, 2.35, { c: 0x5b6470 }], ['v', .83, 1.25, 1.2, 1.35, { reja: 0x2c3036, p: 1, pc: 0x8a4a34 }], ['bajante', .99, 0x2b2d30]],
      3: [['v', .25, 3.6, 1, 1.5], ['v', .5, 3.6, 1, 1.5], ['v', .78, 3.6, 1, 1.5], ['v', .7, 1.3, .9, 1.2], ['g', .25, null, 2.4, 2.2, { c: 0x8a5a34 }]], 1: [['v', .7, 3.6, 1, 1.4]], 2: [['v', .25, 3.6, 1, 1.3], ['v', .7, 3.6, 1, 1.3]] } },
    { techo: [-401.5, -439.5, -399.3, -429.7, 4], alero: [974.8, 973.56], cumbre: [974.82, .05, 0, 0], vuelo: [0, .35, .3, .2], muro: 'piedra', color: 0xf0e2c8, madera: 0x7a4327, bloque: 'balcones', hueco: { r: 0xd9d2c2, ra: .2 }, caras: { 1: [['g', .45, null, 1.95, 2, { c: 0xb08a58 }]] } },
    { techo: [-415.3, -436.9, -401.6, -440.8, 6], alero: [975.25, 975.35], cumbre: [976.78, 3, 0, 0], vuelo: .3, muro: 'piedra', color: 0xf0e2c8, madera: 0x6a4a34, caras: { 0: [['v', .8, 1.2, .8, .8]], 3: [['g', .5, null, 2.2, 2.2, { c: 0x4f6f8c }]] } },
    // la cuadra baja de los portones grises
    { techo: [-437.8, -419.7, -423.9, -423.5, 8.4], alero: [973.85, 973.8], cumbre: [975.82, 4.3, 0, 0], vuelo: [.3, .25, .3, .25], muro: 'piedra', color: 0xd9b99a, esquinas: 0xd6cfc0, madera: 0x6a4a34, hueco: { r: 0xcfc7b6, ra: .2 }, caras: { 0: [['p', .235, null, .9, 2.1, { c: 0x7d8488 }], ['g', .48, null, 3, 2.2, { c: 0xb4b9ba }], ['p', .73, null, .9, 2.1, { c: 0x7d8488 }]] } },
    // el corral del emparrado: la casa sin enfoscar al fondo, el cobertizo de losa y el anejo
    { techo: [-448.7, -432.6, -462.1, -427.4, 8.2], alero: [976.36, 976.45], cumbre: [978.22, 4.6, 3.1, 1.9], vuelo: .4, color: 0xb5a68e, bloque: 'corral', chimeneas: [[-452, -426.5, .45, .45, 979.1]], hueco: { m: 0x6a4a34 }, caras: { 2: [['pano', .74, 1, null, 99, 'piedra', 0xd9c4a4], ['v', .22, 3, 1.1, 1.1], ['v', .55, 2.9, 1.5, 1.2, { m: BLANCO, h: 2 }], ['p', .4, null, 1, 2, { c: 0x6a4a34 }]], 0: [['v', .3, 3, 1, 1], ['v', .7, 3, 1, 1]], 3: [['v', .5, 3, 1, 1]] } },
    { techo: [-453.6, -422.2, -459.4, -420, 7.8], alero: [976.2, 973.61], cumbre: [976.22, .05, 0, 0], vuelo: [0, .25, .35, .25], muro: 'piedra', color: 0xd9b99a, madera: 0x5b4634, bloque: 'corral', caras: { 2: [['g', .7, null, 1.6, 1.8, { c: 0x3a322a }]], 3: [['porche', .2, .8, null, 1.9, 2, 'piedra', 0x9a8a74]] } },
    { techo: [-458.7, -429.3, -451.7, -432, 3], alero: [975.13, 974.13], cumbre: [975.15, .05, 0, 0], vuelo: [0, .2, .2, .2], color: 0xb5a68e, bloque: 'corral' },
    // la clara de las esquinas de sillar, tras la parra, con sus dos cuerpos viejos detrás
    { techo: [-467.8, -404.6, -456.5, -410.2, 7.1], alero: [976.3, 976.6], cumbre: [978.5, 4, 3.9, 0], vuelo: [.35, .1, .3, .35], color: 0xe9e0c4, esquinas: 0x8f8a80, bloque: 'parra', hueco: { m: BLANCO, r: 0xf1eee6, ra: .1 }, caras: {
      0: [['v', .16, 3.55, 1.15, 1.2, { p: .8, pc: BLANCO }], ['v', .38, 3.55, 1.15, 1.2, { p: .8, pc: BLANCO }], ['v', .62, 3.55, 1.15, 1.2, { p: .8, pc: BLANCO }], ['v', .86, 3.55, 1.15, 1.2, { p: .8, pc: BLANCO }], ['v', .16, 1.2, 1, 1.1], ['p', .4, null, 1, 2.1, { c: 0x6a4a34 }], ['v', .64, 1.2, .9, 1], ['p', .87, null, .95, 2.1, { c: 0xdfe4ea, vidrio: .5 }], ['zocalo', .5, 0xb5a68e, .04]], 1: [['pano', 0, 1, null, 99, 'laja', 0xe0d0b8]], 3: [['v', .5, 3.5, 1, 1.1]] } },
    { techo: [-472.7, -415.9, -471.2, -412.3, 12.6], alero: [974.15, 974.2], cumbre: [975.56, 3.5, 0, 0], vuelo: .1, muro: 'piedra', color: 0xd9c4a4, bloque: 'parra' },
    { techo: [-473.9, -416.9, -461.5, -422, 6.1], alero: [976.31, 975.93], cumbre: [977.47, 2.5, 0, 0], vuelo: .3, muro: 'piedra', color: 0xe6d6b8, bloque: 'parra', caras: { 0: [['v', .2, -1.3, .8, .9]], 1: [['p', .5, null, 1, 2, { c: 0x6a4a34 }]], 2: [['v', .3, 3, .9, .9], ['v', .7, 3, .9, .9]] } },
    // ---- izquierda. La casa baja del porche con balaustrada, al fondo de su finca
    { techo: [-255.2, -419.2, -271.3, -416.4, 14.5], alero: [975.41, 975.35], cumbre: [977.82, 5.8, 5.9, 5.7], vuelo: .5, color: 0xf0ece2, madera: 0xd9d4c8, hueco: { m: 0x6a3b2a, r: 0xd9cdb8, ra: .12 }, caras: {
      0: [['porche', .08, .92, .35, -.25, 2.2, 'revoco', 0xe4dccb, 0xd9d4c8], ...[.08, .25, .42, .58, .75, .92].map(u => ['caja', u, .35, -.15, .26, 2.75, .26, 0xf1eee4]), ['balaustrada', .09, .41, .38, 0xf1eee4, -.1], ['balaustrada', .59, .91, .38, 0xf1eee4, -.1], ['caja', .5, 0, .3, 2.4, .2, .8, 0xd9d2c2]], 1: [.25, .5, .75].map(u => ['v', u, 1.1, 1.3, 1.2]), 3: [.25, .5, .75].map(u => ['v', u, 1.1, 1.3, 1.2]), 2: [['v', .3, 1.1, 1.3, 1.2], ['v', .7, 1.1, 1.3, 1.2]] } },
    { techo: [-263.8, -442.2, -270.2, -440.2, 5.2], alero: [974.5, 974.3], cumbre: [974.52, .05, 0, 0], vuelo: .15, color: 0xe6e1d4, cubre: 'lisa', ctinte: 0xc9c9c4, caras: { 3: [['p', .5, null, 1, 1.9, { c: 0x8d9194 }]] } }, // el cuarto blanco junto a la tapia
    // la cochera blanca de la uralita, con los dos cobertizos rojos detrás
    { techo: [-291.4, -432.5, -298.7, -429.8, 6.6], alero: [975.36, 977.26], cumbre: [977.28, 6.55, 0, 0], vuelo: [.35, .1, 0, .15], color: 0xeee9dc, cubre: 'lisa', ctinte: 0xa3a6a4, madera: 0x8d9194, bloque: 'cochera', caras: { 0: [...Array.from({ length: 8 }, (_, i) => ['banda', 0, 1, .35 + i * .38, .03, 0xd2ccbe, .012]), ['g', .37, null, 2.4, 2.6, { c: 0x5f625f }]], 1: [['muro', 'lama', 0x9c4a40]], 3: [['v', .5, 1.4, .9, .7]] } },
    { techo: [-288.3, -425.2, -295.8, -422.3, 4.8], alero: [975.16, 974.16], cumbre: [975.18, .05, 0, 0], vuelo: .1, muro: 'lama', color: 0x9c4a40, cubre: 'lisa', ctinte: 0x9a5a50, bloque: 'cochera', caras: { 3: [['g', .5, null, 2.4, 2.1, { c: 0x6a3a34 }]] } },
    { techo: [-286.6, -419.2, -294.3, -416.7, 6.6], alero: [974.56, 973.74], cumbre: [974.58, .05, 0, 0], vuelo: .1, muro: 'lama', color: 0x9c4a40, cubre: 'lisa', ctinte: 0x9a5a50, bloque: 'cochera', caras: { 3: [['g', .5, null, 2.6, 1.9, { c: 0x6a3a34 }]] } },
    { techo: [-297, -387.9, -305, -384.5, 7], alero: [973.7, 973.33], cumbre: [975.19, 3.5, 2.6, 2.6], vuelo: .3, color: 0xd9cfb8, caras: { 0: [['g', .5, null, 2.4, 2.1, { c: 0x6a5a48 }]] } },
    // la de ladrillo sobre piedra, con el porche hacia la carretera
    { techo: [-303.8, -406.9, -309.1, -421, 10.5], alero: [976.94, 976.88], cumbre: [979.35, 5.2, 4.9, 5.1], vuelo: .6, muro: 'ladrillo', color: 0xc07a60, madera: 0x4a3428, canes: 0x4a3428, chimeneas: [[-311, -408.5, .6, .6, 980.1, 0x3a3a3c, 'revoco']], hueco: { m: 0x4a3428, r: 0xb8755c, ra: .1 }, caras: {
      0: [['pano', 0, 1, null, 2.7, 'piedra', 0xe6d6ba], ...[.15, .4, .65, .88].map(u => ['v', u, 3.6, 1.3, 1.2]), ['v', .3, 1.1, 1.2, 1.1], ['v', .7, 1.1, 1.2, 1.1]],
      1: [['pano', 0, 1, null, 2.7, 'piedra', 0xe6d6ba], ['porche', .06, .94, null, 2.5, 2.4, 'piedra', 0xcdbd9f, 0x4a3428], ['caja', .5, 0, -.25, .45, 2.5, .45, 0xe6d6ba, 'piedra'], ['porche', .06, .94, 2.75, -.3, 1.5, 'ladrillo', 0xb06a52, 0x4a3428], ['baranda', .06, .94, 2.8, 0x4a3428, 1], ['caja', .5, 2.75, -.1, .16, 2.3, .16, 0x4a3428]],
      2: [['pano', 0, 1, null, 2.7, 'piedra', 0xe6d6ba], ...[.14, .4, .66, .88].map(u => ['v', u, 3.6, 1.4, 1.2, { p: .4, pc: 0xc9a98a }]), ['v', .3, 1.1, 1.2, 1.1], ['v', .7, 1.1, 1.2, 1.1]], 3: [['v', .3, 3.6, 1.2, 1.2], ['v', .7, 3.6, 1.2, 1.2]] } },
    // la blanca de las esquinas de piedra
    { techo: [-344.7, -413, -356.7, -408.1, 9.9], alero: [976.87, 976.83], cumbre: [978.95, 5, 4.2, 4.2], vuelo: .5, color: 0xf4f3ef, esquinas: 0xb3a488, madera: 0x4a4238, chimeneas: [[-355.3, -403.5, .55, .55, 979.6, 0x3a3a3c, 'revoco']], hueco: { m: 0x6a3b2a, r: 0xc2b294, ra: .14 }, caras: {
      0: [['v', .25, 3.8, 1, 1.2], ['b', .53, 3.3, 1.1, 2, { b: 2, d: .6 }], ['v', .8, 3.8, 1, 1.2], ['g', .27, null, 2.7, 2.4, { c: 0x6a3b2a }], ['p', .575, null, 1.1, 2.4, { c: 0x6a3b2a }], ['v', .82, 1.1, 1.3, 1.5, { h: 2 }], ['zocalo', .45, 0xaeb6bd, .04]], 1: [['v', .3, 3.8, 1, 1.2], ['v', .7, 3.8, 1, 1.2], ['v', .5, 1.1, 1, 1.2]], 2: [['v', .3, 3.8, 1, 1.2], ['v', .7, 3.8, 1, 1.2]], 3: [['v', .3, 3.8, 1, 1.2], ['v', .7, 3.8, 1, 1.2], ['v', .5, 1.1, 1, 1.2]] } },
    // al fondo de la calle que baja: la clara del zócalo rojo y la casa vieja alargada
    { techo: [-413.4, -369.2, -424.7, -373.6, 9.6], alero: [975.16, 975.16], cumbre: [977.33, 4.9, 0, 4.5], vuelo: .45, color: 0xefe6cf, esquinas: 0xb3a488, bloque: 'bajada', hueco: { m: 0x8a3a2c, r: 0xe0bd6a, ra: .12 }, caras: {
      0: [['v', .22, 3.6, .95, 1.15], ['v', .7, 3.6, .95, 1.15], ['v', .7, 1.1, .95, 1.15], ['zocalo', .7, 0x8a3a34, .04]], 1: [['b', .5, 3.3, 1.1, 2, { b: 2, d: .6 }], ['v', .2, 3.6, 1, 1.2], ['v', .8, 3.6, 1, 1.2], ['p', .5, null, 1.1, 2.2, { c: 0x8a3a2c }], ['v', .2, 1.1, 1, 1.2], ['v', .8, 1.1, 1, 1.2], ['zocalo', .7, 0x8a3a34, .04]], 2: [['v', .3, 3.6, 1, 1.2], ['v', .7, 3.6, 1, 1.2], ['zocalo', .7, 0x8a3a34, .04]] } },
    { techo: [-410, -359, -407.5, -366.2, 5.5], alero: [971.67, 971.67], cumbre: [971.7, 2.7, 0, 0], vuelo: .1, color: 0xe0d6c0, cubre: 'lisa', ctinte: 0xcbb79c, bloque: 'bajada' },
    { techo: [-405.6, -350, -397.2, -366, 8.6], alero: [972.86, 973.22], cumbre: [975.15, 4.3, 0, 0], vuelo: .3, muro: 'piedra', color: 0xe6d6ba, bloque: 'bajada', hueco: { m: 0x6a4a34 }, caras: { 0: [['p', .3, null, 1, 2, { c: 0x6a4a34 }], ['v', .55, 1.3, .8, .9], ['v', .8, 1.3, .8, .9]], 2: [['g', .5, null, 2.2, 2.2, { c: 0x6a4a34 }], ['v', .8, 1.3, .8, .9]] } },
    { techo: [-396.9, -367.6, -394.9, -372.1, 8.4], alero: [974.16, 974.13], cumbre: [975.89, 4.1, 0, 0], vuelo: .2, color: 0xe3dccb, bloque: 'bajada', caras: { 1: [['v', .5, 3, 1, 1.1]], 0: [['v', .5, 3, 1, 1.1]] } },
    // ---- desde el metro 2450, aún sin medir. Derecha
    { en: [-497.4, -390.4], ocupa: [10.2, 6.8], muro: 'sillar', color: 0xe2dcce, plantas: ['p.p.G', '.....'], tejado: 'dos', marco: 0x6a3b2a, porton: 0x6a3b2a, medianera: true },
    { en: [-502.4, -397.7], color: BLANCO, plantas: ['v.p.v'], altura: 3, tejado: 'dos' },
    { en: [-515.3, -406.8], muro: 'sillar', plantas: ['v.pv', 'v.vv'], tejado: 'dos', marco: ROJIZO },
    { en: [-525.8, -394], color: 0xb9cfa6, bajo: 'piedra', plantas: ['v.pv', 'gB.v'], tejado: 'cuatro', galeria: 0xa9c69a },
    { en: [-582.8, -353.4], muro: 'sillar', color: 0xe4e4de, plantas: ['v.pv', 'vv.v'], tejado: 'dos', marco: 0xa5602e },
    { en: [-574.9, -358.1], muro: 'ladrillo', color: 0xb4694c, plantas: ['v.p'], altura: 2.8, tejado: 'dos', marco: BLANCO },
    { huella: [-568.7, -361.7, 8, 6.4, 2.61], color: BLANCO, plantas: ['..v'], altura: 2.7, tejado: 'dos' },
    // detrás de las tapias, entre los fresnos
    { en: [-530.3, -382.8], muro: 'piedra', plantas: ['.p', 'v.'], tejado: 'dos' }, { en: [-535.8, -386.9], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos' }, { en: [-540.6, -382.1], muro: 'piedra', plantas: ['p.', '.v'], tejado: 'dos' },
    { en: [-500.9, -416.6], muro: 'ladrillo', color: 0xc9b596, plantas: ['.G.'], altura: 3, tejado: 'dos' },
    { en: [-591.9, -341.4], color: BLANCO, bajo: 'piedra', plantas: ['pG.', 'B.v', '.g.'], tejado: 'hastial', marco: 0x6d4a33, galeria: 0xb9b2a4 },
    // las casas de la cuesta, por encima del cruce
    { en: [-619, -335.7], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos' },
    { en: [-624.6, -330.2], muro: 'piedra', plantas: ['.p', 'vv'], tejado: 'dos', medianera: true }, { en: [-628.7, -325.9], color: 0xd9d2c2, bajo: 'piedra', plantas: ['G.', 'v.'], tejado: 'dos', medianera: true }, { en: [-633.3, -322], muro: 'piedra', plantas: ['.p', 'v.', 'vv'], tejado: 'dos', medianera: true },
    { huella: [-627, -299.5, 4.4, 2, -1.22], mira: [1, .4], color: 0xe0b35a, plantas: ['h'], altura: 2.4, tejado: 'dos', medianera: true },
    { en: [-638.9, -316.4], muro: 'piedra', plantas: ['vp.', 'ggv'], tejado: 'dos', galeria: 0x7a4327 },
    { en: [-656, -299.4], color: BLANCO, plantas: ['vp.G.', 'gBvBg'], tejado: 'dos', galeria: 0xdfe4e6 },
    { en: [-666.2, -291.5], color: TOSTADO, plantas: ['v.p', 'vbv'], tejado: 'dos' },
    // izquierda
    { en: [-500.2, -354.7], color: 0xd9c49c, plantas: ['eep'], altura: 2.7, tejado: 'cuatro', marco: CASTANO }, // el quiosco de la carretera
    { en: [-516.9, -334], color: TOSTADO, plantas: ['vp'], altura: 2.6, tejado: 'dos' },
  ],
  firmes: [
    [2215, 2280.5, 3.4, 6.2, 'cemento'], [2275, 2280.5, 6.2, 15, 'cemento'], [2280.5, 2316, 3.4, 11.7, 'cemento'], [2316, 2353, 3.4, 7.6, 'cemento'], [2353, 2365, 3.4, 10.7, 'cemento'], [2365, 2392, 3.4, 11.4, 'cemento'], [2392, 2411, 3.4, [11.5, 13.4], 'cemento'], [2411, 2421, 3.4, [12, 13.3], 'cemento'], [2421, 2438, 3.4, [10, 6.2], 'cemento'], [2438, 2443, 3.4, 6, 'cemento'], [2443, 2466, 3.4, 7.4, 'cemento'], // la acera ancha, que se abre delante de la pista y de cada casa
    [2249.5, 2261.5, -5.3, -3.4, 'cemento'], [2302, 2309, -5.5, -3.4, 'cemento'], [2341.5, 2344, -5.9, -3.4, 'cemento'], // las losas que salvan la cuneta
    [2466, 2482, 3.4, 6.8, 'cemento'], [2482, 2514, 3.4, 13.6, 'cemento'], [2514, 2552, 3.4, 7.4, 'cemento'], [2552, 2574, 3.4, 7.7, 'cemento'], [2574, 2606, 3.4, 10.6, 'cemento'],
    [2479, 2507, -15, -3.4, 'cemento'], [2574, 2584, -7, -3.4, 'cemento'],
    // la explanada del cruce con la ZA-L-2694
    [2600, 2604, [-3.4, -4.2], -3.4, 'cruce'], [2604, 2607.5, [-4.2, -12], -3.4, 'cruce'], [2607.5, 2616, -12, -3.4, 'cruce'], [2616, 2621, [-12, -9], -3.4, 'cruce'], [2621, 2626, [-9, -7.2], -3.4, 'cruce'], [2626, 2632, [-7.2, -5.3], -3.4, 'cruce'], [2632, 2642, [-5.3, -3.5], -3.4, 'cruce'],
    [2606, 2612, 3.4, [6.5, 7.3], 'cruce'], [2612, 2630, 3.4, [7.3, 8], 'cruce'], [2630, 2632, 3.4, [8, 12], 'cruce'], [2632, 2643, 3.4, 12, 'cruce'], [2643, 2646, 3.4, [12, 3.6], 'cruce'],
  ],
  calles: [
    { ancho: 3.7, suelo: 'cemento', boca: 3, puntos: [[-414.1, -412.4], [-414, -408.8], [-415.6, -402.4], [-419.2, -396], [-424.6, -386], [-431.2, -376.4], [-434.2, -368], [-433.8, -359.6], [-431.8, -351.2], [-427, -344.4]] }, // la que baja a la carretera de Cobreros
    { ancho: [9, 7], suelo: 'tierra', raso: true, boca: 0, por: [[2255.5, -5], [2252.5, -12.6]] }, { ancho: [4, 5, 4.5, 4, 3.6, 3, 3, 3], suelo: 'tierra', raso: true, boca: 0, por: [[2254, -9.5], [2264, -11.4], [2280, -12], [2300, -12], [2325, -12.6], [2350, -15.6], [2371, -17], [2391, -15]] }, // el camino de tierra por delante de las casas
    { ancho: [4.4, 3], suelo: 'tierra', raso: true, boca: 0, por: [[2305.5, -5.2], [2309, -12]] }, { ancho: [2.3, 2.3], suelo: 'tierra', raso: true, boca: 0, por: [[2342.8, -5.6], [2341, -13.6]] },
    { ancho: [5, 8, 15], suelo: 'cemento', raso: true, puntos: [[-276.6, -437.6], [-275, -430.4], [-272, -424]] }, // dentro de la casa blanca
    { ancho: 20.6, suelo: 'cemento', boca: 0, puntos: [[-319.8, -457], [-324.4, -478], [-329, -499.6]] }, // la pista
    { ancho: 2, suelo: 'cemento', boca: 0, puntos: [[-394.4, -431], [-396.5, -440.3], [-397.8, -448]] }, { ancho: [4, 4, 3.4], suelo: 'cemento', puntos: [[-418.6, -425], [-420, -434.4], [-421.4, -440]] }, { ancho: [3.2, 3, 2.6], suelo: 'tierra', puntos: [[-421.3, -439.6], [-422.8, -444], [-424.8, -452]] }, // los dos pasos entre las casas
  ],
  cierres: [
    // derecha
    // derecha: la pista con su malla, los bloques del emparrado, la verja de la casa grande y el muro blanco de detrás, y las de las casas siguientes
    [[[-318.7, -501.8], [-339.3, -497.4], [-330.1, -454.8], [-312, -458.7]], 2.6, 'malla'], [[[-308.4, -459.5], [-309.5, -459.2], [-318.7, -501.8]], 2.6, 'malla'], [[[-312, -458.7], [-308.4, -459.5]], 2.2, 'gris'],
    [[[-348.3, -447], [-337.8, -451]], .9, 'sillar', 'seto'], [[[-347.2, -441], [-348.6, -447.8]], .8, 'bloque', 'gris'], [[[-348.6, -447.8], [-352.6, -465], [-375.8, -462.2], [-373, -450]], 1.3, 'blanco'],
    [2317.4, 2333, 7.5, .8, 'bloque', 'gris'], [2333, 2334, 7.5, 1.3, 'cancela'], [2334, 2335.6, 7.5, .8, 'bloque', 'gris'], [2344.5, 2345.7, 7.5, 1.9, 'cancela'], [2345.9, 2348.7, 7.5, 1, 'bloque', 'gris'], [2348.9, 2352.4, 7.5, 1.7, 'cancela'],
    [[[-451.4, -416.4], [-448.4, -417.9]], 1.4, 'granate'], [[[-448.2, -418], [-444, -418.8]], .9, 'seca', 'seto'], [[[-443.7, -418.8], [-441.8, -419.3]], 1.4, 'cancela'], [[[-441.6, -419.3], [-438.4, -419.6]], 1, 'seca', 'seto'], [2437.8, 2443, 6.1, .9, 'verde'],
    // izquierda: la finca del porche, la verja de los nogales y los muros secos de las huertas
    [2215, 2220.4, -5.1, .8, 'seca'], [[[-258.8, -446.5], [-273, -440.2]], .9, 'bloque', 'trama'], [[[-273.1, -440.2], [-274.5, -439.6]], 1.5, 'reja'], [[[-274.6, -439.5], [-279.4, -437.5]], 1.4, 'reja'], [[[-279.6, -437.4], [-290.8, -432.9]], 1.1, 'bloque'], [[[-257.6, -444], [-250.4, -401.6]], 1.1, 'verde'],
    [[[-299.4, -429.2], [-302.5, -427]], 1.4, 'verde'], [[[-302.7, -426.8], [-308.6, -424], [-319.6, -420.2], [-330.7, -418.5]], .5, 'seca', 'reja'], [[[-330.9, -418.4], [-334, -417.8]], 1.3, 'verde'], [[[-334.2, -417.7], [-344, -414.3]], .9, 'seca'],
    [[[-357.4, -408.4], [-359, -407.8]], 1.4, 'verde'], [[[-359.1, -407.7], [-370, -403.4], [-384, -398.4]], .9, 'seca'],
    [2444, 2458, 10.6, .9, 'nada', 'seto'],
    [2484, 2487.4, 14.2, 1.6, 'cancela'], [2487.8, 2497, 14.2, .5, 'seca', 'laminas'], [2497.4, 2503, 14.2, 2.1, 'pintada'], [2503.4, 2507.4, 14.2, 1, 'seca', 'reja'], [2507.8, 2512, 14.2, 1.7, 'cancela'], [2604, 2610, 11, 1, 'reja'], [2546, 2568, 7.9, 1.1, 'bloque', 'brezo'],
    // izquierda
    [2452, 2472, -8.4, .5, 'seca'], [2506, 2534, -7.6, .9, 'madera'], [2536, 2548, -7.6, .9, 'nada', 'seto'], [2586, 2598, -7.4, .9, 'madera'],
  ],
  pilares: [...[2324.2, 2328.3, 2331.7, 2335.8].map(s => [s, 7.5, 1.9, null, 'revoco', 0xe4dfd2]), ...[2344.4, 2345.8, 2348.8, 2352.5].map(s => [s, 7.5, 2, null, 'revoco', 0xe9e6de]), [-273.1, -440.2, 1.5, null, 'bloque', 0xc9c6bd], [-274.5, -439.6, 1.7, null, 'bloque', 0xc9c6bd], [-279.5, -437.5, 1.7, null, 'bloque', 0xc9c6bd], [-302.6, -426.8, 1.7, null, 'seca'], [-330.8, -418.4, 1.5, null, 'seca'], [-334.1, -417.7, 1.5, null, 'seca'], [-443.9, -418.8, 1.5, null, 'ladrillo', 0xa8604a],
    [2503.2, 14.2, 1.9], [2507.6, 14.2, 1.9], [2512.3, 14.2, 1.9], [2568.6, 7.9, 2], [2572.4, 7.9, 2]],
  arboles: [
    // del metro 2215 al 2450, los del láser
    ['nogal', -252.6, -473.2, 1.69], ['nogal', -253.4, -465.6, 1.75], ['nogal', -261.1, -481, 1.75], ['nogal', -260.3, -471.2, 1.75], ['nogal', -262.8, -462.5, 1.45], ['zarza', -259.6, -444.9, 0.55], ['nogal', -270.3, -480.1, 1.03],
    ['nogal', -268, -468.3, 1.49], ['nogal', -300.2, -459.7, 0.64], ['nogal', -304.8, -456.7, 1.17], ['nogal', -306, -461.8, 0.65], ['nogal', -306.7, -424.4, 1.68], ['nogal', -317.6, -453.5, 1.02], ['nogal', -312.3, -427.8, 1.09],
    ['nogal', -321.5, -456.5, 0.66], ['nogal', -313.3, -422.2, 1], ['nogal', -322.7, -452, 0.77], ['nogal', -318.3, -426, 1.6], ['nogal', -319.4, -419.8, 0.89], ['nogal', -327.1, -451.7, 0.87], ['nogal', -331.9, -457.2, 0.75],
    ['nogal', -333.5, -463.7, 0.96], ['nogal', -331.6, -452, 0.73], ['ciruelo', -323.4, -413.1, 0.49], ['nogal', -334.6, -412.7, 1.1], ['nogal', -339.7, -413.2, 0.75], ['nogal', -349, -443.4, 0.99], ['nogal', -350.9, -451.9, 0.76],
    ['nogal', -351.6, -447.7, 0.64], ['nogal', -359.5, -408.7, 1.4], ['nogal', -364.2, -403.1, 1.75], ['nogal', -376.2, -445.9, 1.05], ['nogal', -374.8, -411.7, 0.68], ['nogal', -376.3, -417, 0.89], ['nogal', -384.7, -448.5, 0.77],
    ['nogal', -372.7, -400.4, 1.75], ['nogal', -381.2, -411.8, 1.72], ['nogal', -380.4, -402, 0.81], ['conifera', -385.6, -396.6, 1.25], ['nogal', -393.4, -408.5, 1.35], ['ciruelo', -399.6, -408.2, 0.87], ['nogal', -424, -434.6, 0.72],
    ['nogal', -418.1, -404.1, 0.73], ['nogal', -434.1, -435.1, 0.84], ['nogal', -427.3, -404.7, 1.75], ['nogal', -435.6, -429.9, 0.59], ['nogal', -425.9, -397.5, 0.7], ['nogal', -427.7, -387.8, 1.17], ['nogal', -431.2, -384, 1.01],
    ['nogal', -439.4, -399.5, 1.43], ['nogal', -448.4, -398.2, 1.29], ['nogal', -447.5, -392.9, 0.62], ['nogal', -451.3, -390, 0.81], ['nogal', -453.6, -395.2, 1.44], ['nogal', -474.7, -417.1, 0.85], ['nogal', -473.7, -408.6, 0.81],
    ['zarza', -472.2, -404.4, 0.67], ['nogal', -476.6, -412.2, 0.67], ['nogal', -462.9, -384.3, 0.75], ['conifera', -465.4, -388.1, 0.62], ['parra', 2439.5, 7.2, 1], ['parra', 2442, 7.2, 1], ['nogal', -453, -412.3, .5],
    ['zarza', -250, -451.5, 1], ['zarza', -247, -453, 1], ['zarza', -256.8, -450, 1], ['zarza', -262, -447.6, 1], ['zarza', -451, -413.2, 1], ['zarza', -243.5, -454.5, 1],
    ['nogal', 2516, 11, 1.15], ['nogal', 2526, 10.5, 1.3], ['nogal', 2536, 12, 1.2], ['nogal', 2543, 14, 1],
    ['chopo', 2461, -15, .6], ['conifera', 2458, -10.4, .35], ['ciruelo', 2476.5, -9.4, 1],
    ['platano', 2502, -11, .8], ['platano', 2512, -13, .8], ['platano', 2524, -11.5, .95], ['chopo', 2532, -14, .7], ['platano', 2541, -12, .95], ['platano', 2556, -14, .85], ['platano', 2566, -13, .85], ['nogal', 2560, -7.4, .6], ['platano', 2590, -13, .9], ['platano', 2603, -13, .9],
    ...[[2466, -10], [2583, -8.6], [2588, -9.2], [2519, 10], [2547, 11], [2523, 12.6], [2531, 10.4], [2447, 13]].map(([s, l], i) => ['zarza', s, l, .8 + (i * .37 % 1) * .5]),
  ],
  postes: [[-291.2, -429.1], [-343.2, -416.4], [-378.7, -404.4], [-416.1, -395.8], [-457.7, -382.2], [], [2244.2, -8, true], [2286.4, -14.6, true], [2328.5, -9.3, true], [2364.8, -11.5, true], [2403.3, -16.7, true], [-462.4, -381.5], [2478, -6.4, true], [2504, -6.4], [2535, -6.2, true], [2572, -6.4, true], [2600, -8.4]],
  contenedores: [[2285, 13.8], [2453, 6.6], [2502.4, -9.6, 0xc4552f], [2504.2, -9.6, 0xc4552f], [2506, -9.6, 0xc4552f]],
  bancos: [[2299.6, 13.2]],
  quita: [[-454.4, -430.7], [-270.6, -440.5]], claros: [[2215, 2450, 3.4, 60], [2215, 2450, -26, -3.4]], // aquí no crece nada que no esté puesto a mano
  coches: [[2501, -6.6, 8, 0x26343f], [2488, 8.4, 6, 0x2b6a78], [2520, 5.9, 0, 0x8d1f24], [2447.5, 16.5, 90, 0xdfe2e2], [2291.5, 9.6, 84, 0x3a3f45], [2361.8, -21, 10, 0x9aa1a6]],
  sombrillas: [[2485, -10.6], [2490, -11.8], [2495, -12.4], [2488, -7.6]],
  macetas: [[2481, -6.4], [2494, -8.4], [2352.4, 7], [2347, 6.7], [2424, 9.3], [2420.5, 11.4]],
  senales: [[2388, 4.9, '30'], [2452, 5, 'peligro'], [2478, 4.9, '20'], [2511, 4.9, 'paso'], [2511, -4.7, 'paso']],
  lineas: [[.35, [2619.6, -2.4], [2623.8, .4], [2627.3, 2.9], [2629.6, 5.6], [2631.3, 8.3]], [.35, [2631.5, -4.4], [2633.5, -2.6], [2635.5, 0]], [.15, [2606.5, 0], [2612, -.7], [2619.6, -2.4]]], // las de ceda el paso y la que separa los carriles
  marcas: [[2471, 2474, 'medios'], [2475.5, 2483, 'ovalo'], [2485, 2488, 'medios'], [2513.4, 2519, 'cebra'], [2539.2, 2542, 'medios-'], [2543.7, 2551.3, 'ovalo-'], [2553, 2555.9, 'medios-']],
};

// Aquí las casas pisan la carretera por los dos lados
export const BARRIO_VIEJO = {
  nombre: 'Barrio viejo', ruta: 'lomba', tramo: [2700, 3030], despeje: 17, camaraIzquierda: [2848, 3004],
  edificios: [
    // derecha
    { en: [-725.8, -173.7], muro: 'ladrillo', color: 0xa9745c, bajo: 'piedra', plantas: ['vp.v', 'v.vv'], tejado: 'dos' },
    { en: [-738.4, -173.1], muro: 'piedra', plantas: ['.pv', 'v.v'], tejado: 'dos' },
    { en: [-751.3, -166], muro: 'piedra', plantas: ['Gp.', 'v.v', 'CCC'], tejado: 'dos', madera: ROJIZO },
    { huella: [-742.5, -151.2, 12.6, 6.8, .51], muro: 'piedra', plantas: ['..v.', 'bgg.'], tejado: 'dos', galeria: 0xeef0ee, hierro: 0xb9b5aa, bloque: 'cruce' }, // el edificio en punta del cruce
    { en: [-748.7, -145.8], muro: 'piedra', plantas: ['v.p', 'g.v'], tejado: 'cuatro', galeria: 0xeef0ee, bloque: 'cruce' },
    { s: 2835, lat: 4.3, ancho: 6.4, fondo: 4, color: 0xaaa79f, plantas: ['..p', 'g.b'], tejado: 'dos', galeria: 0xa9c8dc, marco: 0x7fae9f, bloque: 'cruce' },
    { en: [-753.2, -137], color: 0xa5a29a, plantas: ['vv.p', 'vv.v'], tejado: 'dos', marco: 0x6f6a60, bloque: 'cruce' },
    { en: [-754.4, -174.7], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos', medianera: true }, { en: [-743.5, -182.3], color: 0xd9d2c2, bajo: 'piedra', plantas: ['.p.', 'v.v'], tejado: 'dos', medianera: true },
    { en: [-763, -157.6], ocupa: [8.4, 5.4], muro: 'piedra', plantas: ['.p.v', 'v..v'], tejado: 'dos' },
    { en: [-770.3, -141.7], muro: 'piedra', plantas: ['.p'], altura: 2.6, tejado: 'dos' },
    { en: [-772.7, -120.5], muro: 'piedra', plantas: ['..p.'], altura: 2.8, tejado: 'dos' },
    { en: [-793.2, -132.8], muro: 'piedra', plantas: ['p.v', 'v.v'], tejado: 'dos' },
    { en: [-774.6, -137.3], muro: 'piedra', plantas: ['G.'], altura: 2.7, tejado: 'dos' }, { en: [-813.7, -127.7], muro: 'piedra', plantas: ['.G..'], altura: 2.8, tejado: 'dos', bloque: 'patio' },
    { en: [-800.8, -116], muro: 'piedra', plantas: ['vp', 'g.'], tejado: 'dos', galeria: 0x5a2f26 },
    { en: [-808, -114.3], ocupa: [8, 12], muro: 'piedra', plantas: ['vG', 'v.'], tejado: 'dos', bloque: 'patio' },
    { en: [-867, -57.7], muro: 'piedra', plantas: ['pGv', 'vbv'], tejado: 'dos', marco: 0x2f6b45 },
    { en: [-862.5, -47.1], muro: 'piedra', plantas: ['pv', 'vv', 'v.'], tejado: 'hastial', marco: 0x8a4a3a, bloque: 'bajo' },
    { en: [-869.4, -45.1], muro: 'piedra', plantas: ['v.', 'CC', 'gg'], tejado: 'dos', madera: ROJIZO, galeria: 0xeef0ee, flores: true, bloque: 'bajo' },
    { huella: [-878.2, -38.2, 11.6, 7.6, -.87], muro: 'piedra', plantas: ['v.G.', '.BB.'], tejado: 'dos', marco: 0x5a3b26, porton: 0x5a3b26, flores: true, bloque: 'bajo' }, // la última casa, con el balcón de geranios
    { en: [-882.3, -58.8], muro: 'piedra', plantas: ['v.p.', 'v.vv'], tejado: 'cuatro', bloque: 'bajo' },
    { en: [-885.2, -48.1], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos', bloque: 'bajo' },
    // izquierda
    { en: [-643.6, -175.2], color: CREMA, plantas: ['vp.', 'v.v'], tejado: 'cuatro' },
    { en: [-710.8, -128.3], color: 0xb9835f, bajo: 'piedra', plantas: ['v.p.', 'v..v'], tejado: 'cuatro' },
    { en: [-727, -129.7], color: BLANCO, plantas: ['G'], altura: 2.7, tejado: 'dos' },
    { huella: [-741.7, -119.5, 20.6, 7.6, 2.35], color: 0xc9c3b4, plantas: ['p..v.p', 'v.v.vv'], tejado: 'dos', marco: 0x6a4a34, bloque: 'cantera' },
    { en: [-742.2, -108.6], muro: 'piedra', plantas: ['.p', 'C.'], tejado: 'dos', madera: 0x4a3a30, bloque: 'cantera' },
    { en: [-759.4, -105.3], muro: 'piedra', plantas: ['vG'], altura: 2.8, tejado: 'dos', marco: 0x9a5a3a, porton: 0x7a5238 },
    { en: [-764.6, -102.2], muro: 'piedra', plantas: ['G.'], altura: 2.8, tejado: 'dos', porton: 0xb4bcc2 },
    { s: 2893.6, lat: -4.8, ancho: 12.4, fondo: 5.2, muro: 'piedra', plantas: ['..p..'], altura: 3.2, tejado: 'dos', bloque: 'corral bajo' }, { s: 2904.4, lat: -4.4, ancho: 7.6, fondo: 4.6, muro: 'piedra', plantas: ['.G.'], altura: 2.9, tejado: 'dos', bloque: 'corral bajo' },
    { en: [-858.6, -19.1], muro: 'piedra', plantas: ['.p'], altura: 2.4, tejado: 'dos' },
  ],
  firmes: [[2788, 2803, 3.4, 5.2, 'cemento'], [2856, 2873, -5.8, -3.4, 'cemento'], [2960, 2972, 3.4, [4.5, 13], 'cemento'], [2972, 2981, 3.4, [13, 15], 'cemento']],
  calles: [
    { ancho: [6.6, 5.6, 4.6], suelo: 'cemento', boca: 3, por: [[2853.5, 3.6], [2853.3, 8], [2852.8, 13.5]] }, // la rampa bajo el nogal
    { ancho: [13, 9, 6, 6, 6, 4, 3.5, 3.2, 3.2, 3.2, 3.2, 4], suelo: 'cemento', boca: 3, puntos: [[-725, -153.3], [-732, -157.2], [-739.7, -158.4], [-747.5, -159.5], [-754.5, -157.5], [-757.7, -151.8], [-761.5, -144], [-768.9, -135.5], [-777.3, -127.4], [-779.6, -120.2], [-784.7, -113.5], [-787.3, -107]] }, // la plazuela y la calle de detrás, que vuelve a salir a la carretera
    { ancho: 3, suelo: 'cemento', puntos: [[-758.4, -157.2], [-761.8, -168.1], [-763, -178.9], [-764.9, -191.4], [-766.9, -203.8], [-770.8, -209.2]] },
    { ancho: [3.6, 3.6, 3.6, 3.6, 4, 5, 4, 3.6, 3.6, 3.6], boca: 5, puntos: [[-660.1, -200.5], [-656.7, -198], [-650.5, -194.9], [-642.7, -192.1], [-633.4, -190.7], [-622.5, -192.5], [-613.2, -196.5], [-602.4, -199], [-593, -199.6], [-580.6, -197.7]] }, { ancho: 2.8, suelo: 'cemento', puntos: [[-620.2, -195.4], [-621, -207.1], [-619.4, -219.5], [-617.9, -235]] }, // a las casas del prado
  ],
  cierres: [
    // derecha
    [2734, 2764, 12, .9, 'seca', 'reja'], [2766, 2794, 5.8, 1, 'seca', 'reja'], [2794.5, 2799, 5.8, 1.6, 'cancela'], [2824, 2831, 5.4, 1, 'piedra', 'reja'], [2866, 2881, 5.6, 1, 'seca', 'malla'], [3004, 3012, 5.8, 1.8, 'seca'],
    // izquierda
    [2756, 2778, -5.4, 1, 'seca'], [2778, 2795, -5.2, .9, 'seca', 'brezo'], [2795.5, 2799, -5.2, 1.6, 'reja'], [2799.5, 2820, -5.2, 1.2, 'seca'], [2820.5, 2826, -5.2, 1.4, 'madera'], [2826.5, 2835.5, -5.2, .8, 'seca', 'reja'],
    [2876, 2887, -5.2, 1.1, 'seca'], [2887.5, 2891.5, -5.2, 1.7, 'cancela'], [2906, 2930, -5.6, 1, 'seca'], [2950, 2982, -4.9, 1.1, 'piedra'], [2982.4, 2984.4, -4.9, 1.1, 'reja'], [2984.8, 3010, -4.9, 1.1, 'piedra'],
  ],
  pilares: [[2794.2, 5.8, 1.8], [2799.4, 5.8, 1.8], [2795.2, -5.2, 1.8], [2799.3, -5.2, 1.8], [2820.2, -5.2, 1.7], [2826.3, -5.2, 1.7], [2887.2, -5.2, 1.7], [2891.8, -5.2, 1.7]],
  arboles: [
    ['nogal', 2718, -9, .95], ['nogal', 2722, -12, .9], ['nogal', 2733, 15, 1.1], ['nogal', 2745, 15.4, 1.15], ['nogal', 2757, 14.6, .95], ['nogal', 2772, 9.6, .8], ['nogal', 2784, 8.8, 1],
    ['nogal', 2763, -9, .7], ['nogal', 2772, -9.6, .75], ['nogal', 2781, -8.4, .8], ['nogal', 2789, -8.6, .8], ['nogal', 2808, -8.8, .7], ['nogal', 2818, -10.6, .6], ['parra', 2801.5, -5.8, .9],
    ['nogal', 2857, -11, .75], ['nogal', 2859, 15, 1.1], ['nogal', 2883, -10, 1], ['nogal', 2879, -14, .9], ['nogal', 2874, 11, .7], ['nogal', 2870, 9, .7], ['nogal', 2916, 9, .8], ['nogal', 2930, 9.6, .9],
    ['nogal', 2940, -8.6, .95], ['nogal', 2954, -9, .95], ['nogal', 2966, -8.6, 1], ['nogal', 2978, -9.4, 1.05], ['nogal', 2963, 17.6, 1.2], ['nogal', 2988, -9, .95], ['nogal', 3006, -8.4, 1], ['nogal', 3017, -8.6, 1],
    ...[[2747, -13], [2836, 7.4], [2862, 4.9], [2908, 7.4], [2911, 6.6], [2914, 7.2], [2917, 6.7], [2920, 7.4], [2923, 6.8], [2926, 7.3], [2929, 6.7], [2932, 7.4], [2935, 6.9], [2938, 7.5], [2942, 7.9], [2948, 7.7], [2912, -7.8], [2922, -8], [3015, 8]].map(([s, l], i) => ['zarza', s, l, .7 + (i * .37 % 1) * .5]),
  ],
  postes: [[2752, -5.2], [2801, -4.7, true], [2856, -4.8], [2884, 4.9, true], [2905, -4.8], [2934, 4.9], [2968, 4.9, true], [3010, 4.9]],
  contenedores: [[2938, -6]],
  coches: [[2973, 8.6, 60, 0xe9ebea], [2889.5, 8.5, 80, 0x23262b]],
  macetas: [[2992, 6.4]],
  senales: [[2736, 4.9, 'peligro']],
};
