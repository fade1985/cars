"""Prepara el Honda Civic: modelos/civic_tripo.glb -> public/datos/civic.glb

    python3 tools/civic.py

De Tripo sale una sola malla de 487.000 triángulos, con todo pegado, en forma de cuña (el morro, 27 cm más estrecho que la zaga)
y con los reflejos de las fotos pintados en la chapa. Aquí se corrige la forma, se recortan ruedas, lunas, faros y pilotos por el
contorno medido, se aligera y se repinta. Se puede repetir: siempre parte del original.
Medidas en metros: x a la derecha, y arriba, el morro mira a -z. Los contornos están tomados con el coche ya sin cuña pero antes de
`encajar`, que lo estira a la batalla real. En el canal rojo de la textura de metal y rugosidad va la máscara que lee src/orion.js.
"""
import io, json, subprocess
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
N = 2048
LARGO, ALTO, BATALLA = 4.248, 1.452, 2.635  # el alto, sin contar lo que sube el coche al apoyar las ruedas nuevas
EJES, BUJE, SUBE = (-1.296, 1.300), .3005, .0095  # centros de las ruedas en la malla de Tripo
PINTURA, RUG, MET = np.array([164., 171, 176]), 96., 108.  # la chapa en la textura; src/civic.js la tiñe
paso = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
espejo = lambda l: l + [(-x, y) for x, y in reversed(l)]  # contorno simétrico a partir de su mitad derecha

# --- contornos. De costado (z, y); de frente y de atrás (x, y); desde arriba (x, z)
PUERTA_D = [(-.660, .902), (-.5, .914), (0, .945), (.178, .957), (.262, 1.318), (.18, 1.312), (.1, 1.307), (0, 1.299), (-.1, 1.285), (-.2, 1.264), (-.3, 1.231), (-.4, 1.188), (-.5, 1.140), (-.6, 1.088), (-.660, 1.053)]
PUERTA_T = [(.364, .992), (.6, 1.011), (.872, 1.033), (.874, 1.207), (.82, 1.260), (.765, 1.306), (.72, 1.325), (.6, 1.331), (.398, 1.330)]
MARCO = [(-1.0, .938), (-.8, 1.036), (-.67, 1.106), (-.5, 1.187), (-.35, 1.252), (-.2, 1.297), (0, 1.329), (.2, 1.341), (.5, 1.347), (.7, 1.342), (.77, 1.326), (.85, 1.260), (.9, 1.215), (1.0, 1.122), (1.036, 1.058), (1.0, 1.041), (.5, .998), (0, .948), (-.5, .902), (-.68, .886), (-.9, .892)]
PARABRISAS = [(0, -.345), (.3, -.327), (.505, -.288), (.628, -1.05), (.4, -1.122), (0, -1.175), (-.4, -1.122), (-.628, -1.05), (-.505, -.288), (-.3, -.327)]
SALPICADERO = [(0, -.330), (.3, -.312), (.522, -.268), (.668, -1.075), (.66, -1.175), (.5, -1.243), (.3, -1.300), (0, -1.335), (-.3, -1.300), (-.5, -1.243), (-.66, -1.175), (-.668, -1.075), (-.522, -.268), (-.3, -.312)]
LUNETA = espejo([(.36, 1.190), (.480, 1.218), (.538, 1.32), (.580, 1.45), (.572, 1.53), (.52, 1.62), (.42, 1.715), (.28, 1.785), (0.001, 1.815)])
LUNETA_FUERA = espejo([(.40, 1.165), (.520, 1.200), (.575, 1.32), (.612, 1.45), (.606, 1.54), (.55, 1.65), (.45, 1.745), (.29, 1.815), (0.001, 1.845)])
LUNETA_BAJA = espejo([(.001, 1.076), (.42, 1.084), (.535, 1.103), (.575, 1.135), (.55, 1.163), (.47, 1.176), (.001, 1.176)])
LUNETA_BAJA_FUERA = espejo([(.001, 1.043), (.40, 1.052), (.52, 1.068), (.648, 1.110), (.628, 1.165), (.55, 1.19), (.001, 1.20)])
FARO_FRENTE = espejo([(.001, .533), (.1, .537), (.30, .566), (.37, .573), (.55, .600), (.73, .633), (.86, .655), (.86, .7035), (.6, .690), (.4, .676), (.001, .672)])
FARO_LADO = [(-1.565, .7035), (-1.62, .668), (-1.70, .643), (-1.80, .624), (-1.92, .602), (-2.0, .582), (-2.2, .40), (-2.2, .80), (-1.98, .715), (-1.8, .7035)]
PILOTO_ATRAS = espejo([(.001, .857), (.2, .862), (.395, .873), (.41, .878), (.65, .888), (.90, .896), (.90, 1.0), (.001, .993)])
PILOTO_LADO = [(1.440, .950), (1.47, .968), (1.52, .985), (1.6, .996), (1.7, .999), (1.95, .995), (2.2, .990), (2.2, .80), (2.02, .860), (2.01, .874), (1.82, .889), (1.6, .897), (1.52, .908), (1.47, .930)]
PARRILLA = espejo([(.001, .252), (.575, .252), (.560, .288), (.47, .375), (.41, .394), (.001, .397)])
ANTINIEBLA = [(.758, .402), (.592, .388), (.735, .272), (.752, .300)]
FALDON = espejo([(.001, .10), (.80, .10), (.80, .262), (.745, .300), (.70, .345), (.62, .408), (.56, .428), (.001, .432)])
JUNTAS = [[(-.900, .890), (-.905, .860), (-.935, .725), (-.920, .600), (-.900, .480), (-.895, .250)], [(.262, .945), (.235, .860), (.225, .700), (.215, .550), (.217, .250)], [(1.036, 1.050), (1.080, 1.000), (1.110, .930), (1.100, .800), (1.090, .735)]]  # puertas (z, y)
PORTON = [(.655, 1.110), (.675, 1.000), (.665, .880), (.640, .750), (.600, .620), (.565, .555), (.540, .540), (0, .533)]  # (x, y)
CAPO = [(.530, -1.930), (.620, -1.600), (.670, -1.350), (.685, -1.180)]  # (x, z)
ESCAPE = [(.605, .365), (.745, .262), (.535, .262)]
RETROVISOR = [(.822, 1.030), (.826, .930), (.850, .918), (.93, .928), (.975, .955), (.985, .985), (.965, 1.025), (.92, 1.046), (.85, 1.050)]


# --- lectura y escritura
def leer(ruta):
    b = ruta.read_bytes(); n = int.from_bytes(b[12:16], 'little'); j = json.loads(b[20:20 + n]); datos = b[28 + n:]
    trozo = lambda i: datos[(v := j['bufferViews'][i]).get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    def accesor(i):
        a = j['accessors'][i]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        return np.frombuffer(trozo(a['bufferView']), {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']], a['count'] * n, a.get('byteOffset', 0)).reshape(-1, n)
    p = j['meshes'][0]['primitives'][0]; at = p['attributes']; imagen = lambda i: np.asarray(Image.open(io.BytesIO(trozo(j['images'][j['textures'][i]['source']]['bufferView']))).convert('RGB')).astype(float)
    m = j['materials'][p['material']]['pbrMetallicRoughness']
    return *[accesor(at[k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')], accesor(p['indices']).reshape(-1, 3).astype(np.int64), imagen(m['baseColorTexture']['index'])


class Glb:
    def __init__(s): s.datos = b''; s.j = dict(asset=dict(version='2.0', generator='tools/civic.py'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], accessors=[], bufferViews=[]); s.mats = {}
    def vista(s, b, **o): s.datos += b'\0' * (-len(s.datos) % 4); s.j['bufferViews'].append(dict(buffer=0, byteOffset=len(s.datos), byteLength=len(b), **o)); s.datos += b; return len(s.j['bufferViews']) - 1
    def pon(s, a, tipo): a = np.asarray(a); s.j['accessors'].append(dict(bufferView=s.vista(a.tobytes(), target=34963 if tipo == 'SCALAR' else 34962), componentType={'f': 5126, 'H': 5123, 'I': 5125}[a.dtype.char.replace('L', 'I')], count=len(a), type=tipo, **(dict(min=a.min(0).tolist(), max=a.max(0).tolist()) if tipo == 'VEC3' else {}))); return len(s.j['accessors']) - 1
    def imagen(s, b, mime): s.j['images'].append(dict(bufferView=s.vista(b), mimeType=mime)); s.j['textures'].append(dict(source=len(s.j['images']) - 1, sampler=0)); return dict(index=len(s.j['textures']) - 1)
    def material(s, nombre, color=(1, 1, 1, 1), metal=0., rug=1., mapa=None, mr=None, luz=None, **o):
        p = dict(baseColorFactor=list(color), metallicFactor=metal, roughnessFactor=rug); m = dict(name=nombre, pbrMetallicRoughness=p, **o)
        if mapa: p['baseColorTexture'] = mapa
        if mr: p['metallicRoughnessTexture'] = mr
        if luz: m['emissiveTexture'] = luz; m['emissiveFactor'] = [1, 1, 1]
        s.mats[nombre] = len(s.j['materials']); s.j['materials'].append(m)
    def prim(s, mat, P, Q, I, U=None):
        usa, I = np.unique(I, return_inverse=True); I = I.reshape(-1); at = dict(POSITION=s.pon(P[usa].astype('<f4'), 'VEC3'), NORMAL=s.pon(Q[usa].astype('<f4'), 'VEC3'))
        if U is not None: at['TEXCOORD_0'] = s.pon(U[usa].astype('<f4'), 'VEC2')
        return dict(attributes=at, indices=s.pon(I.astype('<u2' if len(usa) < 65536 else '<u4'), 'SCALAR'), material=s.mats[mat])
    def nodo(s, nombre, prims=None, hijos=None):
        n = dict(name=nombre)
        if prims: s.j['meshes'].append(dict(name=nombre, primitives=prims)); n['mesh'] = len(s.j['meshes']) - 1
        if hijos: n['children'] = hijos
        s.j['nodes'].append(n); return len(s.j['nodes']) - 1
    def guardar(s, ruta, raices):
        s.j['scenes'][0]['nodes'] = raices; s.datos += b'\0' * (-len(s.datos) % 4); s.j['buffers'] = [dict(byteLength=len(s.datos))]
        t = json.dumps(s.j, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4); u4 = lambda n: n.to_bytes(4, 'little')
        ruta.write_bytes(b'glTF' + u4(2) + u4(28 + len(t) + len(s.datos)) + u4(len(t)) + b'JSON' + t + u4(len(s.datos)) + b'BIN\0' + s.datos)


# --- forma
def sin_cuna(P, Q):  # media vuelta, a tamaño real, y cada rebanada a su ancho: de 1,61 m delante y 1,88 detrás a 1,75 y 1,77
    x, y, z = P.T * LARGO; k = (1.09 - .935) / 3; s = .935 + (z + 1.7) * k; e = ALTO / y.max()
    n = np.stack([-Q[:, 0] / s, Q[:, 1] / e, -(Q[:, 2] - x * k / s * Q[:, 0])], 1)
    return np.stack([-x * s, y * e, -z], 1), n / np.linalg.norm(n, axis=1, keepdims=True)


def encajar(P):  # a la batalla real, sin cambiar el largo; y arriba lo que levantan las ruedas nuevas
    P = P.copy(); z = P[:, 2]; m = sum(EJES) / 2; k = BATALLA / (EJES[1] - EJES[0]); f = LARGO / 2
    P[:, 2] = np.interp(z, [-f, EJES[0], EJES[1], f], [-f, m + (EJES[0] - m) * k, m + (EJES[1] - m) * k, f]); P[:, 1] += SUBE; return P


def al_borde(u, v, pts, margen=.05):  # distancia con signo al polígono: positiva dentro. Lejos de él no se mide: -1
    pts = np.array(pts, float); a, b = pts.min(0) - margen, pts.max(0) + margen; cerca = (u > a[0]) & (u < b[0]) & (v > a[1]) & (v < b[1])
    if not cerca.all(): d = np.full(u.shape, -1.); d[cerca] = al_borde(u[cerca], v[cerca], pts) if cerca.any() else 0; return d
    d = np.full(u.shape, 9.); dentro = np.zeros(u.shape, bool)
    for (x0, y0), (x1, y1) in zip(pts, np.roll(pts, -1, 0)):
        l = (x1 - x0) ** 2 + (y1 - y0) ** 2
        if l < 1e-12: continue
        t = np.clip(((u - x0) * (x1 - x0) + (v - y0) * (y1 - y0)) / l, 0, 1); d = np.minimum(d, np.hypot(u - x0 - t * (x1 - x0), v - y0 - t * (y1 - y0)))
        with np.errstate(divide='ignore', invalid='ignore'): dentro ^= ((y0 > v) != (y1 > v)) & (u < (x1 - x0) * (v - y0) / (y1 - y0) + x0)
    return np.where(dentro, d, -d)


def a_linea(u, v, pts):  # distancia a una línea quebrada
    d = np.full(u.shape, 9.)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]): t = np.clip(((u - x0) * (x1 - x0) + (v - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1); d = np.minimum(d, np.hypot(u - x0 - t * (x1 - x0), v - y0 - t * (y1 - y0)))
    return d


def alisar(P, Q, I):  # quita a las normales el ruido de Tripo, que en la chapa se vería como abolladuras, sin tocar aristas ni juntas
    w = soldar(P); n = w.max() + 1; q = np.zeros((n, 3)); np.add.at(q, w, Q); T = w[I]; ar = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); ar = np.unique(ar[:, 0] * n + ar[:, 1]); i, j = ar // n, ar % n; una = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9); q = una(q)
    for _ in range(70): k = np.exp((np.einsum('ij,ij->i', q[i], q[j]) - 1) / .002); q = una(q + np.stack([np.bincount(i, k * q[j, e], n) + np.bincount(j, k * q[i, e], n) for e in range(3)], 1))
    return q[w]


def zonas(P, Q):  # distancia a cada pieza: positiva dentro
    x, y, z = P.T; nx, ny, nz = Q.T; ax = np.abs(x); si = lambda c, d: np.where(c, d, -1.)
    costado = (np.abs(nx) > .35) & (ax < .80) & (ax > .4)
    return dict(
        marco=np.maximum.reduce([si((np.abs(nx) > .2) & (ax < .80) & (ax > .4), al_borde(z, y, MARCO)), si((y > .9) & (z < -.2), al_borde(x, z, SALPICADERO)),
                                 si((ny > .15) & (y > 1.1) & (z > 1.0) & ~((ax < .03) & (z < 1.2)), al_borde(x, z, LUNETA_FUERA)), si((z > 1.6) & (nz > .2) & (ny > -.3) & (y < 1.18), al_borde(x, y, LUNETA_BAJA_FUERA))]),
        vidrio=np.maximum.reduce([si(costado, al_borde(z, y, PUERTA_D)), si(costado, al_borde(z, y, PUERTA_T)), si((ny > .3) & (y > .9), al_borde(x, z, PARABRISAS)),
                                  si((ny > .3) & (y > 1.1) & (z > 1.0), al_borde(x, z, LUNETA)), si((nz > .3) & (z > 1.6) & (ny > -.2), al_borde(x, y, LUNETA_BAJA))]),
        faro=si((z < -1.5) & (y > .5) & (y < .75), np.minimum(al_borde(x, y, FARO_FRENTE), al_borde(z, y, FARO_LADO))),
        piloto=si((z > 1.4) & (y > .8) & (y < 1.05), np.minimum(al_borde(x, y, PILOTO_ATRAS), al_borde(z, y, PILOTO_LADO))))


def rueda_de(P, z0, r):  # la rueda de Tripo va aplastada contra el suelo: abajo se sale del círculo
    x, y, z = P[:, :3].T; return np.minimum(np.maximum(r - np.hypot(z - z0, y - BUJE), np.minimum(.42 - np.abs(z - z0), .15 - y)), np.abs(x) - .52)


def cortar(V, I, f):  # parte los triángulos por donde f vale 0; devuelve los de dentro y los de fuera
    f = np.where(np.abs(f) < 2e-4, 2e-4, f); s = f[I] > 0; n = s.sum(1); mixto = (n == 1) | (n == 2); M = I[mixto]; sm = s[mixto]
    solo = np.where(sm.sum(1) == 1, sm.argmax(1), (~sm).argmax(1)); k = np.arange(len(M)); a, b, c = M[k, solo], M[k, (solo + 1) % 3], M[k, (solo + 2) % 3]; dentro = sm[k, solo]
    ar = np.sort(np.concatenate([np.stack([a, b], 1), np.stack([a, c], 1)]), 1); uni, inv = np.unique(ar, axis=0, return_inverse=True); inv = inv.reshape(-1); i, j = uni.T
    t = (f[i] / (f[i] - f[j]))[:, None]; nuevo = V[i] + (V[j] - V[i]) * t; ab, ac = len(V) + inv[:len(M)], len(V) + inv[len(M):]
    punta, resto = np.stack([a, ab, ac], 1), np.concatenate([np.stack([ab, b, c], 1), np.stack([ab, c, ac], 1)]); d2 = np.concatenate([dentro, dentro])
    return np.concatenate([V, nuevo]), np.concatenate([I[n == 3], punta[dentro], resto[~d2]]), np.concatenate([I[n == 0], punta[~dentro], resto[d2]])


def aligerar(V, I, quedan, error, *pesos):
    datos = np.array([len(V), len(I)], '<u4').tobytes() + I.astype('<u4').tobytes() + V[:, :3].astype('<f4').tobytes() + V[:, 3:8].astype('<f4').tobytes()
    r = subprocess.run(['node', RAIZ / 'tools/orion_lejos.mjs', *map(str, (quedan, error, *pesos))], input=datos, stdout=subprocess.PIPE, check=True, cwd=RAIZ).stdout
    return np.frombuffer(r, '<u4').reshape(-1, 3).astype(np.int64)


def soldar(P): _, inv = np.unique(np.round(P, 6), axis=0, return_inverse=True); return inv.reshape(-1)


def hondura(P, Q, I):  # cuánto se hunde cada vértice respecto a sus vecinos: marca juntas y ranuras
    w = soldar(P); n = w.max() + 1; p = np.zeros((n, 3)); p[w] = P; q = np.zeros((n, 3)); np.add.at(q, w, Q); q /= np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-9)
    T = w[I]; ar = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); ar = ar[ar[:, 0] != ar[:, 1]]; a = np.concatenate([ar[:, 0], ar[:, 1]]); b = np.concatenate([ar[:, 1], ar[:, 0]])
    d = p[b] - p[a]; h = np.bincount(a, (d * q[a]).sum(1) / np.maximum(np.linalg.norm(d, axis=1), 1e-9), n) / np.maximum(np.bincount(a, minlength=n), 1)
    return h[w]


# --- pintura
def desplegar(V, U, I):  # lo que vale cada columna de V en cada píxel de la textura
    sale = np.zeros((N, N, V.shape[1]), 'f4'); hay = np.zeros((N, N), bool); W = U * N - .5; T = W[I]; lo = np.floor(T.min(1)).astype(int); lado = (np.ceil(T.max(1)).astype(int) - lo).max(1) + 1
    a, b, c = T[:, 0], T[:, 1], T[:, 2]; d = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); vale = np.abs(d) > 1e-9; antes = 0
    for k in (3, 4, 6, 8, 12, 16, 32, 64, 256):
        cu = np.flatnonzero(vale & (lado > antes) & (lado <= k)); antes = k; gy, gx = np.mgrid[0:k, 0:k].reshape(2, -1)
        for g in np.array_split(cu, max(1, len(cu) * k * k // 4_000_000 + 1)):
            if not len(g): continue
            X, Y = lo[g, :1] + gx, lo[g, 1:] + gy; A, B, C, D = a[g], b[g], c[g], d[g][:, None]
            u = ((B[:, 1:] - C[:, 1:]) * (X - C[:, :1]) + (C[:, :1] - B[:, :1]) * (Y - C[:, 1:])) / D; v = ((C[:, 1:] - A[:, 1:]) * (X - C[:, :1]) + (A[:, :1] - C[:, :1]) * (Y - C[:, 1:])) / D; w = 1 - u - v
            m = (u >= -.02) & (v >= -.02) & (w >= -.02) & (X >= 0) & (Y >= 0) & (X < N) & (Y < N); t = I[g][np.nonzero(m)[0]]; y, x = Y[m], X[m]
            sale[y, x] = u[m][:, None] * V[t[:, 0]] + v[m][:, None] * V[t[:, 1]] + w[m][:, None] * V[t[:, 2]]; hay[y, x] = True
    return sale, hay


def pintar(P, Q, honda, C):  # color, metal y rugosidad, y luz de cada píxel
    x, y, z = P.T; nx, ny, nz = Q.T; ax = np.abs(x); clara = C.mean(1); n = len(x); gris = clara[:, None].repeat(3, 1); zona = zonas(P, Q); faro, piloto = zona['faro'], zona['piloto']
    K = np.tile(PINTURA, (n, 1)); M = np.tile([255., RUG, MET], (n, 1)); E = np.zeros((n, 3)); mix = lambda a, b, t: a + (np.asarray(b, float) - a) * np.asarray(t)[:, None]
    def pon(s, color, rug, metal=0., mascara=.5):
        K[s] = np.asarray(color, float)[s] if np.ndim(color) == 2 else color; M[s] = 255 * mascara, rug, metal
    grieta = paso(.10, .34, honda); K = mix(K, [20., 21, 22], .92 * grieta)
    NEGRO = (19., 20, 21)

    linea = np.where((np.abs(nx) > .5) & (ax > .6) & (ax < .92) & (y < 1.05), np.minimum.reduce([a_linea(z, y, l) for l in JUNTAS]), 9.); linea = np.where((z > 1.6) & (nz > .15) & (y < 1.12), np.minimum(linea, a_linea(ax, y, PORTON)), linea)
    linea = np.where((ny > .4) & (z < -1.1) & (y > .67), np.minimum(linea, a_linea(ax, z, CAPO)), linea); K = mix(K, [26., 27, 28], .9 * paso(.0040, .0014, linea))

    # morro: parrilla de panal, antinieblas y bajos
    frente = (z < -1.6) & (nz < .3); s = frente & (al_borde(x, y, PARRILLA) > 0); pon(s, np.outer(34 - 26 * paso(.0, .25, honda), [1, 1.02, 1.05]), 140, 0, .3)
    d = al_borde(ax, y, ANTINIEBLA); s = frente & (d > 0); pon(s, np.outer(np.clip(clara * .8 + 60, 60, 205) * (.35 + .65 * paso(.006, .012, d)), [1, 1, 1.02]), 40)
    pon(frente & (y < .185), NEGRO, 170)

    # zaga: faldón, catadióptricos, escapes y filo cromado
    atras = (z > 1.72) & (nz > -.4); s = atras & (al_borde(x, y, FALDON) > 0); pon(s, np.outer(30 - 20 * paso(.0, .25, honda), [1, 1.02, 1.05]), 150, 0, .3)
    s = atras & (ax > .335) & (ax < .492) & (y > .284) & (y < .306); pon(s, (120., 8, 12), 50)
    d = al_borde(ax, y, ESCAPE); pon(atras & (np.abs(d) < .006), (170., 173, 176), 60, 230); s = atras & (y > .216) & (y < .243) & (ax < .52) & (nz > .1); pon(s, (150., 153, 156), 80, 200)
    pon((z > 1.6) & (nz > .2) & (ax < .275) & (y > .694) & (y < .836), NEGRO, 130)  # hueco de la matrícula

    # retrovisores y manillas
    d = al_borde(ax, y, RETROVISOR); pon((ax > .80) & (nz > .5) & (y > .85) & (d > -.02), NEGRO, 130); pon((ax > .80) & (nz > .5) & (d > 0), (150., 158, 164), 12, 255)
    pon((z > -.100) & (z < .172) & (y > .782) & (y < .862) & (ax > .845) & (clara > 60) & (np.abs(nx) > .1), (188., 191, 194), 55, 215)

    # faros: óptica plateada con dos focos redondos; en medio, la parrilla transparente con la marca, que sí sale bien en las fotos
    f = np.where(zona['faro'] > -.0015, 1, 0) > 0; aro = lambda cx, cy, r: np.hypot(ax - cx, (y - cy) * 1.05) - r
    lente = np.tile([96., 101, 106], (n, 1)) * (.75 + .5 * paso(.60, .70, y))[:, None]
    for cx, cy, r in ((.50, .637, .030), (.625, .658, .027)): a = aro(cx, cy, r); lente = mix(lente, [205., 209, 212], paso(.007, .003, np.abs(a))); lente = mix(lente, [52., 57, 64], paso(.0, -.004, a)); lente = mix(lente, [225., 230, 235], paso(-.45 * r, -.75 * r, a))
    lente = mix(lente, [196., 112, 40], .75 * paso(.715, .73, ax) * paso(.80, .785, ax)); lente = mix(lente, [30., 32, 34], paso(.007, .002, faro))
    centro = np.clip((gris - 90) * 1.25 + 70, 26, 225) * (1 - .5 * paso(.1, .4, honda))[:, None]; medio = paso(.004, -.004, ax - (.30 + (y - .56) * .55)); K[f] = mix(lente, centro, medio)[f]; M[f] = 127, 30, 60
    corte = np.abs(ax - (.305 + (y - .56) * .55)) < .004; pon(f & corte, (24., 25, 27), 60); E[f] = (lente * (paso(-.2, -.7, aro(.50, .637, .030) / .030) + paso(-.2, -.7, aro(.625, .658, .027) / .027))[:, None] * (1 - medio)[:, None])[f]

    # pilotos: banda roja de lado a lado, marcha atrás blanca, ámbar en la aleta y la marca en el centro
    p = piloto > -.0015; estria = 1 - .10 * (np.abs((y / .011) % 1 - .5) < .2); rojo = np.tile([150., 9, 16], (n, 1)) * (.72 + .4 * paso(.88, .95, y) * paso(1.0, .96, y))[:, None]
    bloque = paso(-.003, .003, ax - (.405 + (y - .875) * .50)); banda = mix(rojo * .74, rojo * 1.12, bloque)
    d = np.minimum(np.minimum(ax - .262, .405 + (y - .885) * .5 - .012 - ax), np.minimum(y - .888, .926 - y)); banda = mix(banda, [206., 208, 206], paso(-.001, .002, d)); marcha = paso(-.004, 0, d)
    ambar = al_borde(z, y, [(1.505, .948), (1.54, .925), (1.68, .918), (1.655, .962), (1.56, .965)]); lateral = np.abs(nx) > .5; banda = mix(banda, [206., 96, 20], paso(-.003, .003, ambar) * lateral); claro = al_borde(z, y, [(1.70, .905), (1.80, .900), (1.775, .985), (1.70, .985)]); banda = mix(banda, [150., 120, 122], .7 * paso(-.004, .004, claro) * lateral)
    banda *= estria[:, None]; marca = (ax < .062) & (y > .865) & (y < .972) & (C.min(1) > 105); banda[marca] = np.clip(gris[marca] * 1.15, 120, 225); filo = paso(.001, .006, piloto); banda = mix(np.full_like(banda, 16.), banda, filo) * (1 - .6 * paso(.12, .4, honda))[:, None]
    ranura = np.abs(ax - (.405 + (y - .875) * .50)) < .0035; banda[ranura] = 16; K[p] = banda[p]; M[p] = 127, 38, 0; E[p] = (np.array([170., 0, 0]) * (bloque * filo * (1 - marcha) * (ambar < -.003) * paso(1.60, 1.72, z) * estria)[:, None])[p]

    # huecos: pasos de rueda y bajos
    r = np.minimum(np.hypot(z - EJES[0], y - BUJE), np.hypot(z - EJES[1], y - BUJE)); pon((r < .352) & (y < .70) & ((np.abs(nx) < .85) | (r < .335)), (8., 8, 9), 240, 0, 0)
    pon((ny < -.3) & (y < .235) & (np.abs(z) < 1.9) | (y < .172) | (y < .235) & (ax < .74) & (np.abs(z) < 1.75), (9., 9, 10), 235, 0, 0)
    return K, M, E


def matricula():  # con una vocal: ese formato no se matricula, así que no es la de nadie
    a = Image.new('RGBA', (1024, 224), (236, 237, 234, 255)); d = ImageDraw.Draw(a); d.rounded_rectangle((3, 3, 1020, 220), 18, outline=(24, 25, 27, 255), width=6); d.rounded_rectangle((8, 8, 98, 215), 12, fill=(22, 62, 150, 255))
    letra = next((f for f in ('bahnschrift.ttf', 'arialbd.ttf', 'DejaVuSans-Bold.ttf') if _hay(f))); f = ImageFont.truetype(letra, 178)
    d.text((53, 178), 'E', (240, 240, 240, 255), ImageFont.truetype(letra, 60), anchor='ms')
    for k in range(12): t = k * np.pi / 6; cx, cy = 53 + 27 * np.sin(t), 72 - 27 * np.cos(t); d.ellipse((cx - 4, cy - 4, cx + 4, cy + 4), fill=(250, 208, 20, 255))
    for t, cx in (('2008', 350), ('SAN', 800)): d.text((cx, 176), t, (24, 25, 27, 255), f, anchor='ms')
    return a


def _hay(f):
    try: ImageFont.truetype(f, 20); return True
    except OSError: return False


def placa(P, Q, cy, ancho, alto, delante):  # la matrícula, pegada a la malla: sigue la inclinación del hueco
    s = -1 if delante else 1; x, y, z = P.T; q = (np.abs(x) < ancho * .5) & (np.abs(y - cy) < alto * .47) & (Q[:, 2] * s > .4) & (z * s > 1.8)
    k, c = np.polyfit(y[q], z[q], 1); xs = np.linspace(-1, 1, 9); borde = np.array([[u * ancho / 2, cy + v * alto / 2, 0] for v in (-1, 1) for u in xs])
    borde[:, 2] = k * borde[:, 1] + c + s * ((s * (z[q] - k * y[q] - c)).max() + .002)  # plana, por delante de todo lo que haya
    I = [(i, i + 1, i + 10) if t else (i, i + 10, i + 9) for i in range(8) for t in (1, 0)]; I = np.array(I) if not delante else np.array(I)[:, ::-1]
    n = np.array([0, -k * s, s]) / np.hypot(k, 1); U = np.array([[(u * s + 1) / 2, 1 - v] for v in (0, 1) for u in xs]); return borde, np.tile(n, (18, 1)), U, I


def goma(r=.310, llanta=.207, ancho=.205):  # neumático torneado; hacia +x, la cara de fuera
    h = ancho / 2; perfil = np.array([(-h + .012, llanta - .004), (-h + .002, llanta + .02), (-h, .262), (-h + .008, .291), (-h + .024, r - .004), (-h + .05, r)] + [(-.03, r), (-.029, r - .006), (-.022, r - .006), (-.021, r), (.021, r), (.022, r - .006), (.029, r - .006), (.03, r)] + [(h - .05, r), (h - .024, r - .004), (h - .008, .291), (h, .262), (h - .002, llanta + .02), (h - .012, llanta - .004), (h - .040, llanta - .012)])
    t = np.linspace(0, 2 * np.pi, 49); g = np.gradient(perfil, axis=0); n = np.stack([-g[:, 1], g[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True); m = len(perfil)
    P = np.array([[x, p * np.cos(a), p * np.sin(a)] for a in t for x, p in perfil]); Q = np.array([[nx, q * np.cos(a), q * np.sin(a)] for a in t for nx, q in n])
    I = [q for i in range(48) for k in range(m - 1) for q in ((i * m + k, i * m + k + 1, (i + 1) * m + k), (i * m + k + 1, (i + 1) * m + k + 1, (i + 1) * m + k))]; I = np.array(I)
    a, b, c = P[I].transpose(1, 0, 2); mal = (np.cross(b - a, c - a) * Q[I[:, 0]]).sum(1) < 0; I[mal] = I[mal][:, ::-1]; return P, Q, I


def main():
    P, Q, U, I, color = leer(RAIZ / 'modelos/civic_tripo.glb'); P, Q = sin_cuna(P, Q); honda = hondura(P, Q, I); Q = alisar(P, Q, I)

    # textura
    mapa, hay = desplegar(np.hstack([P, Q, honda[:, None]]), U, I); q = mapa[hay].astype(float); q[:, 3:6] /= np.maximum(np.linalg.norm(q[:, 3:6], axis=1, keepdims=True), 1e-9)
    K, M, E = [np.zeros((N, N, 3)) for _ in range(3)]; partes = [pintar(t[:, :3], t[:, 3:6], t[:, 6], c) for t, c in zip(np.array_split(q, 8), np.array_split(color[hay], 8))]
    K[hay], M[hay], E[hay] = [np.concatenate(l) for l in zip(*partes)]
    # la llanta es la delantera izquierda de Tripo, sin los reflejos: metal claro y huecos oscuros
    enllanta = np.zeros((N, N), bool); x, y, z = q[:, :3].T; enllanta[hay] = (np.minimum(np.hypot(z - EJES[0], y - BUJE), np.hypot(z - EJES[1], y - BUJE)) < .222) & (np.abs(x) > .6)
    g = cv2.GaussianBlur(color.mean(2), (0, 0), 1.2)[enllanta]; t = paso(70, 125, g)[:, None]; K[enllanta] = [14., 14, 15] * (1 - t) + np.array([178., 181, 184]) * t * (.8 + .2 * paso(110, 200, g))[:, None]; M[enllanta] = np.hstack([np.full_like(t, 127), 200 - 120 * t, 200 * t])
    _, e = cv2.distanceTransformWithLabels((~hay).astype('u1'), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); orden = np.zeros(e.max() + 1, int); orden[e[hay]] = np.flatnonzero(hay); cerca = orden[e]  # los bordes del mosaico se estiran, para que no se cuele el vecino
    fina = np.zeros((N, N, 3)); fina[hay] = 127.5 + 127.5 * q[:, 3:6]  # las normales de la malla sin aligerar: con ellas la chapa refleja lisa
    K, M, E, fina = [t.reshape(-1, 3)[cerca] for t in (K, M, E, fina)]
    def jpeg(t, n, calidad): s = io.BytesIO(); Image.fromarray(np.clip(t, 0, 255).astype('u1')).resize((n, n), Image.LANCZOS).save(s, 'JPEG', quality=calidad, subsampling=0, optimize=True); return s.getvalue()

    # piezas: se cortan, y se aligeran todas juntas para que sigan casando
    V = np.hstack([P, Q, U]); llanta = None
    for z0 in EJES:
        V, dentro, I = cortar(V, I, rueda_de(V, z0, .336 if z0 < 0 else .346))
        if z0 < 0: llanta = dentro[(V[dentro][:, :, 0] < 0).all(1)]
    piezas = {}
    for k in ('vidrio', 'marco', 'faro', 'piloto'): V, piezas[k], I = cortar(V, I, zonas(V[:, :3], V[:, 3:6])[k])
    piezas['chapa'] = I; W, J, cual, base = [], [], [], 0
    for k, t in piezas.items(): usa, t = np.unique(t, return_inverse=True); W.append(V[usa]); J.append(t.reshape(-1, 3) + base); cual += [k] * len(usa); base += len(usa)
    W, J, cual = np.concatenate(W), np.concatenate(J), np.array(cual); J = aligerar(W, J, 30000, .002, .05, .2); print({k: int((cual[J[:, 0]] == k).sum()) for k in piezas})
    chapa = J[cual[J[:, 0]] == 'chapa']; lejos = aligerar(W, chapa, 12000, .02, .1, .3)

    # forro: la chapa de alrededor de las lunas, vista por dentro
    x, y, z = W[:, :3].T; s = (y > .87) & (z > -1.12) & (z < 1.9) & (np.abs(x) < .79); f = aligerar(W, chapa[s[chapa].all(1)], 4000, .008, .02, 0)[:, ::-1]; F = W[:, :3] - W[:, 3:6] * .010

    # llanta: solo la cara de fuera, centrada en su eje y mirando a +x
    fuera = np.abs(V[llanta.reshape(-1), 0]).max(); w = V.copy(); w[:, 1] -= BUJE; w[:, 2] -= EJES[0]; r = np.hypot(w[:, 1], w[:, 2]); buena = (r < .2165) & (w[:, 0] < -.665); R = aligerar(w, llanta[buena[llanta].all(1)], 5200, .003)
    cara = np.abs(w[R.reshape(-1), 0]).max(); w[:, [0, 2]] *= -1; w[:, [3, 5]] *= -1; w[:, 0] += .092 - cara; print('cara de la rueda', round(fuera, 3), 'llanta', len(R))

    g = Glb(); c, m = g.imagen(jpeg(K, N, 88), 'image/jpeg'), g.imagen(jpeg(M, N, 82), 'image/jpeg'); l, nn = g.imagen(jpeg(E, N // 2, 85), 'image/jpeg'), g.imagen(jpeg(np.round(fina), N, 94), 'image/jpeg'); s = io.BytesIO(); matricula().save(s, 'PNG', optimize=True); r = g.imagen(s.getvalue(), 'image/png')
    g.material('chapa', mapa=c, mr=m, metal=1., normalTexture=nn); g.material('piloto', mapa=c, mr=m, metal=1., luz=l, normalTexture=nn); g.material('faro', mapa=c, mr=m, metal=1., luz=l, normalTexture=nn); g.material('forro', (.045, .047, .05, 1), rug=.95)
    g.material('vidrio', (.012, .018, .02, .62), metal=0., rug=.04, alphaMode='BLEND', doubleSided=True); g.material('negro', (.012, .013, .014, 1), rug=.8, doubleSided=True); g.material('rotulos', mapa=r, rug=.45); g.material('goma', (.016, .016, .018, 1), rug=.88); g.material('tapacubos', mapa=c, mr=m, metal=1., doubleSided=True)
    X, Qn, Uv = encajar(W[:, :3]), W[:, 3:6], W[:, 6:8]; Xf = encajar(F); pieza = lambda nombre, mat, t, con=True: g.nodo(nombre, [g.prim(mat, X, Qn, t, Uv if con else None)])
    hijos = [pieza('carroceria', 'chapa', chapa), pieza('lejos', 'chapa', lejos), pieza('faros', 'faro', J[cual[J[:, 0]] == 'faro']), pieza('pilotos', 'piloto', J[cual[J[:, 0]] == 'piloto']), g.nodo('marcos', [g.prim('negro', X, Qn, J[cual[J[:, 0]] == 'marco'])]), pieza('cristales', 'vidrio', J[cual[J[:, 0]] == 'vidrio'], False), g.nodo('forro', [g.prim('forro', Xf, -Qn, f)])]
    pl = [placa(P, Q, .4475, .520, .110, True), placa(P, Q, .775, .520, .105, False)]; hijos.append(g.nodo('rotulos', [g.prim('rotulos', encajar(p), n, i, u) for p, n, u, i in pl]))
    Pg, Qg, Ig = goma(); fondo = np.array([[-.02, 0, 0]] + [[-.02, .2 * np.cos(a), .2 * np.sin(a)] for a in np.linspace(0, 2 * np.pi, 25)]); If = np.array([(0, i, i + 1) for i in range(1, 25)])
    rueda = g.nodo('rueda_dd', [g.prim('goma', Pg, Qg, Ig), g.prim('negro', fondo, np.tile([1., 0, 0], (26, 1)), If), g.prim('tapacubos', w[:, :3], w[:, 3:6], R, w[:, 6:8])])
    destino = RAIZ / 'public/datos/civic.glb'; g.guardar(destino, [g.nodo('caja', hijos=hijos), rueda]); print(destino.name, destino.stat().st_size // 1024, 'KB')


if __name__ == '__main__': main()
