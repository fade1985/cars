# Piel lisa del Orion hecha desde cero: todas las cotas salen de cruzar las líneas de las seis fotos (medir/). Media carrocería, x >= 0.
# Ejes: +Y delante, +X derecha, metros, suelo en z = 0, ejes de las ruedas en y = ±1,2625.
import bpy, math
import numpy as np

def spl(p):  # curva por los puntos sin pasarse (cúbica monótona)
    p = sorted(p); x = np.array([a for a, _ in p], float); y = np.array([b for _, b in p], float); h = np.diff(x); d = np.diff(y) / h; m = np.zeros(len(x)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0: a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i])
    def f(t):
        if t <= x[0]: return float(y[0])
        if t >= x[-1]: return float(y[-1])
        i = int(np.searchsorted(x, t) - 1); s = (t - x[i]) / h[i]; return float((1 + 2 * s) * (1 - s) ** 2 * y[i] + s * (1 - s) ** 2 * h[i] * m[i] + s * s * (3 - 2 * s) * y[i + 1] + s * s * (s - 1) * h[i] * m[i + 1])
    return f
mez = lambda a, b, t: a + (b - a) * t
suave = lambda t: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, t)))

# costado: anchura en cada fila según la y
YS = [1.70, 1.5, 1.25, .95, .8, .3, -.25, -.7, -.95, -1.25, -1.5, -1.75, -1.93]
NERVIO = spl([(1.7, .722), (1.53, .733), (1.1, .741), (.8, .745), (.165, .756), (-.23, .764), (-.73, .774), (-1, .781), (-1.55, .791), (-1.96, .797)])
BORDE = spl([(1.70, .745), (1.6, .768), (1.4, .797), (1.2, .830), (1, .868), (.85, .895), (.75, .902), (.4, .899), (-.25, .895), (-.7, .908), (-1.18, .930), (-1.45, .930), (-1.7, .918), (-1.93, .900)])
FX = [[.700, .705, .705, .705, .705, .705, .705, .705, .705, .705, .705, .700, .690], [.755, .768, .772, .773, .773, .773, .773, .773, .773, .772, .770, .760, .740],
      [.768, .786, .792, .791, .790, .800, .806, .809, .810, .808, .800, .783, .755], [.777, .797, .804, .801, .799, .814, .822, .831, .834, .828, .813, .791, .759],
      [.776, .800, .810, .807, .805, .822, .831, .842, .845, .838, .821, .796, .761], [.765, .795, .809, .808, .807, .822, .831, .841, .845, .838, .821, .795, .760],
      [.752, .772, .793, .803, .804, .812, .817, .824, .825, .818, .804, .782, .751], [.745, .752, .768, .777, .776, .785, .793, .788, .785, .778, .768, .750, .724],
      [.736, .727, .737, .737, .732, .742, .748, .745, .740, .728, .720, .710, .693]]
FX[7] = [a * .64 + b * .36 + .003 for a, b in zip(FX[7], FX[8])]  # la fila de encima del nervio, más cerca del borde
FX = [spl(list(zip(YS, f))) for f in FX]
FZ = [lambda y: .20, lambda y: .30, lambda y: .40, lambda y: .50, lambda y: .595, lambda y: NERVIO(y) - .06, NERVIO, lambda y: mez(NERVIO(y), BORDE(y), .68), BORDE]
# morro y zaga en planta, de la esquina al eje; lo que se retranquean con la altura y la altura de cada fila
MORRO = [(.777, 1.70), (.765, 1.745), (.743, 1.780), (.712, 1.808), (.661, 1.838), (.59, 1.863), (.475, 1.891), (.33, 1.912), (.165, 1.922), (0, 1.926)]
ZAGA = [(.764, -1.93), (.749, -1.982), (.728, -2.025), (.700, -2.056), (.650, -2.082), (.585, -2.098), (.475, -2.111), (.33, -2.121), (.165, -2.129), (0, -2.132)]
MZ = [[.21, .30, .40, .50, .595, .662, .712, .733, .745]] + [[.21, .30, .40, .50, *f] for f in ([.590, .652, .700, .724, .738], [.583, .642, .688, .714, .730], [.576, .632, .676, .704, .722], [.570, .622, .664, .693, .712], [.565, .614, .654, .684, .703], [.560, .604, .642, .670, .690], [.555, .592, .624, .650, .668], [.553, .588, .618, .642, .660], [.552, .587, .617, .641, .659])]
ZZ = [[.21, .30, .40, .50, .595, .737, .797, .848, t] for t in (.900, .905, .912, .920, .932, .938, .942, .945, .947, .948)]
MO = spl([(.21, .035), (.40, .01), (.57, 0), (.62, .015), (.69, .044), (.745, .075)]); ZO = spl([(.21, .05), (.45, .01), (.6, 0), (.85, 0), (.88, .008), (.91, .025), (.948, .058)])
# capó y maletero: eje y junta con las aletas
CAPO = spl([(1.915, .659), (1.865, .700), (1.76, .748), (1.58, .805), (1.37, .862), (1.17, .902), (1.03, .920), (.95, .924)]); JCAPO = spl([(1.80, .712), (1.769, .735), (1.697, .768), (1.589, .796), (1.394, .830), (1.22, .852), (1.02, .874), (.826, .902)])
MALET = spl([(-1.62, 1.004), (-1.7, 1.001), (-1.82, .994), (-1.95, .984), (-2.045, .968), (-2.09, .948)]); JMAL = spl([(-1.5, .986), (-1.6, .973), (-1.7, .967), (-1.8, .962), (-1.9, .959), (-2.0, .953), (-2.07, .934)])
# cristales: canto (x, y, z) de abajo arriba y eje (y, z)
PARAB = [(.687, .756, .921), (.656, .658, .995), (.625, .551, 1.071), (.592, .437, 1.149), (.559, .315, 1.231), (.526, .180, 1.313)]; PARABC = [(.950, .921), (.24, 1.324)]
LUN = [(.668, -1.470, .985), (.655, -1.345, 1.045), (.628, -1.235, 1.133), (.592, -1.128, 1.232), (.551, -1.030, 1.314)]; LUNC = [(-1.612, 1.004), (-1.105, 1.348)]
TX = spl([(.18, .526), (0, .532), (-.337, .537), (-.6, .541), (-.851, .546), (-1.03, .551)]); TZ = spl([(.18, 1.312), (.03, 1.337), (-.15, 1.353), (-.337, 1.360), (-.6, 1.360), (-.851, 1.349), (-1.03, 1.314)]); TC = spl([(.24, 1.324), (.085, 1.353), (-.15, 1.380), (-.4, 1.391), (-.65, 1.391), (-.9, 1.378), (-1.105, 1.348)])

def por(L, h): t = np.linspace(0, 1, len(L)); return np.array([spl(list(zip(t, c)))(h) for c in np.array(L, float).T])
def contorno(C, k, z, O, lado):  # punto k del borde en planta a la altura z; en la esquina manda el costado
    p = np.array(C[k], float); q = np.array(C[k + 1]) if k < 9 else np.array((-C[8][0], C[8][1])); r = np.array(C[k - 1]) if k else np.array((C[0][0] + .01, C[0][1] - .06 * lado)); d = (q - r) / np.linalg.norm(q - r); n = np.array((-d[1], d[0])); n = n if n[1] * lado > 0 else -n
    y0 = C[0][1]; dx = spl([(FZ[i](y0), FX[i](y0)) for i in range(9)])(z) - C[0][0]; t = n[1] ** 2 if k else 0; n = n if k else np.array((1., 0)); p = p - n * mez(-dx, O(z), t); return float(p[0]), float(p[1])

def objetivo():
    est = [('capo', 1.655, 1.862), ('capo', 1.56, 1.76), ('capo', 1.42, 1.58), ('capo', 1.24, 1.37), ('capo', 1.05, 1.17), ('capo', .88, 1.03)] + [('par', h) for h in (0, .25, .5, .75, 1)] + [('techo', a, b) for a, b in ((.0, .03), (-.22, -.22), (-.48, -.50), (-.74, -.80))] + [('lun', h) for h in (1, .75, .5, .25, 0)] + [('malet', a, b) for a, b in ((-1.56, -1.72), (-1.67, -1.83), (-1.78, -1.95), (-1.875, -2.04))]
    T = [[(*contorno(MORRO, k, MZ[k][8], MO, 1), MZ[k][8]) for k in range(10)]]; ys = [1.70]
    for e in est:
        if e[0] in ('par', 'lun'): E = por(PARAB if e[0] == 'par' else LUN, e[1]); c = PARABC if e[0] == 'par' else LUNC; C = np.array(c[0]) * (1 - e[1]) + np.array(c[1]) * e[1]; C[1] += (.002 if e[0] == 'par' else .010) * 4 * e[1] * (1 - e[1]); y0 = E[1]
        else: y0 = e[1]
        zb = BORDE(y0); xb = FX[8](y0); f = [(xb, y0, zb)]; yk = lambda x, x0: mez(e[2], y0, (x / x0) ** 2.2)
        if e[0] in ('capo', 'malet'):
            J, Z = (JCAPO, CAPO) if e[0] == 'capo' else (JMAL, MALET); xs = .664 if e[0] == 'capo' else mez(.628, .598, (-1.56 - y0) / .31); ye = yk(xs, xb); zs = J(ye); zc = Z(e[2])
            for t in (.30, .56, .79): x = mez(xb, xs, t); f.append((x, yk(x, xb), zs - (zs - zb) * (1 - t) ** 1.8))
            f += [(x, yk(x, xb), zc - (zc - zs) * (x / xs) ** 2.4) for x in np.array((1, .92, .755, .52, .26, 0)) * xs]
        else:
            if e[0] == 'techo': E = np.array((TX(y0), y0, TZ(y0))); C = np.array((e[2], TC(e[2])))
            alto = E[2] - zb; a = suave((alto - .02) / .2); rect = lambda z: mez(xb, E[0], (z - zb) / alto) + .010 * a * math.sin(math.pi * min(1, (z - zb) / alto)); 
            for t, u in ((0, .32), (1 / 3, .58), (2 / 3, .80)): z = zb + (.032 * a + alto * .32 * (1 - a) if t == 0 else alto * mez(u, t, a)); f.append((rect(z) + (.004 * a if t == 0 else 0), y0, z))
            f.append(tuple(E)); w = .10 if e[0] == 'techo' else .0
            for q in (.92, .755, .52, .26, 0): u = q ** 2.2; z = mez(C[1], E[2], q ** (2.6 if e[0] != 'techo' else 3.2)); f.append((E[0] * q, mez(C[0], y0, u), z))
        T.append(f); ys.append(y0)
    T.append([(*contorno(ZAGA, k, ZZ[k][8], ZO, -1), ZZ[k][8]) for k in range(10)]); ys.append(-1.93); S = []
    for r in range(8): S.append([(*contorno(MORRO, k, MZ[k][r], MO, 1), MZ[k][r]) for k in range(9, 0, -1)] + [(FX[r](y), y, FZ[r](y)) for y in ys] + [(*contorno(ZAGA, k, ZZ[k][r], ZO, -1), ZZ[k][r]) for k in range(1, 10)])
    return S, T

def malla(nivel=3, vueltas=5):
    S, T = objetivo(); K, E = 10, len(T); v = []
    def p(q): v.append(q); return len(v) - 1
    s = [[p(q) for q in f] for f in S]; t = [[p(q) for q in f] for f in T]; caras = []; filas = s + [[t[0][k] for k in range(K - 1, 0, -1)] + [t[i][0] for i in range(E)] + [t[-1][k] for k in range(1, K)]]
    for a, b in zip(filas, filas[1:]): caras += [(a[j], b[j], b[j + 1], a[j + 1]) for j in range(len(a) - 1)]
    for a, b in zip(t, t[1:]): caras += [(a[k], a[k + 1], b[k + 1], b[k]) for k in range(K - 1)]
    meta = np.array(v, float); caja = meta.copy(); eje = np.abs(meta[:, 0]) < 1e-6; me = bpy.data.meshes.new('jaula'); me.from_pydata([tuple(q) for q in v], [], caras); me.shade_smooth(); ob = bpy.data.objects.new('jaula', me); bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('Espejo', 'MIRROR'); m.merge_threshold = 1e-4; m.use_clip = True; m = ob.modifiers.new('Suavizar', 'SUBSURF'); m.levels = m.render_levels = nivel; m.boundary_smooth = 'ALL'
    def pon(q): me.vertices.foreach_set('co', q.ravel()); me.update(); ob.update_tag(); bpy.context.view_layer.update()
    for i in range(vueltas):
        pon(caja); ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = np.empty(len(ev.data.vertices) * 3); ev.data.vertices.foreach_get('co', q); d = meta - q.reshape(-1, 3)[:len(v)]; d[eje, 0] = 0; caja += d * .85
    print(f'  piel: error medio {np.linalg.norm(d, axis=1).mean() * 1000:.2f} mm, máximo {np.linalg.norm(d, axis=1).max() * 1000:.1f}'); pon(caja); return ob
if __name__ == '__main__':  # solo la piel, para mirarla
    import sys; bpy.ops.wm.read_factory_settings(use_empty=True); c = bpy.data.collections.new('PIEL'); bpy.context.scene.collection.children.link(c); o = malla(); bpy.context.scene.collection.objects.unlink(o); c.objects.link(o); m = bpy.data.materials.new('p'); m.diffuse_color = (.35, .4, .5, 1); m.metallic = .3; m.roughness = .3; m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.1, .16, .25, 1); b.inputs['Metallic'].default_value = .5; b.inputs['Roughness'].default_value = .22; o.data.materials.append(m)
    dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).data; bad = sum(1 for f in me.polygons if f.normal.dot(f.center - __import__('mathutils').Vector((0, max(-1.6, min(1.4, f.center.y)), .55))) < 0); [print('   ', [round(q, 3) for q in f.center]) for f in list(f for f in me.polygons if f.center.x > 0 and f.normal.dot(f.center - __import__('mathutils').Vector((0, max(-1.6, min(1.4, f.center.y)), .55))) < 0)[::12]]; print('caras del revés', bad, 'de', len(me.polygons)); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
