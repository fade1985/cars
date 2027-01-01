// San Miguel de Lomba, de la entrada a la plaza de la iglesia, donde acaba la ruta. Mismo formato que elpuente.js.
// `mira` ([este, sur]) orienta la fachada cuando no da a la carretera; `zocalo` alza la planta baja; `escalinata` = [x, 1 si sube a la primera planta, lado por el que baja pegada a la fachada].
const CREMA = 0xe6dcc6, BLANCO = 0xebe8df, TOSTADO = 0xe2d6bf, ROJIZO = 0x7a3a2a;
export const SAN_MIGUEL = {
  nombre: 'San Miguel', ruta: 'lomba', tramo: [4230.8, 4655.8], despeje: 17, camaraIzquierda: [4240.8, 4400.8],
  edificios: [
    // derecha
    { en: [-1550.3, 804.7], muro: 'piedra', plantas: ['v.p.v'], altura: 3.2, tejado: 'dos' },
    { huella: [-1527.2, 819.4, 7.8, 7, -.32], mira: [0, 1], muro: 'piedra', plantas: ['p.', 'va'], tejado: 'dos', escalinata: [-1.9, 1], hierro: 0x7d93a3 },
    { en: [-1538.2, 835.8], muro: 'piedra', plantas: ['vv', 'v.v'], tejado: 'cuatro' },
    { en: [-1530.2, 839.4], muro: 'piedra', plantas: ['v', 'g'], tejado: 'cuatro', galeria: 0x8a4a38, marco: 0x8a4a38 },
    { en: [-1546.4, 846.3], mira: [0, -1], muro: 'piedra', plantas: ['p.', 'CC'], tejado: 'dos', madera: ROJIZO },
    { en: [-1539.8, 849.4], mira: [0, -1], muro: 'piedra', plantas: ['vp', 'CC'], tejado: 'dos', madera: ROJIZO },
    { en: [-1530.7, 852], mira: [0, -1], muro: 'piedra', plantas: ['.pG', 'CCC'], tejado: 'dos', madera: ROJIZO },
    { s: 4344.8, lat: 5.3, ancho: 16, fondo: 6.4, muro: 'piedra', plantas: ['v..p', 'CC..'], tejado: 'dos', madera: 0x5a4636, medianera: true },
    { s: 4359.4, lat: 5.2, ancho: 10, fondo: 5.4, muro: 'piedra', plantas: ['..p'], altura: 2.3, tejado: 'dos', madera: 0x4a3a30, bloque: 'pajar' }, { s: 4370, lat: 5, ancho: 11, fondo: 5, muro: 'piedra', plantas: ['.G'], altura: 2.6, tejado: 'dos', porton: 0x4a3a30, bloque: 'pajar' },
    { huella: [-1533.8, 924.1, 12, 8.4, -2.35], color: 0xf2f0ea, plantas: ['v.p.v', 'v.v.v'], tejado: 'cuatro', marco: 0x8a8078, bloque: 'pajar' },
    { en: [-1533.3, 907.5], color: CREMA, bajo: 'piedra', plantas: ['pGp', 'CCC'], tejado: 'dos', madera: ROJIZO, bloque: 'pajar' },
    { en: [-1541.6, 903.4], muro: 'piedra', plantas: ['.p'], altura: 2.6, tejado: 'dos' },
    { en: [-1548.8, 919.2], muro: 'sillar', plantas: ['vpv', 'vvv'], tejado: 'cuatro', marco: 0x7a5236 },
    { en: [-1574.4, 942], color: 0xe2b092, bajo: 'piedra', plantas: ['vpv'], altura: 3, tejado: 'hastial' },
    { en: [-1580.2, 959.1], muro: 'ladrillo', color: 0xf0ede4, plantas: ['.G.', 'vbv'], tejado: 'cuatro', porton: 0x5b3b2c, hierro: 0xe9e5da },
    { huella: [-1590.14, 977.42, 9.6, 7.1, -.56], muro: 'sillar', color: 0xd8d2c2, plantas: ['vpv', 'gCC'], tejado: 'dos', madera: 0xd4d8d9, galeria: 0xd4d8d9, marco: 0xdfe3e4, hierro: 0xb9bfc1, escalinata: [0, 1, 1] },
    { en: [-1597.5, 981.1], muro: 'sillar', color: 0xdcd8cc, plantas: ['.G.'], altura: 2.9, tejado: 'dos', porton: 0xaab4bb },
    { en: [-1607.5, 987.2], muro: 'sillar', color: 0xdcd3c0, plantas: ['oovpv'], altura: 3, tejado: 'cuatro', zocalo: 1.2, escalinata: [2, 0], balaustre: 0xd9d5c9, marco: 0x6a3b2a, lados: true },
    { en: [-1618, 994.7], muro: 'piedra', plantas: ['p.'], altura: 2.5, tejado: 'hastial' },
    { en: [-1629.4, 992.7], muro: 'piedra', plantas: ['.G', 'CC'], tejado: 'dos', flores: true },
    { en: [-1635.5, 1003.4], muro: 'sillar', color: TOSTADO, plantas: ['v.G.', 'gBBB'], tejado: 'dos', hierro: 0xa9c4bd, galeria: 0xdfe7e6, porton: 0x9aa1a5, bloque: 'balcones' }, { huella: [-1626.9, 1003.2, 6.2, 4.4, .82], muro: 'sillar', plantas: ['.p'], altura: 2.6, tejado: 'dos', bloque: 'balcones' },
    { en: [-1644.4, 1006.3], muro: 'piedra', plantas: ['G'], altura: 2.6, tejado: 'hastial' },
    { en: [-1649.6, 1018.4], muro: 'sillar', plantas: ['vpv', 'bvb'], tejado: 'cuatro', marco: 0x7a3f2a, bloque: 'plaza' }, { huella: [-1657.6, 1021.6, 7, 3.4, 1.09], muro: 'piedra', plantas: ['.v', 'v.'], tejado: 'dos', bloque: 'plaza' }, { en: [-1667.3, 1008.2], mira: [1, .3], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos', bloque: 'plaza' },
    { en: [-1659.1, 1030.9], muro: 'sillar', plantas: ['pG', 'CC'], tejado: 'cuatro', marco: 0x6a3b2a, madera: ROJIZO, bloque: 'plaza' },
    { en: [-1672.1, 1031.6], muro: 'sillar', color: TOSTADO, plantas: ['G.v', 'vpv'], tejado: 'cuatro', escalinata: [0, 1], buhardas: 2 },
    { en: [-1705.7, 1076], muro: 'ladrillo', color: 0xbdb8ab, plantas: ['.G'], altura: 2.9, tejado: 'hastial' },
    // izquierda
    { en: [-1504.2, 811], muro: 'ladrillo', color: 0xc9a27c, plantas: ['oovpv'], altura: 3, tejado: 'cuatro', balaustre: 0xe9e5da },
    { en: [-1504.2, 819.9], muro: 'sillar', color: TOSTADO, plantas: ['v'], altura: 2.6, tejado: 'cuatro' },
    { en: [-1492.3, 830.3], muro: 'sillar', color: 0xe6e2d8, plantas: ['v.pv', '.vv.'], tejado: 'cuatro', marco: 0xa5552e },
    { en: [-1498.5, 882.1], muro: 'sillar', color: 0xd8d2c4, plantas: ['v.pv'], altura: 3.2, tejado: 'cuatro', zocalo: .9, escalinata: [1.4, 0, 1], marco: 0x8a5a34, lados: true },
    { en: [-1489.3, 897.3], muro: 'piedra', plantas: ['.p.'], altura: 2.3, tejado: 'dos' },
    { en: [-1504.2, 920.4], mira: [0, -1], muro: 'piedra', plantas: ['v.G', 'v.v'], tejado: 'dos', marco: 0xe4e0d4, bloque: 'esquina' }, { huella: [-1509.2, 925, 9, 5.4, .56], muro: 'piedra', plantas: ['v.v', 'v.v'], tejado: 'cuatro', marco: 0xe4e0d4, bloque: 'esquina' },
    { en: [-1497.1, 924.4], muro: 'piedra', plantas: ['p', 'v'], tejado: 'dos', bloque: 'esquina' },
    { en: [-1501.2, 929.9], muro: 'piedra', plantas: ['v.', 'vv'], tejado: 'hastial', bloque: 'esquina' },
    { en: [-1536.1, 959.8], color: BLANCO, plantas: ['vpv', 'v.b'], tejado: 'cuatro', marco: 0x7a5236 },
    { s: 4447.6, lat: -4.6, ancho: 9.4, fondo: 5.4, muro: 'piedra', plantas: ['..p'], altura: 2, tejado: 'dos', bloque: 'calle' },
    { s: 4459.4, lat: -4.8, ancho: 13.6, fondo: 7.4, muro: 'piedra', plantas: ['.G..', '.v.a'], tejado: 'dos', marco: 0x5a3b26, tablas: 0xa3abb0, porton: 0xe4e4de, bloque: 'calle' }, { en: [-1557.4, 1004.5], muro: 'piedra', plantas: ['v.p', 'v.v'], tejado: 'dos' }, { en: [-1562.4, 1016.3], muro: 'piedra', plantas: ['.p'], altura: 2.4, tejado: 'dos' },
    { en: [-1607.5, 1021], muro: 'piedra', plantas: ['v.v', 'v.v'], tejado: 'cuatro' },
    { en: [-1614.7, 1056.4], muro: 'piedra', plantas: ['v.pv', 'vCCv'], tejado: 'cuatro', madera: 0x4a3226, buhardas: 1 },
    { en: [-1638.2, 1054.3], mira: [-1, 0], iglesia: true },
    { en: [-1668, 1079.4], muro: 'ladrillo', color: 0xb9523a, plantas: ['v.p.v'], altura: 2.9, tejado: 'hastial' },
  ],
  firmes: [
    [4270.3, 4296.8, 3.4, 10.6, 'cemento'], [4280, 4292, -7.2, -3.4, 'cemento'], [4393, 4400.8, 3.4, 8, 'cemento'], [4501.8, 4506.3, 3.4, 18, 'cemento'], [4524.8, 4528.8, 3.4, 17, 'cemento'], [4548.8, 4553.8, 3.4, 7, 'cemento'],
    [4561.8, 4603.8, -15.5, -3.38, 'asfalto'],
  ],
  calles: [
    { ancho: 3, boca: 4, puntos: [[-1589.3, 991.7], [-1587, 999.5], [-1582.4, 1006.5], [-1576.1, 1016.6], [-1569.9, 1026.7], [-1563.4, 1035.8]] }, { ancho: 3.2, suelo: 'cemento', cola: 1, puntos: [[-1560.6, 1036.2], [-1573, 1036.5], [-1590.1, 1038.6], [-1607.2, 1042.2], [-1622.7, 1045.8], [-1636.7, 1046.4], [-1647.6, 1044.5], [-1653.8, 1044.5]] }, // baja al camino de detrás, que va a la plaza
    { ancho: 3, boca: 4, suelo: 'cemento', puntos: [[-1597.1, 993], [-1600.2, 986.3], [-1605.7, 979.3], [-1611.9, 970.8], [-1615.7, 965.3]] }, { ancho: 2.6, suelo: 'cemento', cola: 1, puntos: [[-1541.6, 937.6], [-1547.8, 931.1], [-1557, 921.1], [-1564.7, 912.1]] }, // las dos que suben a los prados
  ],
  cierres: [
    // derecha
    [4233.8, 4256.8, 5.4, 1.2, 'seca', 'malla'], [4272.8, 4278.8, 11.6, .9, 'bloque', 'reja'], [4301.8, 4329.8, 5.8, .9, 'seca'], [4330.3, 4335.8, 5.4, 1.1, 'reja'],
    [4378, 4392, 5.6, .7, 'seca', 'reja'], [4405.6, 4421.8, 5.4, 1.1, 'seca'], [4421.8, 4433.8, 5.5, 1, 'seca', 'brezo'], [4434.2, 4437.4, 5.5, 1.3, 'cancela'], [4437.8, 4442.3, 5.5, .8, 'sillar', 'reja'], [4442.8, 4455.8, 5.8, .6, 'ladrillo', 'seto'],
    // izquierda
    [4233.8, 4253.8, -5.4, 1, 'seca'], [4254.3, 4275.8, -5.5, .7, 'seca', 'reja'], [4276.2, 4279.8, -5.5, 1.7, 'cancela'], [4280.4, 4284.6, -7.8, 1.6, 'granate'], [4285, 4289.4, -7.8, .8, 'sillar', 'blanca'], [4289.8, 4291.8, -7.8, 1.6, 'granate'],
    [4318.8, 4338.8, -5.1, .5, 'seca', 'reja'], [4338.8, 4346.8, -5.7, 1.2, 'seca'], [4352.3, 4360.8, -5.4, 1.5, 'reja'],
    [4372.8, 4393.8, -5.4, .6, 'seca', 'reja'], [4393.8, 4422.8, -5.4, .7, 'seca', 'reja'], [4423.4, 4427.8, -5.4, 1.6, 'cancela'], [4428.4, 4437.8, -5.4, .8, 'seca', 'reja'],
  ],
  pilares: [[4276, -5.5, 1.7], [4280, -5.5, 1.7], [4351.8, -5.4, 1.7], [4361.2, -5.4, 1.7], [4372.8, -5.4, 1.6], [4393.8, -5.4, 1.6], [4423.1, -5.4, 1.7], [4428.1, -5.4, 1.7], [4378, 5.6, 1.6], [4392.4, 5.6, 1.6], [4284.8, -7.8, 1.8], [4289.6, -7.8, 1.8], [4272.4, 11.6, 1.9], [4279.2, 11.6, 1.9]],
  arboles: [
    // huertos y corrales
    ['nogal', 4244.8, -9, .75], ['nogal', 4253.8, 9.5, .7], ['nogal', 4283, -11.4, .6], ['nogal', 4298, -11, .8], ['conifera', 4302, -10, .7], ['nogal', 4258.8, 15, .8], ['nogal', 4315.8, 10, .85], ['nogal', 4323.8, 9, .9], ['nogal', 4332.8, 11.5, .7], ['nogal', 4318.8, -15, .7],
    ['nogal', 4341.8, -9.5, .7], ['nogal', 4348.8, -11, .75], ['nogal', 4377.8, -8, .7], ['nogal', 4384.8, -8.2, .75], ['nogal', 4392.8, -8.6, .7], ['nogal', 4401.8, -9, .8], ['nogal', 4424.8, -9, 1], ['nogal', 4432.8, -11, .95], ['nogal', 4420.8, -17, .9],
    ['nogal', 4406.8, 9, .85], ['nogal', 4414.8, 10, .75], ['nogal', 4427.8, 9.6, 1], ['nogal', 4449.8, 9, .7], ['nogal', 4466.8, -8, .85],
    // pradera y plaza
    ['nogal', 4512.8, -13, .6], ['nogal', 4524.8, -11.6, .8], ['nogal', 4531.8, 7.6, .85], ['nogal', 4539.8, 7.4, .9], ['nogal', 4553.8, -6.8, 1.15], ['nogal', 4560.8, 9.4, .95], ['nogal', 4567.8, 9, .8], ['nogal', 4581.8, 10.5, .7], ['nogal', 4607.8, -7.5, 1.05], ['nogal', 4617.8, -8.5, 1], ['nogal', 4603.8, 7, .9], ['nogal', 4626.8, 7.5, 1], ['nogal', 4637.8, 8.5, .95], ['nogal', 4632.8, -9, .8],
    ...[[4293.8, -8], [4299.8, -10], [4306.8, -8.6], [4312.8, -11], [4301.8, 8.6], [4307.8, 8], [4312.8, 7.6], [4436.8, -9], [4515.8, 7.8], [4520.8, 9.5], [4494.8, 8.4], [4571.8, 7.4], [4490.3, 7.6], [4556.8, 6]].map(([s, l], i) => ['zarza', s, l, .8 + (i * .37 % 1) * .5]),
    ['parra', 4266.8, 5, 1], ['parra', 4364, -5.6, 1], ['parra', 4381.6, 6.4, 1.05], ['parra', 4549.3, 6.9, 1.1],
  ],
  postes: [[4251.8, -4.9, true], [4289.8, -4.9], [4318.8, -4.8], [4349.8, -4.8, true], [4370.8, -4.8], [4405, 4.6, true], [4432.8, 4.9, true], [4468.8, -5], [4511.8, -5.2], [4535.8, -5.4], [4571.8, 5.2, true], [4605.8, 5]],
  contenedores: [[4348.8, -6.4], [4615.8, 5.6], [4617.8, 5.6]],
  farolas: [[4587.8, -15.9]],
  bancos: [[4591.8, -14.8], [4595.8, -14.8]],
  senales: [[4560.8, -4.9, 'peligro']],
};
