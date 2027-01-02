// Retoques a los archivos de Strada, que no se tocan en disco: vite.config.js los aplica al servirlos. Cada texto tiene que aparecer una sola vez; si Strada cambia, avisa.
import { ANCHO, CORTES, MEDIA } from './cambios/perfil.js';
const f = (n) => { const s = n.toFixed(4); return s; };

export const PARCHES = {
  'verge-ground.js': [[/export const cuts=\[[^\]]*\]/, `export const cuts=${JSON.stringify(CORTES)}`]],
  // Calzada: los materiales siguen en los 4,25 m de Strada (uv) y la forma, en los nuestros. Sin bordillo, quitamiedos ni sumideros
  'road.js': [
    ['(d,l)=>roadPoint(d,l,-.00117*l*l))', `(d,l)=>roadPoint(d,l*${f(ANCHO)},-.00117*l*l*${f(ANCHO ** 2)}))`],
    ['if(!bridge){', 'if(false){'], ['if(!village&&!bridge)vergeItems(b,d)', ''],
  ],
  'rails.js': [['if(ranges(d,tunnels,4))return 0', 'return 0']],
  // Asfalto viejo de pueblo, con el borde comido y lavado de tierra
  'surface.js': [
    ['vec2 uv=vec2(coord.x,d);', `vec2 uv=vec2(coord.x*${f(ANCHO)},d);`],
    ['pavement+=vec3(.349,.332,.312)*mark;', ''],
    [/float broken=[^;]*;/, 'float broken=1.-smoothstep(.48,.52+fwidth(d),abs(mod(d,3.)-1.5));'], ['1.-smoothstep(.05-fw*.45,.062+fw*.57,x)', '1.-smoothstep(.095-fw*.45,.107+fw*.57,x)'], ['1.-smoothstep(.049-fw*.52,.06+fw*.54,abs(x-3.937))', '1.-smoothstep(.088-fw*.52,.102+fw*.54,abs(x-3.9))'], // las rayas de tools/medir/lomba.json: bordes seguidos y, en el centro, 1 m de cada 3
    ['float grain=large+fine;', 'float grain=large+fine;\n  if(lane+grain*.62>4.4)discard;'],
    ['base-=top.a*.131;', 'base-=top.a*.131;\n  base=mix(base,vec3(.302,.262,.199)+fine*.34,.78*smoothstep(3.55,4.45,lane+grain*1.1));'],
    ['float edge=smoothstep(.22,1.,abs(coord.x)-4.21);', `float edge=smoothstep(.1,1.1,abs(coord.x)-${f(MEDIA)});`],
    ['smoothstep(5.2,8.4,abs(coord.x))', 'smoothstep(3.,5.6,abs(coord.x))'],
  ],
  // Cielo: sin lago bajo el horizonte y con lomas bajas y verdes en vez de los Dolomitas
  'light.js': [
    ['if(d.y<-.00001 && cameraPosition.y>0.)c=lake(d,cameraPosition);', 'if(d.y<-.00001)c=fogTint(d)*vec3(.8,.86,.9);'],
    ['float relief=.947/', 'float relief=.33/'],
    ['float snow=smoothstep(.503,.74,lit+.047*summit);', 'float snow=0.;'],
    ['ridge=mix(ridge,mist,.81*rainCloud);', 'ridge=mix(vec3(lit)*vec3(.62,.76,.7),mist*.9,.5);\n  ridge=mix(ridge,mist,.81*rainCloud);'],
  ],
  'drive.js': [['l:1.38,', 'l:.95,'], ['?-1.786:1.786', '?-.95:.95']],
  'contact.js': [['side<0?RAIL-.033:PAVE+.135', 'PAVE+.85'], ['if(abs(s.l)<1.747)return', 'if(abs(s.l)<.4)return']],
  'ride.js': [
    ['smooth(3.71,4.36,lane)', `smooth(${f(MEDIA - .3)},${f(MEDIA + .2)},lane)`], [/w\.paint=1-smooth[^\n]*\n[^\n]*\n/, 'w.paint=0\n'], ['lane>3.86?', 'false?'],
  ],
  'leaf-drift.js': [
    ['const lanes=[-4.585,-3.96,-2.36,0,2.36,3.96,4.585]', `const lanes=[-4.585,-3.96,-2.36,0,2.36,3.96,4.585].map(l=>l*${f(ANCHO)})`],
    [/return x>=\.28&&[^\n]*/, `return x<${f(MEDIA * 1.03)}`], ['outer?4.183+rng.next()*.135:3.156+rng.next()*.49', `outer?${f(MEDIA - .12)}+rng.next()*.1:${f(MEDIA - .75)}+rng.next()*.4`],
  ],
  'underplant.js': [['5.419+', '3.42+'], ['6.095+', '3.6+'], ['a=5.273+', 'a=3.27+'], ['a=5.026+', 'a=3.03+'], ['(a-4.654-', '(a-2.5-']],
  'sign-sites.js': [
    ['function survey(){', `function survey(){
  place(326,-1,'chevron',1);place(332,-1,'chevron',1);place(338,-1,'chevron',1)
  place(122,1,'warning',2);place(508,-1,'chevron',1);place(514,-1,'chevron',1)
  place(536,1,'direction',11)
  return
`],
    ["const x=s*(wide?6.48:kind==='chevron'?5.057:5.019)", "const x=s*(wide?4.35:3.35)"], ['gap>3.64', 'gap>2.3'],
  ],
  'chart.js': [["if(!covered)throw Error('Missing waterline at '+d)", '']], // el minimapa exigía la orilla del lago
  'sign-layout.js': [["'60')", "'30')"], ['15+i', '12+i']],
  'sign-type.js': [["' ':[27,''],", `' ':[27,''],
  G:[67,'M65 27 L48 31 Q47 15 34 15 Q19 15 19 36 V64 Q19 85 34 85 Q48 85 48 66 V62 H34 V47 H66 V66 Q66 101 34 101 Q1 101 1 64 V36 Q1 -1 34 -1 Q61 -1 65 27 Z'],
  M:[84,'M2 0 H22 L42 58 L62 0 H82 V100 H65 V36 L48 82 H36 L19 36 V100 H2 Z'],`]], // su alfabeto no traía G ni M
  // Cartel de entrada a pueblo como los de aquí: blanco, con el borde rojo
  'signage.js': [[/function destination\(c,sheet,name\)\{/, `function destination(c,sheet,name){
  {const {w,h}=sheet;frame(c,sheet,.02,white);frame(c,sheet,.035,red);frame(c,sheet,.085,white)
  const k=name.lastIndexOf(' DE ');const t=k>0?[name.slice(0,k),name.slice(k+1)]:[name]
  t.forEach((s,i)=>roadType(c,s,w/2,h/2+(i-(t.length-1)/2)*.29,.2,w-.34,ink));return}`],
    [/if\(kind==='chevron'\)\{\s*frame\(c,sheet,\.018,ink\)/, "if(kind==='chevron'){frame(c,sheet,.018,blue)"], ['[.079,.748],[.342,.401]],amber)', '[.079,.748],[.342,.401]],white)']], // paneles de curva azules
  // El coche: nuestro Orion colgado del suyo, con su potencia y su peso
  'renderer.js': [
    ["import {loadBasin} from './basin.js'", "import {loadBasin} from './basin.js'\nimport {vestirDeOrion} from './orion.js'"],
    ['pair={car,reflector}', 'await vestirDeOrion(car,2);await vestirDeOrion(reflector,8)\n      pair={car,reflector}'],
    ['this.lampGlass.update(this.car,s,!this.cockpit.root.visible&&!this.crashes.player?.damaged)', ''], // los cristales de los faros de su coche
  ],
  'motor.js': [["{name:'Corsa 6S', year:'2025', type:'Twin-turbo flat six', power:518, weight:1510, speed:305, grip:1.08, edge:.994, tint:0}", "{name:'Ford Orion Ghia Si', year:'1991', type:'1.6 de inyección', power:105, weight:1010, speed:186, grip:.9, edge:.83, tint:0}"]],
  'main.js': [
    ["const saveKey='strada-passo-sera-1'", "const saveKey='sanabria-poc-2'"], ['sky:0,weather:0,', 'sky:1,weather:1,'], ['frameLimit:0,', 'frameLimit:2,'], ['traffic:true,hands:true,imperial:true', 'traffic:false,hands:true,imperial:false'], ['orb=null,l=1.38', 'orb=null,l=.95'],
    ['Math.min(5,s.sector)', `Math.min(2,s.sector)`], ["report(.97,'Ready at Lago di Sera')", "report(.97,'Listo')"], ["report(1,'Ready at Lago di Sera')", "report(1,'Listo')"],
  ],
};

// Módulos de Strada que se cambian enteros por uno de cambios/
export const APAGADOS = ['villages', 'bridges', 'basin', 'tunnels', 'funivia', 'stella', 'forte', 'wings', 'porto', 'cascata', 'osservatorio', 'cronometro', 'riva', 'riva-records', 'pietra', 'argine'];

export function parchear(nombre, codigo) {
  for (const [de, a] of PARCHES[nombre] ?? []) {
    const veces = typeof de === 'string' ? codigo.split(de).length - 1 : (codigo.match(new RegExp(de.source, 'g')) ?? []).length;
    if (veces !== 1) throw Error(`Parche de ${nombre}: «${String(de).slice(0, 60)}» aparece ${veces} veces`);
    codigo = codigo.replace(de, () => a);
  }
  return codigo;
}
