# Ford Orion Ghia (1990-1993) hecho desde cero con las seis fotos de referencias/. Uso:
#   blender -b --factory-startup -P tools/blender/cero/coche.py -- modelos/orion_cero.blend --juego
# La forma está en piel.py y las cotas, en los contornos de aquí: todas salen de medir/. `eje` dice desde dónde se mira cada contorno: 'x' costado (y, z), 'y' frente (x, z), 'z' arriba (x, y).
import bpy, bmesh, sys, os, math, time
import numpy as np
from mathutils import Vector, Matrix
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import taller as T, piel
from taller import *
t0 = time.time(); SALE = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(T.RAIZ, 'modelos', 'orion_cero.blend')
def dice(*a): print(f'  {time.time() - t0:5.1f} s', *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); coche = bpy.data.collections.new('COCHE'); bpy.context.scene.collection.children.link(coche); T.destino = coche

def material(n, color, rug, metal=0, alfa=1, brillo=0, capa=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; m.diffuse_color = (*color, alfa); b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs
    b['Base Color'].default_value = (*color, 1); b['Roughness'].default_value = rug; b['Metallic'].default_value = metal; b['Alpha'].default_value = alfa; b['Coat Weight'].default_value = capa; b['Coat Roughness'].default_value = .03
    if brillo: b['Emission Color'].default_value = (*color, 1); b['Emission Strength'].default_value = brillo
    if alfa < 1: m.surface_render_method = 'BLENDED'
    m.use_backface_culling = False
for a in (('pintura', (.42, .46, .50), .34, .6, 1, 0, 1), ('hondo', (.36, .40, .44), .5, .4), ('vidrio', (.012, .02, .022), .03, 0, .42), ('negro', (.012, .013, .014), .42), ('hueco', (.003, .003, .004), .95), ('junta', (.008, .009, .010), .8), ('plastico', (.03, .032, .035), .65), ('goma', (.010, .010, .010), .8), ('moldura', (.055, .06, .065), .5), ('panel', (.012, .013, .015), .22, 0, 1, 0, 1), ('llanta', (.50, .52, .54), .36, .7), ('cromo', (.82, .83, .85), .12, 1), ('disco', (.25, .25, .26), .4, .8),
          ('optica', (.92, .95, .97), .04, 0, .10), ('intermitente', (.86, .88, .90), .2, 0, .62), ('faro', (.75, .78, .80), .1, .9), ('reflector', (.85, .87, .88), .12, 1), ('bombilla', (1, .93, .8), .2, 0, 1, .7), ('piloto', (.42, .007, .010), .15, 0, 1, .10, 1), ('ambar', (.72, .19, .012), .15, 0, 1, .06, 1), ('marcha', (.62, .62, .58), .2, 0, 1, 0, 1), ('repetidor', (.80, .19, .02), .25), ('azul', (.01, .035, .19), .25, 0, 1, 0, 1), ('blanco', (.82, .83, .80), .4), ('tela', (.10, .115, .13), .95), ('interior', (.028, .031, .034), .85)): material(*a)

# --- la piel, en basta para los cortes y en fina para las normales
def media(nivel):
    o = piel.malla(nivel); dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).data; c = [tuple(p.vertices) for p in e.polygons if p.center.x > 0]; us = sorted({i for f in c for i in f}); n = {i: k for k, i in enumerate(us)}
    me = bpy.data.meshes.new('media'); V = [tuple(e.vertices[i].co) for i in us]; N = [tuple(e.vertices[i].normal) for i in us]; me.from_pydata([(0 if abs(v[0]) < 1e-5 else v[0], v[1], v[2]) for v in V], [], [tuple(n[i] for i in f) for f in c]); me.update(); bpy.data.objects.remove(o); return me, np.array(N)
def sup(par, fina=None): s = Superficie(par[0], fina); s.n = par[1]; s.n[s.v[:, 0] == 0, 0] = 0; s.n /= np.linalg.norm(s.n, axis=1)[:, None]; return s
FINA = sup(media(4)); P = sup(media(2), FINA); P.fina = FINA; dice('piel', len(P.c), 'caras')

# --- contornos ---
arcoD = curva([(.878, .30), (.892, .37), (.915, .42), (.952, .487), (1.0, .553), (1.075, .606), (1.172, .641), (1.27, .654), (1.375, .641), (1.46, .610), (1.52, .562), (1.568, .49), (1.595, .40), (1.600, .32), (1.590, .23)], 34); arcoT = curva([(-1.592, .30), (-1.590, .38), (-1.566, .46), (-1.515, .533), (-1.42, .602), (-1.34, .634), (-1.243, .645), (-1.14, .629), (-1.055, .592), (-.992, .542), (-.95, .476), (-.915, .39), (-.893, .29)], 32)
pasoD = [(.874, .10), *arcoD, (1.585, .10)]; pasoT = [(-1.594, .10), *arcoT, (-.886, .10)]
V1 = redondo([(.690, .901), (-.198, .899), (-.274, 1.316), (.030, 1.309), (.120, 1.283), (.265, 1.194), (.375, 1.121), (.482, 1.047), (.586, .972)], [.012, .014, .030, .10, .05, 0, 0, 0, 0], 5); V2 = redondo([(-.318, .902), (-1.122, .929), (-1.059, 1.015), (-.998, 1.097), (-.938, 1.179), (-.878, 1.260), (-.832, 1.310), (-.372, 1.317)], [.014, .016, 0, 0, 0, .02, .045, .022], 5)
PARA = [(0, .925), (.17, .910), (.336, .872), (.50, .822), (.62, .775), (.668, .742), (.656, .658), (.625, .551), (.592, .437), (.559, .315), (.530, .196), (.505, .180), (.35, .207), (.17, .231), (0, .238)]; LUNETA = [(0, -1.112), (.18, -1.102), (.35, -1.077), (.505, -1.036), (.545, -1.042), (.592, -1.128), (.628, -1.235), (.652, -1.340), (.666, -1.415), (.660, -1.462), (.636, -1.492), (.56, -1.524), (.32, -1.592), (.16, -1.608), (0, -1.613)]
FARO = curva([(.661, .691), (.590, .6945), (.515, .692), (.470, .687), (.438, .678), (.409, .661), (.386, .640), (.363, .608), (.349, .574)], 18) + [(.352, .566), (.45, .5655), (.56, .562), (.661, .560)]
INTER = [(.667, .5605), (.72, .564), (.86, .571), (.86, .690), (.758, .693), (.72, .691), (.667, .6905)]; INTER_L = [(2.2, .5), (1.728, .5), (1.708, .572), (1.690, .635), (1.680, .676), (1.692, .690), (1.72, .70), (2.2, .72)]
CIERRE_CAPO = [(.387, .642), (.372, .6455), (.340, .6462), (0, .6465)]  # sobre el faro no hay junta: el capó acaba en su marco
CAPO = [(.678, .826), (.676, .92), (.674, 1.02), (.669, 1.22), (.665, 1.394), (.663, 1.60), (.6615, 1.70), (.660, 1.80), (.6595, 1.93)]; CAPO_T = curva([(.678, .826), (.60, .874), (.50, .916), (.33, .967), (.17, 1.004), (0, 1.022)], 16)
PILOTO = redondo([(.436, .690), (.444, .740), (.458, .795), (.468, .840), (.500, .853), (.60, .855), (.86, .850), (.86, .684), (.579, .690)], [.004, 0, 0, .035, .02, 0, 0, 0, 0], 5); PILOTO_L = [(-2.4, .60), (-1.984, .60), (-1.986, .78), (-2.000, .826), (-2.022, .862), (-2.4, .90)]
MAL_S = curva([(.647, -1.494), (.632, -1.60), (.622, -1.71), (.613, -1.80), (.605, -1.95), (.6005, -2.03), (.599, -2.075)], 14); MAL_T = [(.602, .955), (.599, .93), (.595, .895), (.592, .862)]
jA = curva([(.784, .892), (.7905, .872), (.799, .81), (.805, .71), (.806, .61), (.802, .505), (.788, .40), (.767, .296)], 22); jB = curva([(-.333, 1.350), (-.303, 1.188), (-.272, 1.016), (-.240, .845), (-.224, .70), (-.222, .60), (-.234, .483), (-.260, .296)], 20)
jC = curva([(-.852, 1.342), (-.937, 1.24), (-1.021, 1.133), (-1.103, 1.028), (-1.178, .930), (-1.187, .88), (-1.184, .80), (-1.176, .762), (-1.145, .727), (-1.051, .650), (-.988, .59), (-.938, .538), (-.905, .47), (-.888, .40), (-.876, .296)], 36); jTecho = curva([(.735, .912), (.645, .974), (.54, 1.048), (.428, 1.127), (.30, 1.209), (.175, 1.286), (.05, 1.325), (-.14, 1.342), (-.335, 1.350), (-.6, 1.350), (-.852, 1.342)], 30); jBajo = [(.767, .296), (.25, .2965), (-.260, .297), (-.60, .2975), (-.876, .298)]

# --- paragolpes: un perfil (altura, cuánto sale) llevado por su línea en planta ---
def faja(planta, perfil, cae, n=48, mete=lambda y, z, d: 0, paso=3):
    C = np.array(curva(planta, n)); C[-1, 0] = 0; t = np.gradient(C, axis=0); t[-1] = (t[-1][0], 0); t /= np.linalg.norm(t, axis=1)[:, None]; N = np.stack([-t[:, 1], t[:, 0]], 1); N *= np.sign(N[0, 0]); f = [piel.spl([(i, q[k]) for i, q in enumerate(perfil)]) for k in (0, 1)]
    u = np.concatenate([np.linspace(i, i + 1, paso + 1)[:-1] for i in range(len(perfil) - 1)] + [[len(perfil) - 1]]); V, F = [], []
    for x in u:
        z, d0 = f[0](x), f[1](x)
        for q, m in zip(C, N): d = d0 - mete(q[1], z, d0); V.append((max(0, q[0] + m[0] * d) if q[0] > 0 else 0, q[1] + m[1] * d, z + cae(q[1], z)))
    for i in range(len(u) - 1): F += [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for j in range(n)]
    me = bpy.data.meshes.new('faja'); me.from_pydata(V, [], F); me.update()
    if sum(g.area * (g.normal.x * g.center.x + g.normal.y * g.center.y) for g in me.polygons) < 0: me.flip_normals()
    me.update(); s = Superficie(me); s.n[s.v[:, 0] == 0, 0] = 0; s.n /= np.linalg.norm(s.n, axis=1)[:, None]; return s
PD = [(.810, 1.44), (.802, 1.53), (.787, 1.64), (.767, 1.745), (.744, 1.832), (.702, 1.893), (.640, 1.930), (.55, 1.950), (.40, 1.969), (.20, 1.983), (0, 1.988)]
QD = [(.560, -.080), (.5615, -.058), (.558, -.030), (.548, -.012), (.534, -.003), (.522, 0), (.500, .001), (.470, .001), (.440, 0), (.4345, -.0035), (.41, -.008), (.375, -.022), (.340, -.040), (.312, -.052), (.292, -.052), (.272, -.045), (.250, -.041), (.2445, -.0445), (.238, -.043), (.226, -.047), (.221, -.060), (.224, -.085)]
caeD = lambda y, z: .013 * suaveD((1.94 - y) / .22) * min(1, max(0, (z - .50) / .05))
PT_ = [(.8385, -1.38), (.8235, -1.56), (.8075, -1.71), (.7885, -1.85), (.772, -1.95), (.745, -2.045), (.703, -2.115), (.645, -2.162), (.55, -2.194), (.40, -2.218), (.20, -2.234), (0, -2.239)]
QT = [(.640, -.110), (.641, -.070), (.6365, -.030), (.624, -.010), (.608, -.001), (.590, .001), (.555, .001), (.521, 0), (.515, -.0045), (.500, -.007), (.470, -.024), (.440, -.050), (.418, -.086), (.408, -.106), (.399, -.108), (.388, -.102), (.376, -.104), (.366, -.112), (.364, -.130)]
def suaveD(t): t = min(1, max(0, t)); return t * t * (3 - 2 * t)
LINEA_T = [(-1.38, .6152), (-1.55, .6225), (-1.75, .631), (-1.97, .640), (-2.12, .6425), (-2.5, .6425)]; linea_t = lambda y: float(np.interp(-y, [-q for q, _ in LINEA_T], [z for _, z in LINEA_T]))  # donde acaba la aleta
def caeT(y, z):  # hacia la rueda el paragolpes baja; su borde de arriba sigue a la aleta, 3 mm por debajo
    k = suaveD((z - .605) / .036); return (1 - k) * -(.034 + (.641 - z) / .277 * .036) * min(1, max(0, (y + 2.215) / .62)) ** .8 + k * (linea_t(y) - .003 - .641)
BD = faja(PD, QD, caeD, mete=lambda y, z, d: .020 * suaveD((1.94 - y) / .13) * suaveD((.315 - z) / .05) + (d * .65 * suaveD((1.86 - y) / .2) if z > .53 else 0)); BT = faja(PT_, QT, caeT, mete=lambda y, z, d: d * .75 * suaveD((y + 2.10) / .25) if z > .6 else 0);  # junto a la rueda el hombro se aplana y queda a ras de la aleta
BDf, BTf = faja(PD, QD[::3], caeD, 14, paso=1), faja(PT_, QT[::3], caeT, 14, paso=1)  # las dos últimas, bastas, para el fondo negro
BORDE_T = LINEA_T

# --- chapa ---
xz = lambda y, z: P.fina.rayo((2, y, z), (-1, 0, 0)).x
PIE = curva([(xz(.728, .916), .728), (xz(.752, .908), .754), (xz(.779, .893), .777), (xz(.7895, .872), .790)], 8)  # donde se juntan montante, puerta y aleta la chapa mira hacia arriba
chapa = objeto('chapa', solido(P, 0, .012)); corta = lambda p, e, a, b, lado=None: booleana(chapa, doble(p, e, a, b, lado) if lado else prisma(p, e, a, b))
corta(pasoD, 'x', .3, 1.2); corta(pasoT, 'x', .3, 1.2); corta([(1.50, -.1), (1.50, .574), (1.72, .5735), (1.86, .562), (1.90, .551), (2.4, .551), (2.4, -.1)], 'x', -.2, 1.2); corta([(-1.40, -.1), *BORDE_T, (-2.5, -.1)], 'x', -.2, 1.2)
corta(V1, 'x', .4, 1); corta(V2, 'x', .4, 1); corta(PARA, 'z', .8, 1.5); corta(LUNETA, 'z', .9, 1.5); corta(CAPO_T + [(0, .932), (.17, .917), (.336, .879), (.50, .829), (.62, .783), (.668, .756)], 'z', .8, 1)
corta(mete(FARO, -.004), 'y', 1.5, 2.2); corta(mete(INTER, -.003), 'y', 1.5, 2.2, mete(INTER_L, -.003)); corta(mete(PILOTO, -.003), 'y', -2.4, -1.8, mete(PILOTO_L, -.003))
REJ = redondo([(.344, .604), (.322, .5765), (.075, .5765), (.058, .588), (.060, .622), (.100, .6135), (.336, .6135)], .005, 3); PANEL = redondo([(0, .818), (.243, .818), (.258, .806), (.452, .802), (.434, .712), (.278, .712), (.260, .688), (0, .688)], [0, .006, .004, .004, .006, .006, .006, 0], 3)
corta(REJ, 'y', 1.5, 2.2); corta(PANEL, 'y', -2.4, -1.9); dice('huecos', len(chapa.data.polygons))
W, H = .0050, .0075
for l, e, a, b in ((jA, 'x', .5, 1), (jB, 'x', .4, 1), (jC, 'x', .4, 1), (jTecho, 'x', .4, 1), (PIE, 'z', .8, 1), (jBajo, 'x', .5, 1), (CAPO, 'z', .6, 1), (CIERRE_CAPO, 'y', 1.6, 2.2), (MAL_S, 'z', .90, 1.1), (MAL_T, 'y', -2.4, -2.0), ([(.436, .695), (.431, .640)], 'y', -2.4, -1.9), ([(.647, -1.494), (.60, -1.527), (.32, -1.609), (.16, -1.624), (0, -1.629)], 'z', .9, 1.1)): surco(chapa, P, l, e, a, b, W, H)
for a, b in ((1.66, .809), (.793, -.232), (-.238, -1.166), (-1.192, -1.975)): l = [(y, piel.NERVIO(y)) for y in np.linspace(a, b, 14)]; surco(chapa, P, l, 'x', .5, 1, .0075, .0026)
limpia(chapa, P, 'dentro'); chapa.data.materials.clear(); [chapa.data.materials.append(bpy.data.materials[m]) for m in ('pintura', 'junta', 'hondo')]; prof = [P.fina.bvh.find_nearest(v.co)[3] for v in chapa.data.vertices]
for f in chapa.data.polygons: q = [prof[i] for i in f.vertices]; f.material_index = 0 if max(q) < .0012 else 2 if max(q) < .0032 else 1 if max(q) < .0085 else 2  # la acanaladura del costado, mate: con brillo, de lejos centellea
normales(chapa, P); dice('chapa', len(chapa.data.polygons))

# --- lunas: goma, cristal y marcos ---
def ventana(n, p, e, a, b, w=.016, hondo=.004):
    o = pieza(n + '_goma', P, mete(p, -.001), e, a, b, .0012, .010, 'goma', [mete(p, w)]); c = pieza(n, P, mete(p, w - .004), e, a, b, -hondo, .003, 'vidrio'); return o, c
ventana('luna_delantera', V1, 'x', .4, 1, .013); ventana('luna_trasera', V2, 'x', .4, 1, .013)
def abierta(n, p, e, a, b, w):  # las que cruzan el eje: el contorno interior no se mete en x = 0
    q = [(x, y) for x, y in p]; r = [(max(0, x), y) for x, y in mete([(-x, y) for x, y in q[1:-1]][::-1] + q, w) if x > -1e-3]; i = min(range(len(r)), key=lambda k: (r[k][0] > 1e-3, -r[k][1])); r = r[i:] + r[:i]
    pieza(n + '_goma', P, p, e, a, b, .0015, .010, 'goma', [r]); return pieza(n, P, r, e, a, b, -.003, .003, 'vidrio')
abierta('parabrisas', PARA, 'z', .8, 1.5, .020); abierta('luneta', LUNETA, 'z', .9, 1.5, .017)
pieza('esquinera', P, [(-.958, .905), (-1.20, .905), (-1.20, 1.30), (-.958, 1.30)], 'x', .4, 1, -.0015, .004, 'negro', lado=mete(V2, .010)); pieza('montante_luna', P, [(-.950, .90), (-.962, .90), (-.962, 1.32), (-.950, 1.32)], 'x', .4, 1, 0, .006, 'goma', lado=mete(V2, .006))
pieza('escuadra', P, [(.70, .90), (.492, .90), (.492, 1.06), (.70, 1.06)], 'x', .4, 1, .001, .008, 'negro', lado=mete(V1, .008)); dice('lunas')
CUBRE = CAPO_T[:] ; pieza('cubretablero', P, [*CUBRE, (0, .932), (.17, .917), (.336, .879), (.50, .829), (.62, .783), (.668, .756)], 'z', .8, 1, -.010, .004, 'plastico')

# --- faros, intermitentes y calandra ---
def recto(d0, d1):  # trozo de piel detrás del faro, llevado recto hacia atrás y no según la chapa, que ahí se curva
    l = cerca(P, FARO, 'y', 1.5, 2.2); us = sorted({i for f in l for i in f}); k = {i: j for j, i in enumerate(us)}; m = len(us); V = [(P.v[i][0], P.v[i][1] - d, P.v[i][2]) for d in (d0, d1) for i in us]; ar = {(f[i], f[(i + 1) % len(f)]) for f in l for i in range(len(f))}
    me = bpy.data.meshes.new('recto'); me.from_pydata(V, [], [tuple(k[i] for i in f) for f in l] + [tuple(k[i] + m for i in f[::-1]) for f in l] + [(k[j], k[i], k[i] + m, k[j] + m) for i, j in ar if (j, i) not in ar]); me.update(); return me
caja_f = objeto('faro_caja', recto(0, .026), 'faro'); booleana(caja_f, prisma(FARO, 'y', 1.5, 2.2), 'INTERSECT'); booleana(caja_f, prisma(mete(FARO, .002), 'y', 1.5, 2.2))
optica = objeto('faro_optica', recto(.024, .085), 'disco'); booleana(optica, prisma(FARO, 'y', 1.5, 2.2), 'INTERSECT'); optica.data.materials.clear(); [optica.data.materials.append(bpy.data.materials[m]) for m in ('disco', 'reflector')]; [setattr(f, 'material_index', 0) for f in optica.data.polygons]; REFL = []
for x, z, r in ((.583, .6275, .0545), (.459, .6225, .0475)):  # las dos parábolas se vacían en el bloque, así el corte sale limpio
    y = P.fina.rayo((x, 5, z), (0, -1, 0)).y - .026; m = 48; A = [(t * r, y - .036 * (1 - t * t)) for t in (.2, .4, .6, .8, .92, 1)] + [(r, y + .10)]; V = [(x + q * math.cos(2 * math.pi * k / m), h, z + q * math.sin(2 * math.pi * k / m)) for q, h in A for k in range(m)] + [(x, y - .036, z), (x, y + .10, z)]
    F = [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(len(A) - 1) for k in range(m)] + [((k + 1) % m, k, len(V) - 2) for k in range(m)] + [((len(A) - 1) * m + k, (len(A) - 1) * m + (k + 1) % m, len(V) - 1) for k in range(m)]
    me = bpy.data.meshes.new('parabola'); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); booleana(optica, me); REFL.append((x, y, z, r))
def en_cuenco(v, x, y, z, r): t = math.hypot(v.x - x, v.z - z) / r; return abs(v.y - (y - .036 * (1 - t * t))) < .0012 if t < .995 else t < 1.002 and v.y > y - .001
for f in optica.data.polygons: f.material_index = int(any(all(en_cuenco(optica.data.vertices[i].co, *q) for i in f.vertices) for q in REFL))
optica.data.polygons.foreach_set('use_smooth', [True] * len(optica.data.polygons)); optica.data.set_sharp_from_angle(angle=math.radians(32)); mat = {}
for f in optica.data.polygons:
    for e in f.edge_keys: mat.setdefault(e, set()).add(f.material_index)
for e in optica.data.edges: e.use_edge_sharp |= len(mat[e.key]) > 1  # el canto de cada reflector, siempre vivo
optica.data.update(); pieza('junta_capo', P, [(.6572, .692), (.6622, .692), (.6622, .7225), (.6572, .7225)], 'y', 1.6, 2.2, .0004, .003, 'junta')  # el último tramo de la junta del capó, donde la chapa cae a plomo
pieza('faro_cristal', P, mete(FARO, .004), 'y', 1.5, 2.2, 0, .003, 'optica'); pieza('faro_marco', P, FARO, 'y', 1.5, 2.2, .0006, .008, 'negro', [mete(FARO, .0055)])
cubeta('inter_caja', P, INTER, 'y', 1.5, 2.2, .022, 'faro', 'faro', INTER_L); pieza('inter_cristal', P, INTER, 'y', 1.5, 2.2, .0005, .003, 'intermitente', lado=INTER_L); pieza('inter_marco', P, mete(INTER, -.003), 'y', 1.5, 2.2, .0002, .006, 'negro', [mete(INTER, .0002)], lado=mete(INTER_L, -.003))
cubeta('calandra', P, REJ, 'y', 1.5, 2.2, .014, 'pintura', 'pintura'); RANURA = redondo([(.316, .608), (.082, .609), (.084, .5925), (.300, .5905)], .003, 2)
pieza('calandra_hueco', P, RANURA, 'y', 1.5, 2.2, -.0125, .003, 'hueco')
for x in (.14, .20, .26): pieza('calandra_nervio', P, [(x - .0018, .588), (x + .0018, .588), (x + .0018, .611), (x - .0018, .611)], 'y', 1.5, 2.2, -.0105, .003, 'negro')
pieza('bajo_calandra', P, [(0, .551), (.340, .551), (.347, .5625), (0, .5635)], 'y', 1.5, 2.2, .0004, .002, 'hueco')

# --- pilotos y zaga ---
rec = lambda x0, x1, z0, z1: [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
def recorta(p, x0, x1, z0, z1):  # polígono dentro de un rectángulo
    for i, v, m in ((0, x0, 1), (0, x1, -1), (1, z0, 1), (1, z1, -1)):
        q = []
        for a, b in zip(p[-1:] + p[:-1], p):
            u, w = (a[i] - v) * m, (b[i] - v) * m
            if (u < 0) != (w < 0): t = u / (u - w); q.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            if w >= 0: q.append(b)
        p = q
    return p
def franja(n, caja, m): return pieza(n, P, recorta(PILOTO, *caja), 'y', -2.4, -1.8, .003, .006, m, lado=PILOTO_L)  # trozo del piloto
franja('piloto_rojo', (.40, .90, .60, .7845), 'piloto'); franja('piloto_ambar', (.5555, .90, .7855, .90), 'ambar'); franja('piloto_blanco', (.40, .5545, .7855, .90), 'marcha'); pieza('piloto_junta', P, mete(PILOTO, -.002), 'y', -2.4, -1.8, .0008, .006, 'negro', lado=mete(PILOTO_L, -.002))
cubeta('panel_trasero', P, PANEL, 'y', -2.4, -1.9, .010, 'panel', 'panel')
dice('luces')

# --- paragolpes ---
def alza(o, S, lisas=24): normales(o, S, lisas)
pd = objeto('parachoques_delantero', solido(BD, 0, .004)); booleana(pd, prisma(pasoD, 'x', .3, 1.2)); TOMA = redondo([(0, .3805), (.600, .3835), (.600, .4515), (0, .4525)], [0, .034, .028, 0], 7); booleana(pd, prisma(TOMA, 'y', 1.4, 2.4))
zb = lambda z: lambda y: z + caeD(y, z); bandaD = [(1.555, .5105), (2.4, .5105), (2.4, .5245), (1.555, .5245)]; booleana(pd, prisma(bandaD, 'x', .2, 1.2)); booleana(pd, prisma(bandaD, 'x', -.1, .25))
pt = objeto('parachoques_trasero', solido(BT, 0, .004)); booleana(pt, prisma(pasoT, 'x', .3, 1.2))
pieza('junta_zaga', P, [(y, z + .010) for y, z in BORDE_T] + [(y, z - .030) for y, z in BORDE_T[::-1]], 'x', -.2, 1.2, -.0035, .004, 'junta', cortes=[(pasoT, 'x', .3, 1.2)])  # la línea oscura entre las dos piezas
bt = [(y, .5975 + caeT(y, .5975)) for y in (-2.4, -2.23, -2.16, -2.08, -1.98, -1.85, -1.70, -1.545)]; bandaT = bt + [(y, z - .0165) for y, z in bt[::-1]]; booleana(pt, prisma(bandaT, 'x', -.1, 1.2))
for o, B in ((pd, BD), (pt, BT)): limpia(o, B, 'dentro'); o.data.materials.clear(); o.data.materials.append(bpy.data.materials['pintura']); [setattr(f, 'material_index', 0) for f in o.data.polygons]; alza(o, B)
pieza('banda_delantera', BD, bandaD, 'x', -.1, 1.2, .0025, .012, 'moldura', [[(1.5, .5165), (2.4, .5165), (2.4, .5185), (1.5, .5185)]]); pieza('banda_delantera_fondo', BD, bandaD, 'x', -.1, 1.2, -.001, .004, 'junta'); pieza('banda_trasera', BT, bandaT, 'x', -.1, 1.2, .0025, .012, 'moldura')
cubeta('toma', BD, TOMA, 'y', 1.4, 2.4, .034, 'pintura', 'hondo'); pieza('toma_fondo', BD, [(0, .387), (.445, .388), (.445, .446), (0, .447)], 'y', 1.4, 2.4, -.031, .003, 'hueco'); pieza('toma_lama', BD, [(0, .4125), (.550, .4140), (.550, .4235), (0, .4235)], 'y', 1.4, 2.4, -.013, .018, 'pintura')
for x0, x1 in ((0, .004), (.173, .181), (.336, .344)): pieza('toma_poste', BD, [(x0, .383), (x1, .383), (x1, .450), (x0, .450)], 'y', 1.4, 2.4, -.016, .015, 'pintura')
for z in (.391, .3985, .406, .4305, .438, .4445): pieza('toma_costilla', BD, [(.447, z), (.588, z), (.588, z + .0035), (.447, z + .0035)], 'y', 1.4, 2.4, -.024, .010, 'pintura')

# --- piezas sueltas ---
def suelta(n, V, F, mat, lisas=35):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(v) for v in V], [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = objeto(n, me, mat); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(lisas)); me.normals_split_custom_set([tuple(c.vector) for c in me.corner_normals]); return o
def caja(n, c, t, mat, r=.01, giro=(0, 0, 0), seg=2, forma=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * t[0], v.co.y * t[1], v.co.z * t[2]))) for v in bm.verts]
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, min(t) * .49), segments=seg, profile=.5, affect='EDGES')
    M = Matrix.Translation(c) @ Matrix.Rotation(giro[2], 4, 'Z') @ Matrix.Rotation(giro[1], 4, 'Y') @ Matrix.Rotation(giro[0], 4, 'X')
    for v in bm.verts: v.co = M @ (Vector(forma(v.co)) if forma else v.co)
    V = [v.co.copy() for v in bm.verts]; bm.verts.index_update(); F = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); return suelta(n, V, F, mat, 40)
def tubo(n, p, r, mat, m=6):
    p = [Vector(q) for q in p]; V, F = [], []
    for i, q in enumerate(p):
        d = (p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized(); a = d.orthogonal().normalized() if not i else (a - d * a.dot(d)).normalized(); b = d.cross(a); R = r[i] if hasattr(r, '__len__') else r; V += [q + (a * math.cos(2 * math.pi * k / m) + b * math.sin(2 * math.pi * k / m)) * R for k in range(m)]
    for i in range(len(p) - 1): F += [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for k in range(m)]
    F += [list(range(m)), list(range(len(V) - m, len(V)))]; return suelta(n, V, F, mat, 50)
def sobre(S, x, z, lado):  # punto y normal de la superficie visto de frente (lado 1) o de atrás (-1)
    q = S.fina.rayo((abs(x), 5 * lado, z), (0, -lado, 0)); n = S.fina.normal(q); s = -1 if x < 0 else 1; return Vector((q.x * s, q.y, q.z)), Vector((n[0] * s, n[1], n[2]))
def marco(p, n, sube=.002): u = Vector((0, 0, 1)); d = u.cross(n).normalized(); u = n.cross(d).normalized(); return Matrix((( *d, ), (*u, ), (*n, ))).transposed().to_4x4(), p + n * sube
def texto(n, s, alto, ancho, p, nor, mat, grueso=.0015, inclina=0, sube=.002):
    c = bpy.data.curves.new(n, 'FONT'); c.body = s; c.extrude = grueso / 2; c.align_x = c.align_y = 'CENTER'; c.resolution_u = 3; c.shear = inclina; o = bpy.data.objects.new(n, c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); V = np.array([v.co for v in me.vertices]); lo, hi = V.min(0), V.max(0); k = (V - (lo + hi) / 2) * [ancho / (hi[0] - lo[0]), alto / (hi[1] - lo[1]), 1]
    R, q = marco(p, nor, sube); return suelta(n, [q + R.to_3x3() @ Vector(v) for v in k], [tuple(f.vertices) for f in me.polygons], mat)
def ovalo(n, p, nor, a, b):  # el óvalo de Ford: aro cromado, fondo azul y letras
    R, q = marco(p, nor, .0005); R = R.to_3x3(); m = 40; c = lambda k, h: [q + R @ Vector((a * k * math.cos(2 * math.pi * i / m), b * k * math.sin(2 * math.pi * i / m), h)) for i in range(m)]; L = [c(1, 0), c(1, .0035), c(.95, .0055), c(.86, .004)]; V = sum(L, []); F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(3) for j in range(m)]; suelta(n + '_aro', V, F, 'cromo'); suelta(n, c(.88, .0042), [list(range(m))], 'azul'); texto(n + '_letra', 'Ford', b * 1.0, a * 1.2, q + R @ Vector((0, 0, .0045)), Vector(R.col[2]), 'cromo', .0008, .25, 0)
solas = []  # lo que no se repite en el otro lado
def una(f, *a, **k): antes = set(coche.objects); r = f(*a, **k); solas.extend(o for o in coche.objects if o not in antes); return r

# molduras, tiradores, tapas y pilotitos del costado
MOLD = [(.965, .5295), (.965, .557), (-.200, .5575), (-.940, .5635), (-.932, .5355), (-.200, .5295)]; MA = [(-.2195, .50), (-.2255, .50), (-.2265, .60), (-.2195, .60)]; MB = [(.7975, .50), (.8055, .50), (.8085, .60), (.8015, .60)]
pieza('moldura', P, MOLD, 'x', .5, 1, .0075, .012, 'moldura', [MA, MB, pasoD]); pieza('moldura_filo', P, [(.965, .5425), (.965, .5450), (-.2, .5455), (-.935, .5515), (-.935, .5490), (-.2, .5430)], 'x', .5, 1, .0088, .004, 'negro', [MA, MB, pasoD]); pieza('moldura_vierte', P, [(.678, .8925), (.678, .902), (-.196, .9005), (-.1955, .8910)], 'x', .4, 1, .0045, .010, 'goma'); pieza('moldura_vierte2', P, [(-.319, .8925), (-.320, .9025), (-1.122, .9295), (-1.124, .9195)], 'x', .4, 1, .0045, .010, 'goma')
for n, y0, y1, z0, d in (('del', -.142, -.004, .749, .006), ('tras', -1.085, -.948, .770, .0025)): q = redondo([(y0, z0), (y1, z0 - d * .3), (y1, z0 + .0485 - d * .3), (y0, z0 + .0485)], .010, 4); pieza('tirador_' + n, P, q, 'x', .5, 1, .0015, .008, 'negro'); pieza('tirador_mano_' + n, P, mete(q, .0065), 'x', .5, 1, .013, .012, 'plastico')
TY, TZ_, TR = -1.598, .698, .046  # tapa redonda de la gasolina
aro = lambda y, z, r, m=16: [(y + r * math.cos(2 * math.pi * i / m), z + r * math.sin(2 * math.pi * i / m)) for i in range(m)]
pieza('cerradura', P, aro(-.130, .700, .0135), 'x', .5, 1, .0022, .006, 'negro'); pieza('cerradura_bombin', P, aro(-.130, .700, .0065), 'x', .5, 1, .0034, .006, 'cromo')
pieza('repetidor_base', P, redondo([(.831, .578), (.868, .578), (.868, .616), (.831, .616)], .005), 'x', .5, 1, .002, .006, 'negro'); pieza('repetidor', P, redondo([(.834, .581), (.865, .581), (.865, .613), (.834, .613)], .005), 'x', .5, 1, .0085, .010, 'repetidor'); pieza('escudo', P, redondo([(.842, .642), (.856, .642), (.858, .660), (.849, .669), (.840, .660)], .003), 'x', .5, 1, .002, .004, 'cromo')
TAPA = aro(TY, TZ_, TR, 40); una(pieza, 'tapa_gasolina', P, TAPA, 'x', .5, 1, .0006, .003, 'junta', [mete(TAPA, .003)]); una(pieza, 'tapa_cerco', P, aro(TY, TZ_, .031, 28), 'x', .5, 1, .0006, .003, 'junta', [aro(TY, TZ_, .0285, 28)]); una(pieza, 'tapa_cerradura', P, aro(TY, TZ_, .009), 'x', .5, 1, .002, .004, 'negro')
for x in (.255,): q = P.fina.rayo((x, 1.112, 2), (0, 0, -1)); caja('chorro', (q.x, q.y, q.z + .003), (.022, .014, .009), 'negro', .003)

# óvalos, letras y matrículas
p, n = sobre(P, 0, .604, 1); una(ovalo, 'ovalo_delantero', p + Vector((0, .003, 0)), n, .056, .0225); p, n = sobre(P, .459, .912, -1); una(ovalo, 'ovalo_trasero', p, n, .053, .0205)
p, n = sobre(P, -.432, .920, -1); una(texto, 'letras_orion', 'ORION', .0205, .112, sobre(P, -.480, .920, -1)[0], n, 'cromo', .002); una(texto, 'letras_ghia', 'Ghia', .026, .070, sobre(P, -.370, .920, -1)[0], n, 'cromo', .002, .35)
def matricula(n, y, z, lado, inc):
    nor = Vector((0, lado * math.cos(inc), math.sin(inc))); c = Vector((0, y, z)); caja(n, c, (.520, .008, .110), 'blanco', .003, (inc * lado, 0, 0)); texto(n + '_letra', 'M-2362-NF', .070, .440, c, nor, 'negro', .001, 0, .0046); caja(n + '_marco', c - nor * .005, (.532, .010, .122), 'negro', .004, (inc * lado, 0, 0))
una(matricula, 'matricula_delantera', 1.976, .311, 1, .02); una(caja, 'matricula_base', (0, 1.942, .311), (.536, .054, .114), 'pintura', .014, (0, 0, 0), 3); una(matricula, 'matricula_trasera', -2.128, .7525, -1, 0)
una(caja, 'cierre_maletero', (0, -2.133, .849), (.034, .020, .050), 'negro', .009); una(caja, 'cierre_bombin', (0, -2.1445, .857), (.014, .004, .014), 'cromo', .004); una(caja, 'gancho_tapa', (0, -2.205, .631), (.100, .060, .020), 'plastico', .006)
una(caja, 'luz_matricula', (0, -2.128, .822), (.16, .020, .012), 'negro', .004)

# retrovisores: escuadra de plástico, brazo y carcasa del color del coche
def casco(p):  # la carcasa se redondea por delante, cae hacia fuera y por detrás está cortada en plano
    x, y, z = p; y = max(y, -.031); k = (y + .031) / .093; return (x * (1 - .10 * k), y - .020 * (x / .09) ** 2 * k, z * (1 - .16 * k) + .006 * (x / .09))
plana = lambda g: lambda p: (p.x, min(g, max(-g, p.y)), p.z + .006 * (p.x / .09))
caja('retrovisor', (.848, .437, .984), (.176, .124, .122), 'pintura', .026, (0, 0, -.10), 5, casco); caja('retrovisor_borde', (.8445, .4055, .984), (.170, .070, .116), 'negro', .024, (0, 0, -.10), 4, plana(.002)); caja('retrovisor_espejo', (.8442, .4030, .984), (.156, .070, .102), 'cromo', .020, (0, 0, -.10), 4, plana(.0015))
tubo('retrovisor_brazo', [(.700, .535, .945), (.735, .512, .938), (.775, .482, .932), (.835, .462, .926)], [.030, .024, .018, .010], 'negro', 10)

# limpiaparabrisas, antena y rejilla
arr = lambda x, y, s=.0: (lambda q, n: Vector(q) + Vector(n) * s)(P.fina.rayo((abs(x), y, 2), (0, 0, -1)), P.fina.normal(P.fina.rayo((abs(x), y, 2), (0, 0, -1))) * np.array([math.copysign(1, x) if x else 1, 1, 1])) * 1
def en_luna(x, y, s): q = arr(x, y, s); q.x = math.copysign(abs(q.x), x) if x else q.x; return q
for i, (bx, by, ax, ay, hx0, hy0, hx1, hy1) in enumerate(((.565, .800, .165, .785, .42, .765, -.12, .828), (-.045, .905, -.42, .765, -.17, .825, -.60, .700))):
    una(tubo, f'limpia_brazo{i}', [en_luna(bx, by, .012), en_luna(bx * .7 + ax * .3, by * .7 + ay * .3, .024), en_luna(ax, ay, .022)], [.009, .006, .0045], 'negro', 6); una(tubo, f'limpia_escobilla{i}', [en_luna(hx0 + (hx1 - hx0) * t, hy0 + (hy1 - hy0) * t + .012 * math.sin(math.pi * t), .010) for t in np.linspace(0, 1, 9)], .0055, 'goma', 6); una(caja, f'limpia_eje{i}', en_luna(bx, by, .006), (.034, .034, .022), 'negro', .009)
q = P.fina.rayo((0, .172, 3), (0, 0, -1)); una(caja, 'antena_base', (0, .172, q.z + .008), (.024, .040, .024), 'negro', .008); una(tubo, 'antena', [(0, .168, q.z + .016), (0, -.02, q.z + .235), (0, -.21, q.z + .45)], [.0032, .0022, .0014], 'negro', 6)
for k in range(26): x = .030 + k * .0155; y = float(np.interp(x, [0, .17, .336, .50], [1.000, .982, .944, .893])); z = P.fina.rayo((x, y, 2), (0, 0, -1)).z - .0095; caja('lama', (x, y, z), (.0065, .042, .003), 'hueco', 0)
dice('detalles')

# --- bajos, pasos de rueda, talonera e interior ---
def hueco_rueda(n, arco, eje, x0):  # chapa de dentro del paso de rueda
    A = [(y, z) for y, z in arco]; V, F = [], []; m = len(A)
    for x in (None, .60, x0):
        for y, z in A: q = P.fina.rayo((2, y, z), (-1, 0, 0)) if x is None else None; X = (q.x - .010 if q else .79) if x is None else x; e = 1.0 if x is None else 1.03; V.append((X, eje + (y - eje) * e, .288 + (z - .288) * e))
    F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(2) for j in range(m - 1)]; c = len(V); V.append((x0, eje, .20)); F += [(2 * m + j, 2 * m + j + 1, c) for j in range(m - 1)]; me = bpy.data.meshes.new(n); me.from_pydata(V, [], F); o = objeto(n, me, 'hueco'); me.normals_split_custom_set([tuple(v.vector) for v in me.corner_normals]); return o
hueco_rueda('paso_delantero', arcoD, 1.2625, .44); hueco_rueda('paso_trasero', arcoT, -1.2625, .46)
def losa(n, p, z, mat): return suelta(n, [(x, y, z) for x, y in p], [list(range(len(p)))], mat)
losa('suelo', [(0, 1.86), (.44, 1.84), (.44, .86), (.690, .86), (.690, -.88), (0, -.88)], .2035, 'hueco'); suelta('suelo_tras', [(0, -.88, .2035), (.46, -.88, .2035), (.46, -1.62, .345), (.62, -1.66, .355), (.60, -2.06, .385), (0, -2.12, .385), (0, -1.62, .345)], [(0, 1, 2, 6), (6, 2, 3, 4, 5)], 'hueco'); pieza('fondo_del', BDf, [(0, .235), (.90, .235), (.90, .552), (0, .552)], 'y', 1.45, 2.4, -.045, .002, 'hueco', cortes=[(pasoD, 'x', .3, 1.2)]); pieza('fondo_tras', BTf, [(0, .372), (.90, .310), (.90, .60), (0, .625)], 'y', -2.4, -1.42, -.03, .002, 'hueco', cortes=[(pasoT, 'x', .3, 1.2)])
una(tubo, 'escape', [(-.47, -1.90, .345), (-.47, -2.04, .340), (-.47, -2.100, .325)], .019, 'disco', 12); una(caja, 'silencioso', (-.38, -1.84, .365), (.40, .20, .11), 'hueco', .04)
IN = lambda n, r, **k: pieza(n, P, r, 'x', .25, 1, -.030, .002, 'interior', **k); IN('forro_puertas', [(.74, .24), (-1.20, .24), (-1.20, .905), (-.2, .880), (.74, .885)], cortes=[(mete(pasoT, -.02), 'x', .2, 1.2)]); IN('forro_techo', [(.46, .885), (-1.20, .905), (-1.20, 1.45), (.46, 1.45)], huecos=[mete(V1, -.004), mete(V2, -.004)], cortes=[([(x, y) for x, y in mete(PARA[1:-1] + [(-.3, .238), (-.3, .925)], -.01)], 'z', .8, 1.5), (mete(LUNETA[1:-1] + [(-.3, -1.613), (-.3, -1.112)], -.01), 'z', .8, 1.5)])
pieza('forro_techo_centro', P, [(0, .20), (.26, .19), (.26, -1.05), (0, -1.09)], 'z', 1.2, 1.5, -.022, .002, 'interior')
caja('salpicadero', (.36, .64, .80), (.72, .34, .20), 'interior', .05); caja('salpicadero_alto', (.34, .74, .885), (.68, .30, .05), 'interior', .02); caja('bandeja', (.32, -1.36, .925), (.64, .40, .02), 'interior', .008); caja('tabique', (.36, .80, .55), (.72, .03, .60), 'interior', 0); caja('tabique2', (.23, -1.20, .60), (.46, .03, .62), 'interior', 0); una(caja, 'consola', (0, .28, .42), (.20, .70, .28), 'interior', .04)
def asiento(x, y): caja('asiento', (x, y + .02, .47), (.50, .50, .17), 'tela', .06, (.10, 0, 0), 3); caja('respaldo', (x, y - .27, .76), (.48, .14, .60), 'tela', .06, (.24, 0, 0), 3); caja('reposacabezas', (x, y - .375, 1.12), (.26, .085, .17), 'tela', .035, (.18, 0, 0), 3)
asiento(.36, .08); caja('banco', (.31, -.78, .47), (.62, .50, .18), 'tela', .05, (.08, 0, 0), 3); caja('banco_respaldo', (.31, -1.06, .77), (.62, .14, .55), 'tela', .05, (.30, 0, 0), 3)
def aro3(n, c, r, g, giro, mat, m=28, k=8):
    R = Matrix.Rotation(giro, 3, 'X'); V = [Vector(c) + R @ Vector(((r + g * math.cos(b)) * math.cos(a), g * math.sin(b), (r + g * math.cos(b)) * math.sin(a))) for a in np.linspace(0, 2 * math.pi, m, False) for b in np.linspace(0, 2 * math.pi, k, False)]; return suelta(n, V, [(i * k + j, i * k + (j + 1) % k, (i + 1) % m * k + (j + 1) % k, (i + 1) % m * k + j) for i in range(m) for j in range(k)], mat, 80)
una(aro3, 'volante', (-.36, .415, .845), .180, .014, -.42, 'interior'); una(caja, 'volante_centro', (-.36, .425, .842), (.17, .04, .13), 'interior', .02, (-.42, 0, 0)); una(tubo, 'columna', [(-.36, .43, .84), (-.36, .62, .76)], .03, 'interior', 8); una(caja, 'espejo_interior', (0, .335, 1.225), (.21, .03, .06), 'negro', .012, (.2, 0, 0)); una(tubo, 'espejo_interior_pie', [(0, .34, 1.24), (0, .36, 1.262)], .007, 'negro')
for x, y, z, r in REFL: tubo('bombilla_casquillo', [(x, y - .037, z), (x, y - .024, z)], .0095, 'faro', 14); tubo('bombilla', [(x, y - .025, z), (x, y - .006, z), (x, y - .002, z), (x, y, z)], [.0065, .0065, .005, .002], 'bombilla', 14)
p = sobre(BD, .437, .421, 1)[0]; una(caja, 'gancho', (p.x, p.y - .010, p.z), (.030, .034, .040), 'negro', .010); una(caja, 'gancho_ojo', (p.x, p.y + .008, p.z), (.014, .006, .018), 'disco', .003); dice('interior y bajos')

# --- lo del otro lado y las ruedas ---
for n, q in (('faro_cristal', (.348, .662, .565, .695)), ('inter_cristal', (.664, .775, .565, .695)), ('piloto_rojo', (.436, .80, .683, .785)), ('piloto_ambar', (.555, .80, .785, .856)), ('piloto_blanco', (.456, .555, .785, .856))): uv(n, *q)
for o in list(coche.objects):
    if o not in solas: espejo(o)
exec(open(os.path.join(AQUI, 'rueda.py'), encoding='utf8').read())

# --- guardar ---
tri = lambda l: sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in l); caja_ = [o for o in coche.objects if o.name.split('.')[0] not in {r.name.split('.')[0] for r in ruedas.objects}]
dice(f'caja: {tri(caja_)} triángulos en {len(caja_)} piezas; cada rueda: {tri(ruedas.objects)}'); [print('   ', o.name, tri([o])) for o in sorted([*caja_, *ruedas.objects], key=lambda o: -tri([o]))[:10]]
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(SALE), compress=True); dice('guardado', SALE)
if '--juego' in sys.argv:  # dos mallas, «caja» y «rueda», sin texturas: el juego pone sus materiales por el nombre (src/coche.js). Allí los ejes están 4 cm más atrás
    def junta(n, l, M):
        n_ = bpy.data.collections.new('salida_' + n); bpy.context.scene.collection.children.link(n_); q = [bpy.data.objects.new(n, o.data.copy()) for o in l]; [n_.objects.link(o) for o in q]
        for o in q:
            o.data.transform(M)
            if o.data.uv_layers: o.data.uv_layers[0].name = 'UVMap'
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in q]; bpy.context.view_layer.objects.active = q[0]; bpy.ops.object.join(); q[0].data.validate(); q[0].name = n; return q[0]
    l = [junta('rueda_juego', list(ruedas.objects), Matrix()), junta('caja_juego', caja_, Matrix.Translation((0, -.04, 0)))]; [o.select_set(True) for o in l]; g = os.path.join(T.RAIZ, 'public', 'datos', 'orion-ghia.glb')
    bpy.ops.export_scene.gltf(filepath=g, export_format='GLB', use_selection=True, export_image_format='NONE'); dice('para el juego', os.path.getsize(g) // 1024, 'KB')
