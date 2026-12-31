// Cuadro del Honda Civic de cinco puertas, en dos piezas como el de verdad: la velocidad en cifras arriba y el cuentarrevoluciones debajo.
// Está calcado de una foto con el cuadro encendido y en sus mismos píxeles, ya sin el giro de la cámara. En pantalla táctil la pantalla del centro lleva la marcha.
const $ = (i) => document.getElementById(i);
const X = 521, Y = 610, XT = 378, XG = 664; // centros: cuentarrevoluciones, temperatura y gasolina, los tres a la misma altura
const KM = 'sanabria.km.civic', KM0 = 24; // el cuentakilómetros arranca donde el de la foto y sigue entre partidas

// Ángulos (0° arriba)
export const aRpm = (rpm) => (Math.min(8000, rpm) / 1000 - 4) * 33.45;
const aTemp = (v) => -121.5 + 55 * v, aGas = (v) => 121.5 - 55 * v;
// Litros a los 100 en ese momento: al ralentí 0,8 l/h y a fondo unos 34; sin gas y en marcha, el motor corta la inyección
export const consumo = (rpm, kmh, gas) => kmh < 3 ? 0 : gas < .02 && rpm > 1300 ? 0 : Math.min(20, rpm / 1000 * (.9 + 4.5 * gas) / kmh * 100);
// Cifras de siete segmentos (a b c d e f g), en una caja de 62 × 84
export const SIETE = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const ESQ = 'M14 0H10Q0 0 0 10V41.4H14Z', LADO = 'M14.9 0H47.100V14H14.900Z';
const SEG = { a: [LADO, ''], d: [LADO, 'translate(0 84) scale(1 -1)'], f: [ESQ, ''], e: [ESQ, 'translate(0 84) scale(1 -1)'], b: [ESQ, 'translate(62 0) scale(-1 1)'], c: [ESQ, 'translate(62 84) scale(-1 -1)'], g: ['M14.9 35H47.1V49H14.9Z', ''] };

const G = Math.PI / 180, en = (x, r, a) => `${(x + Math.sin(a * G) * r).toFixed(1)} ${(Y - Math.cos(a * G) * r).toFixed(1)}`;
const raya = (c, x, r0, r1, a) => `<path class="${c}" d="M${en(x, r0, a)}L${en(x, r1, a)}"/>`, arco = (c, x, r, a, b) => `<path class="${c}" d="M${en(x, r, a)}A${r} ${r} 0 ${+(Math.abs(b - a) > 180)} ${+(b > a)} ${en(x, r, b)}"/>`;
const aguja = (id, x, r0, r1, w) => { const h = r1 - r0, y = Y - r0, p = (d, k) => `${x + d} ${(y - h * k).toFixed(1)}`; return `<path id="${id}" class="flecha" fill-rule="evenodd" d="M${p(-w, 0)}H${x + w}L${p(3, .97)}Q${p(0, 1.03)} ${p(-3, .97)}ZM${p(-w * .42, .3)}L${p(0, .8)}L${p(w * .42, .3)}Z"/>`; };

const ALTA = 'M84 118Q80 62 134 44Q320 -26 521 -26T908 44Q962 62 958 118Q957 146 926 141Q730 127 521 127T116 141Q85 146 84 118Z';
const BAJA = 'M58 560Q50 440 92 408Q230 353 521 353T950 408Q992 440 984 560L966 762Q962 800 922 800H120Q80 800 76 762Z', BORDE = 'M56 470Q62 426 96 410Q232 356 521 356T946 410Q980 426 986 470';

function alta() {
  const corchete = (s, t) => `<path class="fino" d="M${X + s * 340} 71V78L${X + s * 309} 68.500M${X + s * 251} 51.500L${X + s * 220} 43V36"/><text class="lado" transform="translate(${X + s * 280} 67) rotate(${s * 16})">${t}</text>`;
  const cifra = (i) => `<g id="cifra${i}" transform="translate(${397 + i * 81} 17) skewX(-5.5)">${Object.entries(SEG).map(([k, [d, t]]) => `<path data-s="${k}" d="${d}" transform="${t}"/>`).join('')}</g>`;
  return `<path class="cristal" d="${ALTA}"/><path class="ovalo" d="M430 2H612Q696 6 696 60T612 116H430Q352 114 352 60T430 2Z"/><g class="cifra">${cifra(0)}${cifra(1)}${cifra(2)}</g><text class="kmh" x="634" y="66">km/h</text>
    ${corchete(-1, 'REV')}${corchete(1, 'ECO')}<g id="luces">${[0, 1, 2, 3, 4].map(i => `<circle class="luz" cx="${195 + i * 23}" cy="${48 - i * 6.6}" r="6"/>`).join('')}</g><circle id="eco" class="luz" cx="${X + 280}" cy="30" r="7"/>`;
}
function reloj() {
  let h = ''; for (let i = 0; i <= 160; i++) { const v = i * 50; if (i % 10) h += raya(v > 6750 ? 'menor roja' : 'menor', X, 206, 222, aRpm(v)); else h += raya(v > 6750 ? 'mayor roja' : 'mayor', X, 205, 224, aRpm(v)); }
  for (let v = 0; v <= 8; v++) { const [x, y] = en(X, v === 4 ? 186 : 182, aRpm(v * 1000)).split(' '); h += `<text class="num" transform="translate(${x} ${(+y + 13.5).toFixed(1)}) skewX(-12)">${v}</text>`; }
  return `<circle class="banda" cx="${X}" cy="${Y}" r="205"/><circle class="hondo" cx="${X}" cy="${Y}" r="147"/><circle class="halo" cx="${X}" cy="${Y}" r="238"/><circle class="aro" cx="${X}" cy="${Y}" r="238"/>${h}${arco('rojo7', X, 223, aRpm(6800), aRpm(8000))}`;
}
function laterales() {
  let h = ''; for (let i = 1; i < 30; i++) h += raya('tenue', XT, 209, 224, aTemp(i / 30)) + raya('tenue', XG, 209, 224, aGas(i / 30));
  return h + raya('mayor', XT, 208, 225, aTemp(0)) + raya('mayor roja', XT, 208, 225, aTemp(1)) + raya('mayor roja', XG, 208, 225, aGas(0)) + raya('mayor', XG, 208, 225, aGas(.5)) + raya('mayor', XG, 208, 225, aGas(1))
    + arco('halo', XT, 233, -122.5, -65.5) + arco('aro', XT, 233, -122.5, -65.5) + arco('halo', XG, 233, 122.5, 65.5) + arco('aro', XG, 233, 122.5, 65.5)
    + `<text class="uno" transform="translate(822 528) skewX(-12)">1</text><text class="uno" transform="translate(824 727) skewX(-12)">0</text>
    <path class="dibujo" d="M115 601V622M117 604H124M117 610H124M117 616H124M99 621Q104 617 109 621M121 621Q126 617 132 621M100 627Q105 623 110 627T121 627T131 627"/><circle class="blanco" cx="115" cy="620" r="3.5"/>
    <path class="blanco" fill-rule="evenodd" d="M909 612L917 603V621ZM921 600Q921 598 923 598H933Q935 598 935 600V624H937V627H919V624H921ZM923.5 601V608H932.500V601Z"/><path class="dibujo" d="M936 599L943 605V611M936 612H939V620Q941 624 944 620V607"/>
    <g id="frenoMano" class="testigo7"><circle cx="258" cy="458" r="11"/><path d="M243 446Q236 458 243 470M273 446Q280 458 273 470M258 451V460M258 464V465"/></g>`;
}
function pantalla(corto) { // la del centro, en los píxeles de su ampliación
  const fondo = `<path class="lcd" d="M448 512H590L606 527V687H433V527Z"/>`; if (corto) return fondo + `<text id="marcha" x="${X}" y="654">1</text>`;
  const nums = [[150, 0], [405, 5], [665, 10], [920, 15], [1155, 20]].map(([x, t]) => `<text x="${x}" y="578" style="font-size: 112px">${t}</text><rect x="${x - 15}" y="590" width="30" height="27"/>`).join('');
  return fondo + `<g transform="translate(425 500) scale(.14286)" class="lcdt"><path class="linea" d="M100 445V372Q104 346 124 336Q136 299 160 299H318M205 432H292"/><circle class="linea" cx="157" cy="427" r="28"/><path d="M285 385Q290 340 325 318L335 294H490L545 335Q600 340 640 352Q670 366 668 410Q665 435 632 437Q625 462 600 462Q575 462 565 440H395Q375 466 345 466Q315 462 305 437Q286 430 285 385Z"/>
    <text x="1250" y="392" class="fin" style="font-size: 112px" textLength="446" lengthAdjust="spacingAndGlyphs">L/100km</text><path class="puntos" d="M733 436H1262"/>${nums}<path class="linea" d="M158 625V757H1190M412 735V757M665 735V757M918 735V757M1175 735V757"/><rect id="barra" x="143" y="655" width="30" height="72"/><rect x="85" y="797" width="1165" height="26"/>
    <text x="505" y="950" class="fin" style="font-size: 120px">km A</text><text id="parcial" x="1250" y="1017" class="fin" style="font-size: 232px">0.0</text><rect x="85" y="992" width="446" height="250" rx="42"/><text class="oscuro" x="282" y="1188" style="font-size: 186px">21</text><text class="oscuro" x="452" y="1188" style="font-size: 104px">°C</text><text id="total" x="1255" y="1236" class="fin" style="font-size: 196px" textLength="700" lengthAdjust="spacingAndGlyphs">000024</text></g>`;
}

export function crearCuadroCivic(cambia) {
  const corto = document.documentElement.classList.contains('tactil'), c = $('cuadro'); c.setAttribute('viewBox', '46 -32 950 646'); c.setAttribute('class', corto ? 'civic corto' : 'civic');
  c.innerHTML = `<defs><linearGradient id="hPlaca" x2="0" y2="1"><stop stop-color="#15171d"/><stop offset=".3" stop-color="#08090d"/><stop offset="1" stop-color="#030305"/></linearGradient><linearGradient id="hFilo"><stop stop-color="#4a5158"/><stop offset=".5" stop-color="#b9c1c7"/><stop offset="1" stop-color="#4a5158"/></linearGradient>
    <radialGradient id="hBanda"><stop offset=".7" stop-color="#3148b4"/><stop offset=".82" stop-color="#2b3a9c"/><stop offset=".93" stop-color="#180f3a"/><stop offset="1" stop-color="#0b0618"/></radialGradient><radialGradient id="hOvalo" r=".62"><stop offset=".72" stop-color="#231fd0"/><stop offset="1" stop-color="#17139a"/></radialGradient>
    <clipPath id="hBaja"><path d="${BAJA}"/></clipPath></defs>${alta()}<g transform="translate(0 -190)"><path class="placa" d="${BAJA}"/><g clip-path="url(#hBaja)">${reloj()}${laterales()}${pantalla(corto)}${aguja('aTemp', XT, 146, 206, 9)}${aguja('aGas', XG, 146, 206, 9)}${aguja('aRpm', X, 138, 217, 10)}</g><path class="filo7" d="${BORDE}"/></g>`
    + (corto ? '' : '<text class="fuera pie" x="34" y="520">marcha</text><text id="marcha" class="fuera" x="34" y="606">1</text>');
  const segs = [0, 1, 2].map(i => [...$('cifra' + i).children]), luces = [...$('luces').children], paso = corto ? 2 : 10;
  const gira = (id, x, a) => cambia($(id), 'transform', `rotate(${(Math.round(a * paso) / paso).toFixed(1)} ${x} ${Y})`), texto = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
  let km = 0, sAnt = 0, tAnt = 0, temp = .05, litros = 0, ultV = -1, guardado = -1; try { km = +localStorage.getItem(KM) || 0; } catch {}
  return {
    empezar(s) { sAnt = s; tAnt = 0; litros = 0; },
    poner(rpm, kmh, s, t, m, mano, gas) { // como los otros; `gas`: el pedal, de 0 a 1
      const v = Math.min(999, Math.round(kmh)), dt = Math.min(1, Math.max(0, t - tAnt)); tAnt = t;
      if (v !== ultV) { ultV = v; const T = String(v).padStart(3, ' '); segs.forEach((l, i) => { for (const e of l) cambia(e, 'visibility', T[i] !== ' ' && SIETE[T[i]].includes(e.dataset.s) ? 'visible' : 'hidden'); }); }
      gira('aRpm', X, aRpm(rpm)); litros += (consumo(rpm, kmh, gas) - litros) * Math.min(1, dt * 3);
      luces.forEach((e, i) => cambia(e, 'class', rpm > 5600 + i * 250 ? 'luz roja7' : 'luz')); cambia($('eco'), 'class', kmh > 20 && litros < 6 ? 'luz verde7' : 'luz'); cambia($('frenoMano'), 'class', mano ? 'testigo7 encendido' : 'testigo7');
      km += Math.max(0, s - sAnt) / 1000; sAnt = s; temp += (.5 - temp) * Math.min(1, dt / 45);
      gira('aGas', XG, aGas(1 - (KM0 + km) * .066 % 40 / 50)); gira('aTemp', XT, aTemp(temp)); // 6,6 l/100 km, depósito de 50 l; reposta al gastar 40
      if (!corto) { cambia($('barra'), 'width', (30 + Math.round(litros * 2) * 25.3).toFixed(0)); texto('parcial', (Math.max(0, m) / 1000 % 1000).toFixed(1)); texto('total', String(Math.floor(KM0 + km) % 1e6).padStart(6, '0')); }
      const k = Math.floor(km * 10); if (k !== guardado) { guardado = k; try { localStorage.setItem(KM, km.toFixed(2)); } catch {} }
    },
  };
}
