// Cuadro del Suzuki Samurai, calcado de una foto del original. Cada esfera va en los píxeles de su recorte de la foto y se coloca con ESFERA_*,
// que además deshace la perspectiva: en la foto las esferas salen corridas hacia el centro. En pantalla táctil la velocidad va también en cifras.
const $ = (i) => document.getElementById(i);
const ESFERA_I = 'translate(319.8 535) scale(.4215)', ESFERA_D = 'translate(1119.8 535) scale(.4143)', CX = 736, CY = 700; // centros en la caja: 630 y 1380, a 830
const KM = 'sanabria.km.samurai', KM0 = 81880; // el cuentakilómetros arranca donde el de la foto y sigue entre partidas

// Ángulos (0° arriba). Del 0 al 20 la escala del original va apretada; desde ahí, 19,8° cada 10 km/h
export const aVel = (v) => v < 10 ? -119 + .46 * v : v < 20 ? -114.4 + 1.49 * (v - 10) : -99.5 + 1.981 * (Math.min(v, 127) - 20);
const aGas = (v) => -76 + 54.4 * v, aTemp = (v) => 79 - 70 * v;
// Rodillos del cuentakilómetros: cada uno solo avanza mientras el de su derecha pasa del 9 al 0. De izquierda a derecha, en cifras
export function rodillos(x, n) { const r = []; let p = x % 10; r.unshift(p); for (let i = 1; i < n; i++) { p = Math.floor(x / 10 ** i) % 10 + Math.max(0, p - 9); r.unshift(p); } return r; }

// Cifras de la escala: gruesas y geométricas, en una caja de 46 × 54
const GRUESA = { 0: ['M23 6.5C33 6.5 39 14 39 27S33 47.5 23 47.5S7 40 7 27S13 6.5 23 6.5Z', 52], 1: ['M3 12L14 6V54', 31], 2: ['M8 20A14.5 14 0 1 1 33 27L13 47.5H42', 50], 4: ['M31 54V7L8 37.5H43', 51], 6: ['M29 1L11 28M23 21A13.5 13.5 0 1 1 22.9 21Z', 51], 8: ['M23 6A9.5 9 0 1 1 22.9 6ZM23 24A13.5 12 0 1 1 22.9 24Z', 51] };
const numero = (t, x, y, k) => { let a = 0, h = ''; for (const c of t) { const [d, w] = GRUESA[c]; h += `<path d="${d}" transform="translate(${a} 0)"/>`; a += w; } return `<g class="num" transform="translate(${x} ${y}) scale(${k}) translate(${-(a - 6) / 2} -27)">${h}</g>`; };
// Cifras de los rodillos: finas y redondeadas, en una caja de 30 × 48
const FINA = ['M12 0H18A12 12 0 0 1 30 12V36A12 12 0 0 1 18 48H12A12 12 0 0 1 0 36V12A12 12 0 0 1 12 0Z', 'M15 0V48', 'M1 11Q2 0 15 0Q29 0 29 12Q29 20 19 26Q1 36 1 48H30', 'M1 9Q4 0 15 0Q28 0 28 11.5T14 22.5Q30 22.5 30 35T15 48Q3 48 0 39', 'M22 48V0L0 34H30', 'M27 0H5L3 22Q8 17 15 17Q30 17 30 32T14 48Q3 48 0 39',
  'M28 8Q24 0 15 0Q0 0 0 16V33Q0 48 15 48T30 33T15 19Q3 19 0 30', 'M0 0H29Q14 22 12 48', 'M15 0A12.5 11 0 1 1 14.9 0ZM15 22A15 13 0 1 1 14.9 22Z', 'M2 40Q6 48 15 48Q30 48 30 32V15Q30 0 15 0T0 15T15 29Q27 29 30 18'];
const SALTO = 80, tira = [...FINA, FINA[0]].map((d, i) => `<path d="${d}" transform="translate(-20 ${i * SALTO - 27}) scale(1.34 1.12)"/>`).join('');

const G = Math.PI / 180, raya = (c, r0, r1, a) => `<path class="${c}" d="M${(CX + Math.sin(a * G) * r0).toFixed(1)} ${(CY - Math.cos(a * G) * r0).toFixed(1)}L${(CX + Math.sin(a * G) * r1).toFixed(1)} ${(CY - Math.cos(a * G) * r1).toFixed(1)}"/>`;
const VENTANA = 'M540 150Q576 147 576 182V352Q576 370 556 376A331 331 0 0 0 332 556Q322 575 300 575H130Q101 575 108 542A530 530 0 0 1 540 150Z', ESPEJO = 'matrix(-1 0 0 1 1256 0)';
const ROMBO = 'M338 893Q346 887 354 895L427 966Q434 973 428 982L340 1118Q330 1128 320 1118L220 1010Q212 1000 221 993Z', FLECHA = 'M168 757L218 702V728H273V786H218V812Z';

function caja() { // plástico negro con dos pozos redondos y el mando de puesta a cero
  const pozo = (x) => `<circle class="borde" cx="${x}" cy="830" r="343"/><circle class="pozo" cx="${x}" cy="830" r="333"/><circle class="fondo" cx="${x}" cy="838" r="292"/><circle class="esfera" cx="${x}" cy="830" r="281"/>`;
  return `<path class="plastico" d="M290 402Q1002 390 1715 402Q1800 404 1806 492L1796 1165Q1792 1222 1735 1223H268Q214 1222 210 1165L195 492Q198 406 290 402Z"/><path class="canto" d="M212 478Q222 420 292 417Q1002 405 1712 417Q1780 420 1790 478"/>${pozo(630)}${pozo(1380)}
    <path class="mando" d="M972 1030Q972 1008 1005 1008T1038 1030V1058H972Z"/><path class="estria" d="M979 1014V1040M986 1011V1036M994 1009V1034M1002 1009V1034M1010 1009V1034M1018 1010V1036M1026 1012V1038M1032 1015V1042"/><circle class="boton" cx="1005" cy="1060" r="31"/><circle class="ojo" cx="1005" cy="1062" r="17"/>`;
}
function velocimetro(corto) {
  let marcas = ''; for (let v = 0; v <= 120; v += 10) marcas += raya('mayor', 501, 539, aVel(v));
  for (let i = 1; i < 43; i++) if (i % 4 !== 3 || i < 3) marcas += raya('menor', 518, 541, -114.4 + (i < 3 ? i * 4.97 : 14.9 + (i - 3) * 4.953)); // cada 2,5 km/h, con solo dos entre el 10 y el 20, como en el original
  const k = corto ? 1.6 : 1, q = corto ? .87 : 1, cifras = [['0', 371, 980], ['20', 310, 772], ['40', 353, 490], ['60', 587, 273], ['80', 891, 271], ['100', 1103, 484], ['120', 1130, 766]].map(([t, x, y]) => numero(t, CX + (x - CX) * q, CY + (y - CY) * q, k)).join('');
  const tornillo = (x, y, a) => `<circle class="hoyo" cx="${x}" cy="${y}" r="57"/><circle class="tornillo" cx="${x}" cy="${y}" r="37"/><circle class="aro" cx="${x}" cy="${y}" r="28"/><path class="cruz" d="M-13 0H13M0-13V13" transform="translate(${x} ${y}) rotate(${a})"/>`;
  const cuenta = (id, x, y, w, h, n, x0, paso) => `<rect class="hueco" x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/><path class="luz" d="M${x + 2} ${y + h - 8}Q${x + 2} ${y + h + 5} ${x + 14} ${y + h + 5}H${x + w - 14}Q${x + w + 4} ${y + h + 5} ${x + w + 4} ${y + h - 12}V${y + 16}"/><svg x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" viewBox="${x + 6} ${y + 6} ${w - 12} ${h - 12}">`
    + Array.from({ length: n }, (_, i) => `<rect class="${i === n - 1 ? id === 'total' ? 'crema' : 'blanco' : 'tambor'}" x="${x0 + i * paso - paso * .45}" y="${y}" width="${paso * .9}" height="${h}"/><g class="${i === n - 1 ? 'oscura' : 'clara'}" transform="translate(${x0 + i * paso} ${y + h / 2 + 2})"><g id="${id}${i}">${tira}</g></g>`).join('') + `<rect class="velo" x="${x}" y="${y}" width="${w}" height="${h}"/></svg>`;
  return `<g transform="${ESFERA_I}">${marcas}${cifras}<text class="kmh" x="1050" y="882" textLength="216" lengthAdjust="spacingAndGlyphs">KM/H</text>`
    + (corto ? '<text id="vel" x="736" y="1165">0</text>' : cuenta('total', 525, 466, 425, 114, 6, 571, 69.4) + cuenta('parcial', 577, 816, 330, 98, 4, 618, 81.5)
      + '<path class="icono" d="M678 1013H719M678 1027.500H716M678 1042H714M678 1056.500H716M678 1071H719M729 1012H745C776 1013 791 1027 791 1042S776 1072 745 1073H729C721 1054 721 1031 729 1012Z"/><circle class="largas" cx="737" cy="1183" r="59"/>')
    + tornillo(592, 692, 20) + tornillo(876, 692, 65) + `<circle class="cubo" cx="${CX}" cy="${CY - 6}" r="90"/>
    <g id="aVel"><path class="sombra" d="M${CX - 10} ${CY + 152}L${CX} ${CY - 528}H${CX + 18}L${CX + 28} ${CY + 152}Z"/><path class="aguja" d="M${CX - 14} ${CY + 144}L${CX - 9} ${CY - 540}Q${CX} ${CY - 546} ${CX + 9} ${CY - 540}L${CX + 14} ${CY + 144}Z"/><path class="filo" d="M${CX + 9} ${CY + 140}L${CX + 5} ${CY - 536}"/></g></g>`;
}
function testigos() {
  const paren = (x, y) => `M${x - 39} ${y - 36}Q${x - 63} ${y} ${x - 39} ${y + 36}M${x + 39} ${y - 36}Q${x + 63} ${y} ${x + 39} ${y + 36}M${x} ${y - 36}A36 36 0 1 1 ${x - .1} ${y - 36}Z`;
  const aguja = (id, x, y, r) => `<path id="${id}" class="barra" d="M${x} ${y - r}V${y - 90}"/>`;
  return `<g transform="${ESFERA_D}"><path class="ventana" d="${VENTANA}"/><path class="ventana" d="${VENTANA}" transform="${ESPEJO}"/>
    <path class="medida" d="M247 468L206 457A486 486 0 0 1 284 362M297 350A486 486 0 0 1 390 281L404 318M806 279L799 322M844 303A486 486 0 0 1 990 432M1008 452L963 467"/>
    <text class="letra" x="163" y="529">E</text><text class="letra" x="474" y="260">F</text><text class="letra" x="727" y="262">H</text><text class="letra" x="1044" y="524">C</text>
    <g clip-path="url(#sGas)">${aguja('aGas', 486, 530, 256)}</g><g clip-path="url(#sTemp)">${aguja('aTemp', 771, 522, 226)}</g>
    <path class="lleno" fill-rule="evenodd" d="M464 450H508Q514 450 514 457V539H517V547H453V539H458V457Q458 450 464 450ZM469 460V485H503V460Z"/><path class="icono" d="M515 453L535 472V494Q545 512 542 524Q532 540 524 523V497Q523 488 514 488"/>
    <path class="icono grueso" d="M768 456V514"/><path class="icono" d="M772 466H796M772 482.500H796M772 499H796M720 522Q733 509 748 519M790 519Q804 509 821 520M725 540Q738 529 751 538T778 538T801 537Q808 533 816 540"/><circle class="lleno" cx="768" cy="518" r="10"/>
    <path class="icono" d="${paren(629, 625)}${paren(634, 947)}"/><path class="icono grueso" d="M619 645V606H631Q643 606 643 618T631 630H620M634 922V950"/><circle class="lleno" cx="634" cy="967" r="5.500"/>
    <path class="icono" d="M402 853L380 857L384 843L402 850ZM402 852V885H457L494 850L466 857L452 853ZM419 853V845M408 843H436"/><path class="lleno" d="M494 861Q503 876 494 881Q485 876 494 861Z"/>
    <path class="icono" d="M752 829H858V885H752ZM766 850H785M823 850H843M833 840V860"/><path class="lleno" d="M766 818H785V830H766ZM824 818H843V830H824Z"/>
    <path class="verde" d="${FLECHA}"/><path class="verde" d="${FLECHA}" transform="${ESPEJO}"/><path class="roja" d="${ROMBO}"/><path class="roja" d="${ROMBO}" transform="matrix(-1 0 0 1 1270 0)"/>
    <rect id="park" class="roja" x="556" y="688" width="146" height="172" rx="12"/><text class="aviso" x="628" y="753" textLength="105">PARK</text><text class="aviso" x="628" y="816" textLength="125">BRAKE</text>
    <path class="roja" d="M572 1034H692Q704 1034 706 1046L722 1210Q722 1224 708 1224H566Q552 1224 553 1210L560 1046Q561 1034 572 1034Z"/><text class="aviso" x="631" y="1147" textLength="125">BRAKE</text></g>`;
}

export function crearCuadroSamurai(cambia) {
  const corto = document.documentElement.classList.contains('tactil'), c = $('cuadro'); c.setAttribute('viewBox', '190 394 1624 832'); c.setAttribute('class', corto ? 'samurai corto' : 'samurai');
  c.innerHTML = `<defs><linearGradient id="sCaja" x2="0" y2="1"><stop stop-color="#2b2f35"/><stop offset=".07" stop-color="#1b1e22"/><stop offset=".6" stop-color="#15171a"/><stop offset="1" stop-color="#0c0d0f"/></linearGradient><radialGradient id="sEsfera" cx=".46" cy=".48" r=".56"><stop stop-color="#465063"/><stop offset=".7" stop-color="#3b4454"/><stop offset="1" stop-color="#262c37"/></radialGradient>
    <linearGradient id="sPozo" x2="0" y2="1"><stop stop-color="#030304"/><stop offset=".75" stop-color="#0b0c0e"/><stop offset="1" stop-color="#1c1f23"/></linearGradient><linearGradient id="sVelo" x2="0" y2="1"><stop stop-color="#06080e" stop-opacity=".85"/><stop offset=".3" stop-color="#06080e" stop-opacity="0"/><stop offset=".8" stop-color="#06080e" stop-opacity="0"/><stop offset="1" stop-color="#06080e" stop-opacity=".6"/></linearGradient>
    <clipPath id="sGas"><path d="${VENTANA}"/></clipPath><clipPath id="sTemp"><path d="${VENTANA}" transform="${ESPEJO}"/></clipPath></defs>${caja()}${testigos()}${velocimetro(corto)}`
    + (corto ? '<text id="marcha" class="fuera" x="1850" y="1215">1</text>' : '<text class="fuera pie" x="165" y="1095">marcha</text><text id="marcha" class="fuera" x="165" y="1215">1</text>');
  const gira = (id, x, y, a) => cambia($(id), 'transform', `rotate(${(Math.round(a * (corto ? 2 : 10)) / (corto ? 2 : 10)).toFixed(1)} ${x} ${y})`);
  const rueda = (id, x, n) => rodillos(x, n).forEach((p, i) => cambia($(id + i), 'transform', `translate(0 ${(-Math.round(p * 20) / 20 * SALTO).toFixed(0)})`));
  let km = 0, sAnt = 0, tAnt = 0, temp = .05, guardado = -1; try { km = +localStorage.getItem(KM) || 0; } catch {}
  return {
    empezar(s) { sAnt = s; tAnt = 0; },
    poner(rpm, kmh, s, t, m, mano) { // como el del Orion; `mano`: freno de mano puesto
      gira('aVel', CX, CY, aVel(kmh)); cambia($('park'), 'class', mano ? 'roja encendida' : 'roja');
      km += Math.max(0, s - sAnt) / 1000; sAnt = s; temp += (.5 - temp) * Math.min(1, Math.max(0, t - tAnt) / 45); tAnt = t;
      gira('aGas', 486, 530, aGas(1 - (KM0 + km) * .085 % 32 / 40)); gira('aTemp', 771, 522, aTemp(temp)); // 8,5 l/100 km, depósito de 40 l; reposta al gastar 32
      if (!corto) { rueda('total', (KM0 + km) * 10, 6); rueda('parcial', Math.max(0, m) / 100, 4); }
      const k = Math.floor(km * 10); if (k !== guardado) { guardado = k; try { localStorage.setItem(KM, km.toFixed(2)); } catch {} }
    },
  };
}
