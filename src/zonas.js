// Zonas del juego: cada una es un cuadrado de 8 km con sus propios datos en public/datos/<dir>.
// Con `pronto`, sus rutas salen en el menú como «Próximamente» y no se puede entrar en ellas; basta con quitarlo para abrirlas.
// `fondo` son las fotos del mapa (ancho y estrecho) y el recuadro que cubren, de tools/fondo.py; sin ellas se dibuja el relieve. `vista` es el encuadre del mapa del menú (ancho y estrecho); los letreros van a `s` metros de la salida de su ruta.
import { EL_PUENTE } from './elpuente.js';
import { AFUERAS, FINCAS } from './afueras.js';
import { BARRIO, BARRIO_VIEJO } from './barrio.js';
import { RIEGO } from './riego.js';
import { SUBIDA, ROBLEDAL, MONTE } from './monte.js';
import { SAN_MIGUEL } from './sanmiguel.js';
import { LOMBA } from './margenes.js';
export const ZONAS = [
  {
    dir: '', pronto: true, vista: ['-6300 -2950 10250 5700', '-2650 -2300 6500 4300'],
    rotulos: [['Lago de Sanabria', 900, 330, 'middle', 'rotulo'], ['San Martín de Castañeda', 520, -1150, 'start'], ['Ribadelago', -1500, 1740, 'middle'], ['Vigo', 2950, -950, 'start'], ['Alto de los Peces', 860, -2010, 'start']],
    letreros: [['orilla', 4160, 'Ribadelago'], ['sanmartin', 5766, 'San Martín de Castañeda']],
  },
  {
    dir: 'lomba/', medidos: true, margen: LOMBA, fondo: [['fondo.webp', -4000, -2850, 3100, 2600], ['fondo-estrecho.webp', -7500, -3000, 8500, 2600]], detalle: [EL_PUENTE, AFUERAS, FINCAS, BARRIO, BARRIO_VIEJO, RIEGO, SAN_MIGUEL, SUBIDA, ROBLEDAL, MONTE], vista: ['-5600 -2400 8200 4560', '-2600 -2150 5200 3440'],
    rotulos: [['El Puente de Sanabria', 1500, -1420, 'middle'], ['Barrio de Lomba', -760, -420, 'end'], ['Riego de Lomba', -1260, 60, 'end'], ['San Miguel de Lomba', -1450, 1130, 'start'], ['Castro de Sanabria', 1130, 700, 'start', 'lugar'], ['Ilanes', 190, -1700, 'start', 'lugar']],
    letreros: [['lomba', 2205, 'Barrio de Lomba'], ['lomba', 3180, 'Riego de Lomba'], ['lomba', 4195, 'San Miguel de Lomba']],
  },
];
