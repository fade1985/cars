# Herramientas para cortar la piel: contornos planos que se proyectan sobre una superficie y sacan de ella huecos, juntas y piezas.
import bpy, bmesh, json, math, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
EJE = {'x': (1, 2, 0), 'y': (0, 2, 1), 'z': (0, 1, 2)}  # vista de costado (Y, z), de frente (x, z) y desde arriba (x, Y)
destino = None; MATS = {}

def objeto(nombre, me, mat=None):
    o = bpy.data.objects.new(nombre, me); destino.objects.link(o)
    if mat: me.materials.clear(); me.materials.append(bpy.data.materials[mat])
    return o
def de_bm(bm, nombre='x'): me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free(); return me
def aplicar(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); v = o.data; o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(v); return o

class Superficie:  # malla abierta con sus normales buenas (de otra más fina, si se da)
    def __init__(s, me, fina=None):
        s.v = np.array([v.co for v in me.vertices]); s.c = [tuple(p.vertices) for p in me.polygons]; s.cen = np.array([p.center for p in me.polygons]); s.fina = fina or s
        if fina is None: s.n = np.array([v.normal for v in me.vertices]); s.bvh = BVHTree.FromPolygons([Vector(p) for p in s.v], s.c)
        else: s.n = np.array([fina.normal(p) for p in s.v])
    def normal(s, p):  # normal suave en el punto más cercano
        q, _, i, _ = s.bvh.find_nearest(Vector(p)); c = s.c[i]; w = np.array([1 / (1e-9 + (Vector(s.v[j]) - q).length_squared) for j in c]) if len(c) < 3 else pesos(q, [s.v[j] for j in c]); n = (np.array([s.n[j] for j in c]) * w[:, None]).sum(0); return n / np.linalg.norm(n)
    def rayo(s, o, d): q, *_ = s.bvh.ray_cast(Vector(o), Vector(d)); return q

def pesos(p, c):  # coordenadas de valor medio en un polígono
    p = np.array(p); s = [np.array(q) - p for q in c]; r = [max(np.linalg.norm(q), 1e-9) for q in s]; n = len(c); t = []
    for i in range(n): j = (i + 1) % n; a = math.acos(max(-1, min(1, float(s[i] @ s[j]) / (r[i] * r[j])))); t.append(math.tan(min(a, 3.12) / 2))
    w = np.array([(t[i - 1] + t[i]) / r[i] for i in range(n)]); return w / w.sum()

def redondo(p, r, n=4):  # polígono con las esquinas matadas; r, un radio o uno por esquina
    p = [np.array(q, float) for q in p]; s = []; R = r if hasattr(r, '__len__') else [r] * len(p)
    for i, q in enumerate(p):
        a, b = p[i - 1] - q, p[(i + 1) % len(p)] - q; la, lb = np.linalg.norm(a), np.linalg.norm(b); k = min(R[i], la * .49, lb * .49)
        if k < 1e-5: s.append(tuple(q)); continue
        A, B = q + a / la * k, q + b / lb * k
        for j in range(n + 1): t = j / n; s.append(tuple(A * (1 - t) ** 2 + q * 2 * t * (1 - t) + B * t * t))
    return s
def curva(p, n, cerrada=False):  # cúbica natural por los puntos, repartida por igual
    p = np.array(p, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; m = len(p); h = np.diff(t); A = np.eye(m); b = np.zeros_like(p)
    for i in range(1, m - 1): A[i, i - 1:i + 2] = h[i - 1], 2 * (h[i - 1] + h[i]), h[i]; b[i] = 6 * ((p[i + 1] - p[i]) / h[i] - (p[i] - p[i - 1]) / h[i - 1])
    M = np.linalg.solve(A, b)
    def f(x): i = min(m - 2, max(0, int(np.searchsorted(t, x) - 1))); a, c = t[i + 1] - x, x - t[i]; return (M[i] * a ** 3 + M[i + 1] * c ** 3) / (6 * h[i]) + (p[i] / h[i] - M[i] * h[i] / 6) * a + (p[i + 1] / h[i] - M[i + 1] * h[i] / 6) * c
    F = np.array([f(x) for x in np.linspace(0, t[-1], 400)]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(F, axis=0), axis=1))]; return [tuple(np.array([np.interp(x, L, F[:, k]) for k in range(p.shape[1])])) for x in np.linspace(0, L[-1], n + 1)]
def desplaza(p, d, cerrado=True):  # corre un contorno hacia su derecha
    p = np.array(p, float); n = len(p); s = []
    for i in range(n):
        a = p[i] - p[i - 1] if cerrado or i else p[1] - p[0]; b = p[(i + 1) % n] - p[i] if cerrado or i < n - 1 else a
        if not cerrado and i == 0: a = b
        a, b = (q / max(np.linalg.norm(q), 1e-9) for q in (a, b)); m = np.array((a[1] + b[1], -a[0] - b[0])); l = np.linalg.norm(m); m = m / l if l > 1e-6 else np.array((a[1], -a[0])); s.append(tuple(p[i] + m * d / max(.35, float(m @ (a[1], -a[0])))))
    return s
def area(p): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, [*p[1:], p[0]])) / 2
def mete(p, d):  # encoge (o agranda, si es negativo) un contorno corriendo sus lados; los que desaparecen se quitan
    if area(p) < 0: p = p[::-1]
    p = [np.array(q, float) for i, q in enumerate(p) if np.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 1e-6]; L = []
    for a, b in zip(p, p[1:] + p[:1]): t = (b - a) / np.linalg.norm(b - a); L.append((a + np.array((-t[1], t[0])) * d, t))
    while True:
        v = []
        for (a, t), (b, u) in zip([L[-1]] + L[:-1], L): k = t[0] * u[1] - t[1] * u[0]; v.append(a + t * (((b - a)[0] * u[1] - (b - a)[1] * u[0]) / k) if abs(k) > 1e-5 else b)
        largo = [float((v[(i + 1) % len(v)] - v[i]) @ L[i][1]) for i in range(len(L))]; i = int(np.argmin(largo))
        if largo[i] > -1e-7 or len(L) < 4: return [(float(q[0]), float(q[1])) for q in v]
        L.pop(i)
def cinta(l, w): return desplaza(l, w / 2, False) + desplaza(l, -w / 2, False)[::-1]

def prisma(p, eje, a, b):
    i, j, k = EJE[eje]; bm = bmesh.new(); f = []
    for z in (a, b):
        l = []
        for q in p: c = [0, 0, 0]; c[i], c[j], c[k] = q[0], q[1], z; l.append(bm.verts.new(c))
        f.append(l)
    bm.faces.new(f[0]); bm.faces.new(f[1][::-1])
    for q in range(len(p)): r = (q + 1) % len(p); bm.faces.new((f[0][r], f[0][q], f[1][q], f[1][r]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return de_bm(bm)

def booleana(o, me, op='DIFFERENCE'):  # prueba varios métodos hasta que el resultado tiene sentido
    c = bpy.data.objects.new('cortador', me); bpy.context.scene.collection.objects.link(c); antes = o.data.copy(); n = len(antes.polygons); q = np.array([v.co for v in me.vertices]); lo, hi = q.min(0) - 1e-3, q.max(0) + 1e-3
    for solver, propio in (('MANIFOLD', False), ('EXACT', False), ('EXACT', True)):
        m = o.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.solver = solver; m.object = c; m.use_self = propio; aplicar(o); k = len(o.data.polygons)
        if op == 'INTERSECT': v = np.array([v.co for v in o.data.vertices]); bien = k > 4 and (v > lo).all() and (v < hi).all()
        else: bien = k > max(4, n * .05)
        if bien: break
        print(f'    corte de {o.name} con {solver} descartado: {n} → {k}'); o.data = antes.copy()
    else: print(f'    AVISO: {o.name} se queda sin cortar')
    bpy.data.objects.remove(c); bpy.data.meshes.remove(me); bpy.data.meshes.remove(antes); return o

def topes(S):  # cuánto grosor cabe hacia dentro en cada punto sin que la cara interior se cruce en los pliegues
    if getattr(S, 'topes', None) is None:
        S.topes = np.full(len(S.v), 1.)
        for i, (p, n) in enumerate(zip(S.v, S.n)): d = S.v - p; q = (d * d).sum(1); h = -(d @ n); k = (q > 1e-10) & (q < .0036) & (h > 1e-6); S.topes[i] = max(.0008, .45 * (q[k] / (2 * h[k])).min()) if k.any() else 1
    return S.topes
def solido(S, fuera, grueso, caras=None):  # la superficie con grosor, cerrada
    caras = S.c if caras is None else caras; us = sorted({i for c in caras for i in c}); bm = bmesh.new(); A = {i: bm.verts.new(S.v[i] + S.n[i] * fuera) for i in us}; T = topes(S); B = {i: bm.verts.new(S.v[i] + S.n[i] * (fuera - min(grueso, T[i]))) for i in us}; ar = {}
    for i in us:  # en el eje del coche nada se sale del plano
        if abs(S.v[i][0]) < 1e-5: A[i].co.x = B[i].co.x = 0
    for c in caras:
        bm.faces.new([A[i] for i in c]); bm.faces.new([B[i] for i in reversed(c)]).material_index = 1
        for a, b in zip(c, c[1:] + c[:1]): ar[(a, b)] = 1
    for a, b in ar:
        if (b, a) not in ar: bm.faces.new((A[b], A[a], B[a], B[b])).material_index = 2
    return de_bm(bm)

def cerca(S, p, eje, a, b, margen=.09):  # caras de la superficie que puede tocar un contorno
    i, j, k = EJE[eje]; q = np.array(p); lo, hi = q.min(0) - margen, q.max(0) + margen; c = S.cen; ok = (c[:, i] > lo[0]) & (c[:, i] < hi[0]) & (c[:, j] > lo[1]) & (c[:, j] < hi[1]) & (c[:, k] > a - margen) & (c[:, k] < b + margen); return [S.c[t] for t in np.nonzero(ok)[0]]

def limpia(o, S, quita, da_vuelta=False, sup=None):  # quita: 'dentro', 'fuera' o nada; y deja fuera las tapas del eje
    bm = bmesh.new(); bm.from_mesh(o.data); fuera = []; bmesh.ops.dissolve_degenerate(bm, dist=1e-6, edges=bm.edges)
    for f in bm.faces:
        c = f.calc_center_median()
        if all(abs(v.co.x) < 2e-5 for v in f.verts) or f.calc_area() < 1e-10: fuera.append(f); continue
        d = float(np.dot(S.fina.normal(c), f.normal)); f.material_index = 0 if d > .8 else 1 if d < -.8 else 2
        if (quita == 'dentro' and d < -.8) or (quita == 'fuera' and d > .8): fuera.append(f)
    bmesh.ops.delete(bm, geom=fuera, context='FACES')
    if da_vuelta: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free(); return o

def pieza(nombre, S, p, eje, a, b, fuera, grueso, mat, huecos=(), quita='dentro', lado=None, cortes=()):  # trozo de la superficie recortado con un contorno; `lado`, otro contorno visto de costado
    o = objeto(nombre, solido(S, fuera, grueso, cerca(S, p, eje, a, b))); booleana(o, prisma(p, eje, a, b), 'INTERSECT')
    if lado: booleana(o, prisma(lado, 'x', -.2, 1.2), 'INTERSECT')
    for h in huecos: booleana(o, prisma(h, eje, a, b))
    for q in cortes: booleana(o, prisma(*q))
    limpia(o, S, quita); o.data.materials.clear(); [o.data.materials.append(bpy.data.materials[mat]) for _ in range(1)]
    for f in o.data.polygons: f.material_index = 0
    o['sup'] = 1; normales(o, S); return o
def cubeta(nombre, S, p, eje, a, b, hondo, pared, fondo, lado=None):  # hueco con paredes y fondo
    o = objeto(nombre, solido(S, 0, hondo, cerca(S, p, eje, a, b))); booleana(o, prisma(p, eje, a, b), 'INTERSECT')
    if lado: booleana(o, prisma(lado, 'x', -.2, 1.2), 'INTERSECT')
    limpia(o, S, 'fuera', True); o.data.materials.clear(); o.data.materials.append(bpy.data.materials[pared]); o.data.materials.append(bpy.data.materials[fondo])
    for f in o.data.polygons: f.material_index = 1 if f.material_index == 1 else 0
    normales(o, S); return o
def surco(o, S, l, eje, a, b, w, hondo):  # canal poco profundo
    p = cinta(l, w); t = objeto('s', solido(S, .01, .01 + hondo, cerca(S, p, eje, a, b))); booleana(t, prisma(p, eje, a, b), 'INTERSECT'); me = t.data.copy(); bpy.data.objects.remove(t); return booleana(o, me)

def normales(o, S, lisas=35):  # normales de la superficie sin cortar en lo que sigue siendo superficie; lo demás, por ángulo
    me = o.data; me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(lisas)); base = [tuple(n.vector) for n in me.corner_normals]; sale = list(base); mem = {}
    for f in me.polygons:
        n = S.fina.normal(f.center); d = float(np.dot(n, f.normal))
        if abs(d) < .86: continue
        s = 1 if d > 0 else -1
        for i in f.loop_indices:
            v = me.loops[i].vertex_index
            if v not in mem: mem[v] = S.fina.normal(me.vertices[v].co)
            sale[i] = tuple(mem[v] * s)
    me.normals_split_custom_set(sale)

def espejo(o, junta=True):  # sin `junta`, solo la copia del otro lado
    bm = bmesh.new(); bm.from_mesh(o.data); bm.free(); me = o.data; n = [tuple(c.vector) for c in me.corner_normals]; V = [tuple(v.co) for v in me.vertices]; m = len(V); eje = {i: i for i, v in enumerate(V) if abs(v[0]) < 2e-5}; mapa = []; W = [(0 if i in eje else v[0], v[1], v[2]) for i, v in enumerate(V)]
    for i, v in enumerate(V):
        if i in eje: mapa.append(i)
        else: mapa.append(len(W)); W.append((-v[0], v[1], v[2]))
    F, N, I = [], [], []
    for p in me.polygons: F.append(tuple(p.vertices)); N += [n[i] for i in p.loop_indices]; I.append(p.material_index)
    for p in me.polygons: F.append(tuple(mapa[i] for i in reversed(p.vertices))); N += [(-n[i][0], n[i][1], n[i][2]) for i in reversed(p.loop_indices)]; I.append(p.material_index)
    q = bpy.data.meshes.new(me.name); q.from_pydata(W, [], F); [q.materials.append(x) for x in me.materials]; q.polygons.foreach_set('material_index', I); q.polygons.foreach_set('use_smooth', [True] * len(F)); 
    if me.uv_layers:
        a = [tuple(d.uv) for d in me.uv_layers[0].data]; b = [a[i] for p in me.polygons for i in reversed(p.loop_indices)]; l = q.uv_layers.new(name='UVMap'); [setattr(d, 'uv', t) for d, t in zip(l.data, a + b)]
    q.normals_split_custom_set(N); o.data = q; return o

def doble(p, eje, a, b, lado):  # prisma recortado por otro contorno visto de costado
    o = objeto('doble', prisma(p, eje, a, b)); booleana(o, prisma(lado, 'x', -.3, 1.4), 'INTERSECT'); me = o.data.copy(); bpy.data.objects.remove(o); return me

def dibujo(mat, pinta, w=256, h=128, alfa=False):  # textura pequeña hecha con números; `pinta(u, v)` devuelve color y, si acaso, opacidad
    v, u = np.mgrid[0:h, 0:w]; r = pinta((u + .5) / w, (v + .5) / h); px = np.ones((h, w, 4)); px[..., :len(r)] = np.stack([np.broadcast_to(c, (h, w)) for c in r], -1); im = bpy.data.images.new('tex_' + mat, w, h, alpha=alfa); im.pixels.foreach_set(px.astype(np.float32).ravel()); im.pack()
    m = bpy.data.materials[mat]; t = m.node_tree; b = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'); n = t.nodes.new('ShaderNodeTexImage'); n.image = im; t.links.new(n.outputs[0], b.inputs['Base Color'])
    if alfa: t.links.new(n.outputs[1], b.inputs['Alpha'])
def uv(n, x0, x1, z0, z1):  # estira la textura sobre una pieza vista de frente
    me = bpy.data.objects[n].data; l = me.uv_layers.new(name='UVMap')
    for i, c in enumerate(me.loops): q = me.vertices[c.vertex_index].co; l.data[i].uv = ((q.x - x0) / (x1 - x0), (q.z - z0) / (z1 - z0))
