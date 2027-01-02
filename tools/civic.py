"""Prepara el Honda Civic: modelos/civic_tripo.glb -> public/datos/civic.glb

    python3 tools/civic.py

De Tripo sale una sola malla de 487.000 triángulos, con todo pegado, en forma de cuña (el morro, 27 cm más estrecho que la zaga)
y con los reflejos de las fotos pintados en la chapa. Aquí se corrige la forma, se recortan ruedas, lunas, faros y pilotos por el
contorno medido, se aligera y se repinta. Lo que la malla aligerada pierde de relieve va en la textura de normales, como diferencia: src/orion.js la suma. Se puede repetir: siempre parte del original.
La chapa de esa malla no llega al juego: `chapa_nueva` la cambia por paneles lisos con sus juntas y aristas. De ella quedan parrillas, bajos y soportes.
Medidas en metros: x a la derecha, y arriba, el morro mira a -z. Los contornos están tomados con el coche ya sin cuña pero antes de
`encajar`, que lo estira a la batalla real. En el canal rojo de la textura de metal y rugosidad va la máscara que lee src/orion.js.
"""
import io, json, subprocess, sys
from functools import lru_cache
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import map_coordinates
from scipy.sparse import coo_matrix

RAIZ = Path(__file__).resolve().parent.parent
N = 4096  # la textura de color; las demás salen a la mitad
LARGO, ALTO, BATALLA = 4.248, 1.452, 2.635  # el alto, sin contar lo que sube el coche al apoyar las ruedas nuevas
EJES, BUJE, SUBE = (-1.296, 1.300), .3005, .0095  # centros de las ruedas en la malla de Tripo
PINTURA, RUG, MET = np.array([164., 171, 176]), 96., 108.  # la chapa en la textura; src/civic.js la tiñe
paso = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
espejo = lambda l: l + [(-x, y) for x, y in reversed(l)]  # contorno simétrico a partir de su mitad derecha

# --- contornos. De costado (z, y); de frente y de atrás (x, y); desde arriba (x, z)
PUERTA_D = [(-.660, .902), (-.5, .914), (0, .950), (.178, .966), (.262, 1.318), (.18, 1.312), (.1, 1.307), (0, 1.299), (-.1, 1.285), (-.2, 1.264), (-.3, 1.231), (-.4, 1.188), (-.5, 1.140), (-.6, 1.088), (-.660, 1.053)]
PUERTA_T = [(.364, .992), (.6, 1.012), (.872, 1.038), (.874, 1.207), (.82, 1.260), (.765, 1.306), (.72, 1.325), (.6, 1.331), (.398, 1.330)]
MARCO = [(-1.0, .938), (-.8, 1.036), (-.67, 1.106), (-.5, 1.187), (-.35, 1.252), (-.2, 1.297), (0, 1.329), (.2, 1.341), (.5, 1.347), (.7, 1.342), (.77, 1.326), (.85, 1.260), (.9, 1.215), (1.0, 1.122), (1.037, 1.056), (1.0, 1.040), (.865, 1.025), (.5, .991), (.267, .962), (0, .938), (-.33, .909), (-.68, .880), (-.9, .892)]
PARABRISAS = espejo([(.001, -.340), (.15, -.336), (.3, -.323), (.42, -.306), (.507, -.287), (.53, -.39), (.582, -.68), (.618, -.92), (.634, -1.045), (.4, -1.120), (.2, -1.155), (.001, -1.170)])
SALPICADERO = espejo([(.001, -.318), (.15, -.314), (.3, -.301), (.42, -.284), (.528, -.262), (.548, -.37), (.602, -.68), (.638, -.92), (.664, -1.07), (.681, -1.11), (.682, -1.185), (.58, -1.245), (.45, -1.295), (.32, -1.345), (.24, -1.375), (.14, -1.392), (.001, -1.397)])  # hasta el canto del capó
LUNETA = espejo([(.001, 1.235), (.2, 1.222), (.36, 1.200), (.430, 1.200), (.478, 1.217), (.51, 1.25), (.54, 1.32), (.567, 1.40), (.582, 1.46), (.575, 1.51), (.538, 1.565), (.495, 1.62), (.435, 1.675), (.36, 1.73), (.28, 1.772), (.19, 1.795), (.1, 1.806), (.001, 1.809)])
LUNETA_FUERA = espejo([(.001, 1.205), (.1, 1.200), (.2, 1.190), (.3, 1.176), (.40, 1.160), (.455, 1.172), (.495, 1.190), (.53, 1.217), (.56, 1.285), (.59, 1.36), (.611, 1.45), (.606, 1.50), (.565, 1.565), (.52, 1.635), (.46, 1.695), (.38, 1.755), (.29, 1.80), (.2, 1.821), (.1, 1.831), (.001, 1.834)])
LUNETA_BAJA = espejo([(.001, 1.066), (.3, 1.070), (.42, 1.077), (.52, 1.092), (.575, 1.112), (.588, 1.130), (.575, 1.146), (.52, 1.156), (.40, 1.163), (.25, 1.160), (.001, 1.163)])
LUNETA_BAJA_FUERA = espejo([(.001, 1.035), (.3, 1.038), (.42, 1.045), (.50, 1.055), (.56, 1.068), (.652, 1.104), (.640, 1.135), (.615, 1.156), (.40, 1.167), (.25, 1.163), (.001, 1.167)])
FARO_FRENTE = espejo([(.001, .535), (.095, .543), (.2, .555), (.32, .568), (.46, .580), (.58, .589), (.72, .606), (.82, .627), (.90, .650), (.90, .7045), (.6, .690), (.4, .676), (.001, .672)])
FARO_LADO = [(-1.5575, .7045), (-1.575, .690), (-1.600, .6725), (-1.635, .6535), (-1.70, .6375), (-1.79, .620), (-1.875, .604), (-1.95, .5875), (-2.0, .575), (-2.2, .40), (-2.2, .80), (-1.98, .715), (-1.8, .7045)]
PILOTO_ATRAS = espejo([(.001, .848), (.25, .860), (.405, .868), (.67, .879), (.90, .884), (.90, .998), (.46, .995), (.001, .990)])
PILOTO_LADO = [(1.430, .9325), (1.445, .9525), (1.47, .965), (1.52, .980), (1.6, .990), (1.7, .9935), (1.83, .993), (1.96, .992), (2.2, .988), (2.2, .80), (2.012, .850), (2.005, .871), (1.91, .8775), (1.82, .882), (1.69, .8825), (1.545, .884), (1.5, .889), (1.465, .9025), (1.4375, .9225)]
PARRILLA = espejo([(.001, .397), (.41, .394), (.47, .380), (.52, .340), (.560, .292), (.578, .252), (.001, .252)])
ANTINIEBLA = [(.757, .397), (.595, .3895), (.600, .384), (.725, .270), (.737, .264), (.747, .290), (.757, .375)]
FALDON = espejo([(.001, .10), (.80, .10), (.80, .262), (.745, .300), (.70, .345), (.62, .408), (.56, .428), (.001, .432)])
JUNTAS = [[(-.896, .889), (-.9015, .845), (-.9275, .723), (-.9205, .645), (-.909, .567), (-.897, .500), (-.891, .440), (-.8885, .38), (-.885, .324), (-.863, .270), (-.82, .246)],  # puertas (z, y)
          [(.2675, .943), (.241, .857), (.2355, .818), (.2317, .742), (.222, .633), (.2193, .548), (.2225, .43), (.231, .35), (.232, .269)], [(1.0395, 1.054), (1.067, 1.029), (1.088, 1.004), (1.106, .970), (1.118, .935), (1.122, .86), (1.124, .78), (1.125, .700)]]
SOLERA = [(-.82, .246), (.232, .269), (.833, .284), (.876, .308), (.898, .356), (.919, .433), (.958, .53), (1.017, .617), (1.07, .660), (1.125, .700)]  # el canto de abajo de las puertas, hasta el paso de rueda
PORTON = [(.6573, 1.1104), (.663, 1.083), (.668, 1.04), (.6765, .998), (.6765, .985), (.672, .92), (.667, .878), (.6575, .831), (.642, .751), (.624, .688), (.601, .618), (.5813, .577), (.567, .5525), (.539, .5385), (.30, .532), (.10, .5275), (0, .5265)]  # (x, y)
MONTANTE = [(.565, -.26), (.595, -.45), (.625, -.64), (.65, -.85), (.675, -1.03)]  # la moldura del parabrisas (x, z)
CAPO = [(.521, -1.928), (.537, -1.893), (.570, -1.80), (.6075, -1.676), (.639, -1.538), (.658, -1.431), (.669, -1.35), (.678, -1.253), (.6812, -1.18)]  # (x, z)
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


def curvo(pts, cerrado, quiebro=40.):  # pasa una curva por los puntos, menos donde el contorno gira de golpe, que es una esquina
    p = np.array(pts, float); n = len(p); d = np.roll(p, -1, 0) - p; a = np.degrees(np.arctan2(d[:, 1], d[:, 0])); g = np.abs((a - np.roll(a, 1) + 180) % 360 - 180) > quiebro
    if cerrado: k = int(g.argmax()); p, g = np.roll(p, -k, 0), np.roll(g, -k); p = np.vstack([p, p[:1]]); g = np.append(g, True)
    g[0] = g[-1] = True; e = np.flatnonzero(g); sale = []
    for i, j in zip(e, e[1:]): t = np.r_[0, np.cumsum(np.hypot(*np.diff(p[i:j + 1], axis=0).T))]; q = np.linspace(0, t[-1], max(2, int(t[-1] / .003))); sale.append(PchipInterpolator(t, p[i:j + 1])(q)[:-1] if j - i > 1 else p[i:j])
    return np.vstack([*sale, p[-1:]])


@lru_cache(None)
def plano(pts, cerrado, fino=.0005, margen=.05):  # la distancia al contorno (positiva dentro) o a la línea, dibujada en una imagen de medio milímetro por píxel
    c = curvo(pts, cerrado); o = c.min(0) - margen; h, w = np.ceil((c.max(0) + margen - o) / fino).astype(int)[::-1]; g = np.zeros((h, w), 'u1'); q = [np.round((c - o) / fino * 16).astype(int)]; d = lambda g: cv2.distanceTransform(g, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    if cerrado: cv2.fillPoly(g, q, 1, cv2.LINE_8, 4); t = cv2.GaussianBlur(d(g) - d(1 - g), (0, 0), 1.5)
    else: cv2.polylines(g, q, False, 1, 1, cv2.LINE_8, 4); t = d(1 - g)
    return (t * fino).astype('f4'), o, fino


def _lee(u, v, pts, cerrado, lejos):
    t, o, f = plano(tuple(map(tuple, pts)), cerrado); x, y = (u - o[0]) / f, (v - o[1]) / f; k = (x > 0) & (y > 0) & (x < t.shape[1] - 1) & (y < t.shape[0] - 1); r = np.full(np.shape(u), lejos, 'f4')
    if k.any(): r[k] = map_coordinates(t, [y[k], x[k]], order=1, output='f4')
    return r


al_borde = lambda u, v, pts: _lee(u, v, pts, True, -1.)  # distancia con signo al contorno: positiva dentro. Lejos de él no se mide: -1
a_linea = lambda u, v, pts: _lee(u, v, pts, False, 9.)  # distancia a una línea


def alisar(P, Q, I, lisa):  # quita a las normales el ruido de Tripo sin tocar aristas ni juntas: cuánto pasa de un vértice a otro se decide al principio, por el giro entre los dos (grados); si se decide sobre la marcha, la chapa queda a parches. En `lisa` no hay aristas que guardar
    w = soldar(P); n = w.max() + 1; q = np.zeros((n, 3)); np.add.at(q, w, Q); T = w[I]; ar = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); ar = np.unique(ar[:, 0] * n + ar[:, 1]); i, j = ar // n, ar % n; una = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9); q = una(q)
    l = np.zeros(n, bool); l[w[lisa]] = True; l = l[i] & l[j]
    k = np.exp(-(np.degrees(np.arccos(np.clip(np.einsum('ij,ij->i', q[i], q[j]), -1, 1))) / 8) ** 2); k[l] = 1; A = coo_matrix((np.concatenate([k, k]), (np.concatenate([i, j]), np.concatenate([j, i]))), shape=(n, n)).tocsr()
    for _ in range(60): q = una(q + A @ q)
    return q[w]


def cristal(P, Q, s):  # en `s`, la curva suave que mejor sigue a las normales: el cristal de un faro no tiene bultos
    p = (P[s] - P[s].mean(0)) / .3; B = np.stack([p[:, 0] ** i * p[:, 1] ** j * p[:, 2] ** k for i in range(3) for j in range(3) for k in range(3) if i + j + k < 3], 1); v = np.ones(len(p), bool)
    for _ in range(5): c = np.linalg.lstsq(B[v], Q[s][v], rcond=1e-5)[0]; e = np.linalg.norm(B @ c - Q[s], axis=1); v = e < max(.05, 1.5 * np.median(e))
    n = B @ c; Q[s] = n / np.linalg.norm(n, axis=1, keepdims=True)


def zonas(P, Q):  # distancia a cada pieza: positiva dentro
    x, y, z = P.T; nx, ny, nz = Q.T; ax = np.abs(x); si = lambda c, d: np.where(c, d, -1.)
    costado = (np.abs(nx) > .35) & (ax < .80) & (ax > .4)
    return dict(
        marco=np.maximum.reduce([si((np.abs(nx) > .2) & (ax < .80) & (ax > .4), al_borde(z, y, MARCO)), si((y > .855) & (z < -.2), al_borde(x, z, SALPICADERO)),
                                 si((ny > .15) & (y > 1.1) & (z > 1.0), al_borde(x, z, LUNETA_FUERA)), si((z > 1.6) & (nz > -.1) & (ny > -.5) & (y < 1.18), al_borde(x, y, LUNETA_BAJA_FUERA))]),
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
def desplegar(V, U, I, N=N):  # lo que vale cada columna de V en cada píxel de la textura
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
    K = np.tile(PINTURA.astype('f4'), (n, 1)); M = np.tile(np.array([255., RUG, MET], 'f4'), (n, 1)); E = np.zeros((n, 3), 'f4'); mix = lambda a, b, t: a + (np.asarray(b, 'f4') - a) * np.asarray(t, 'f4')[:, None]
    def pon(s, color, rug, metal=0., mascara=.5):
        K[s] = np.asarray(color, float)[s] if np.ndim(color) == 2 else color; M[s] = 255 * mascara, rug, metal
    NEGRO = (19., 20, 21)

    linea = np.where((np.abs(nx) > .5) & (ax > .6) & (ax < .92) & (y < 1.05), np.minimum.reduce([a_linea(z, y, l) for l in (*JUNTAS, SOLERA)]), 9.); linea = np.where((z > 1.6) & (nz > .15) & (y < 1.12), np.minimum(linea, a_linea(ax, y, PORTON)), linea)
    linea = np.where((ny > .4) & (z < -1.1) & (y > .67), np.minimum(linea, a_linea(ax, z, CAPO)), linea); K = mix(K, [26., 27, 28], .9 * paso(.0030, .0010, linea))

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
    pon((z > -.86) & (z < -.45) & (ax > .70) & (ax < .82) & (y < .942) & (y > .004 + np.interp(z, [-.9, -.68, -.33], [.892, .880, .909])), NEGRO, 130)  # el pie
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
    ranura = np.abs(ax - (.405 + (y - .875) * .50)) < .0035; banda[ranura] = 16; banda = mix(banda, [16.] * 3, paso(.0030, .0012, np.where(z > 1.6, a_linea(ax, y, PORTON), 9.))); K[p] = banda[p]; M[p] = 127, 38, 0; E[p] = (np.array([170., 0, 0]) * (bloque * filo * (1 - marcha) * (ambar < -.003) * paso(1.60, 1.72, z) * estria)[:, None])[p]

    # huecos: pasos de rueda y bajos
    r = np.minimum(np.hypot(z - EJES[0], y - BUJE), np.hypot(z - EJES[1], y - BUJE)); pon((r < .352) & (y < .70) & ((np.abs(nx) < .85) | (r < .335)), (8., 8, 9), 240, 0, 0)
    pon((ny < -.3) & (y < .235) & (np.abs(z) < 1.9) & (np.abs(z) > 1) | (y < .172) | (y < .192) & (np.abs(z) < 1) | (y < .235) & (ax < .70) & (np.abs(z) < 1.75), (9., 9, 10), 235, 0, 0)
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


def placa(P, Q, cy, ancho, alto, delante, cx=0):  # la matrícula, pegada a la malla: sigue la inclinación del hueco
    s = -1 if delante else 1; x, y, z = P.T; q = (np.abs(x - cx) < ancho * .5) & (np.abs(y - cy) < alto * .47) & (Q[:, 2] * s > .4) & (z * s > 1.8)
    k, c = np.polyfit(y[q], z[q], 1); xs = np.linspace(-1, 1, 9); borde = np.array([[cx + u * ancho / 2, cy + v * alto / 2, 0] for v in (-1, 1) for u in xs])
    borde[:, 2] = k * borde[:, 1] + c + s * ((s * (z[q] - k * y[q] - c)).max() + .002)  # plana, por delante de todo lo que haya
    I = [(i, i + 1, i + 10) if t else (i, i + 10, i + 9) for i in range(8) for t in (1, 0)]; I = np.array(I) if not delante else np.array(I)[:, ::-1]
    n = np.array([0, -k * s, s]) / np.hypot(k, 1); U = np.array([[(u * s + 1) / 2, 1 - v] for v in (0, 1) for u in xs]); return borde, np.tile(n, (18, 1)), U, I


def goma(r=.310, llanta=.207, ancho=.205):  # neumático torneado; hacia +x, la cara de fuera
    h = ancho / 2; perfil = np.array([(-h + .012, llanta - .004), (-h + .002, llanta + .02), (-h, .262), (-h + .008, .291), (-h + .024, r - .004), (-h + .05, r)] + [(-.03, r), (-.029, r - .006), (-.022, r - .006), (-.021, r), (.021, r), (.022, r - .006), (.029, r - .006), (.03, r)] + [(h - .05, r), (h - .024, r - .004), (h - .008, .291), (h, .262), (h - .002, llanta + .02), (h - .012, llanta - .004), (h - .040, llanta - .012)])
    t = np.linspace(0, 2 * np.pi, 49); g = np.gradient(perfil, axis=0); n = np.stack([-g[:, 1], g[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True); m = len(perfil)
    P = np.array([[x, p * np.cos(a), p * np.sin(a)] for a in t for x, p in perfil]); Q = np.array([[nx, q * np.cos(a), q * np.sin(a)] for a in t for nx, q in n])
    I = [q for i in range(48) for k in range(m - 1) for q in ((i * m + k, i * m + k + 1, (i + 1) * m + k), (i * m + k + 1, (i + 1) * m + k + 1, (i + 1) * m + k))]; I = np.array(I)
    a, b, c = P[I].transpose(1, 0, 2); mal = (np.cross(b - a, c - a) * Q[I[:, 0]]).sum(1) < 0; I[mal] = I[mal][:, ::-1]; return P, Q, I


def chapa_nueva():  # cambia la chapa de Tripo, llena de bultos, por paneles lisos medidos sobre ella (tools/civic_chapa)
    py = lambda n: subprocess.Popen([sys.executable, str(RAIZ / 'tools/civic_chapa' / n)], cwd=RAIZ)
    for tanda in (['vistas.py'], ['curvas.py'], ['paneles1.py', 'paneles2.py', 'paneles3.py', 'opticas.py'], ['montar.py']):
        if any([p.wait() for p in [py(n) for n in tanda]]): raise SystemExit(f'falla {tanda}')
    for f in (RAIZ / 'tools/cache/civic').glob('pz*.pkl'): f.unlink()  # casi un giga que ya no hace falta


def main():
    P, Q, U, I0, color = leer(RAIZ / 'modelos/civic_tripo.glb'); P, Q = sin_cuna(P, Q); I = I0; honda = hondura(P, Q, I); zona = zonas(P, Q); x, y, z = P.T; ax = np.abs(x)
    lisa = (ax < .5) & (z > -1.95) & (z < -1.41) & (Q[:, 1] > .5)  # en el capó, dos bandas de reflejos de las fotos hechas relieve
    lisa |= (ax > .5) & (np.abs(Q[:, 0]) > .3) & ((z > 1.49) & (z < 1.63) & (y > .66) & (y < .79) | (z > 1.45) & (z < 1.56) & (y > 1.005) & (y < 1.115) | (z > .45) & (z < .95) & (y > .570) & (y < .72))  # y marcas sueltas en la aleta y la puerta de atrás
    ranura = np.where((ax > .6) & (y < 1.06) & (np.abs(Q[:, 0]) > .3), np.minimum.reduce([a_linea(z, y, l) for l in JUNTAS]), 9.); ranura = np.where((z > 1.6) & (y < 1.12), np.minimum(ranura, a_linea(ax, y, PORTON)), ranura); ranura = np.where((z < -1.1) & (y > .67), np.minimum(ranura, a_linea(ax, z, CAPO)), ranura)
    ranura = np.where((Q[:, 1] > .2) & (y > .9) & (z < -.2), np.minimum(ranura, a_linea(ax, z, MONTANTE)), ranura)
    Q = alisar(P, Q, I, lisa | (ranura < .010))  # las ranuras de puertas, capó, portón y parabrisas salían a mordiscos: se alisan y queda la línea pintada
    for l in (1, -1): cristal(P, Q, (zona['faro'] > -.002) & (x * l > .30 + (y - .56) * .55)); cristal(P, Q, (zona['piloto'] > -.002) & (x * l > .405 + (y - .875) * .50))
    cristal(P, Q, (zona['piloto'] > -.002) & (ax <= .405 + (y - .875) * .50))

    # textura
    mapa, hay = desplegar(np.hstack([P, Q, honda[:, None]]), U, I); q = mapa[hay]; q[:, 3:6] /= np.maximum(np.linalg.norm(q[:, 3:6], axis=1, keepdims=True), 1e-9)
    color = cv2.resize(color, (N, N), interpolation=cv2.INTER_CUBIC).clip(0, 255) if len(color) != N else color; K, M, E = [np.zeros((N, N, 3), 'f4') for _ in range(3)]; partes = list(ThreadPoolExecutor(8).map(lambda t: pintar(t[0][:, :3], t[0][:, 3:6], t[0][:, 6], t[1]), zip(np.array_split(q, 32), np.array_split(color[hay].astype('f4'), 32))))
    K[hay], M[hay], E[hay] = [np.concatenate(l) for l in zip(*partes)]
    # la llanta es la delantera izquierda de Tripo, sin los reflejos: metal claro y huecos oscuros
    enllanta = np.zeros((N, N), bool); x, y, z = q[:, :3].T; enllanta[hay] = (np.minimum(np.hypot(z - EJES[0], y - BUJE), np.hypot(z - EJES[1], y - BUJE)) < .222) & (np.abs(x) > .6)
    g = cv2.GaussianBlur(color.mean(2), (0, 0), 2.4)[enllanta]; t = paso(70, 125, g)[:, None]; K[enllanta] = [14., 14, 15] * (1 - t) + np.array([178., 181, 184]) * t * (.8 + .2 * paso(110, 200, g))[:, None]; M[enllanta] = np.hstack([np.full_like(t, 127), 200 - 120 * t, 200 * t])
    _, e = cv2.distanceTransformWithLabels((~hay).astype('u1'), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); orden = np.zeros(e.max() + 1, int); orden[e[hay]] = np.flatnonzero(hay); cerca = orden[e]  # los bordes del mosaico se estiran, para que no se cuele el vecino
    K, M, E = [t.reshape(-1, 3)[cerca] for t in (K, M, E)]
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
    W, J, cual = np.concatenate(W), np.concatenate(J), np.array(cual); J = aligerar(W, J, 72000, .003, .15, .2); cual = cual[J[:, 0]]; print({k: int((cual == k).sum()) for k in piezas})
    chapa = J[cual == 'chapa']; lejos = aligerar(W, chapa, 12000, .02, .1, .3)

    # relieve: lo que les falta a las normales de la malla aligerada para ser las de la entera. En la chapa lisa es cero, y así no se notan los 256 niveles del JPEG
    n = N // 2; entera, si = desplegar(Q, U, I0, n); corta, _ = desplegar(W[:, 3:6], W[:, 6:8], J, n); una = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6); d = una(entera) - una(corta); d[~(si & _)] = 0
    t = np.linalg.norm(d, axis=-1); d *= (paso(.025, .07, t) * paso(.15, .35, cv2.GaussianBlur((t > .04).astype('f4'), (0, 0), 2.5)))[..., None]; relieve = np.round(128 + 127 * np.clip(d, -1, 1)); print('relieve en el', round((np.abs(d).max(-1) > .01).mean() * 100, 1), '% de la textura')

    y = W[:, 1]; suya = np.zeros(len(W), bool); suya[chapa] = True; y[suya] = np.maximum(y[suya], np.where(np.abs(W[suya, 2]) < .95, .178, .15))  # los bajos, planos: colgaban trozos del escape y del deflector

    # forro: la chapa de alrededor de las lunas, vista por dentro
    x, y, z = W[:, :3].T; s = (y > .80) & (z > -1.12) & (z < 1.9) & (np.abs(x) < .79); f = aligerar(W, chapa[s[chapa].all(1)], 4000, .008, .02, 0)[:, ::-1]; F = W[:, :3] - W[:, 3:6] * .010

    # llanta: solo la cara de fuera, centrada en su eje y mirando a +x
    fuera = np.abs(V[llanta.reshape(-1), 0]).max(); w = V.copy(); w[:, 1] -= BUJE; w[:, 2] -= EJES[0]; r = np.hypot(w[:, 1], w[:, 2]); buena = (r < .2165) & (w[:, 0] < -.665); R = aligerar(w, llanta[buena[llanta].all(1)], 5200, .003)
    cara = np.abs(w[R.reshape(-1), 0]).max(); w[:, [0, 2]] *= -1; w[:, [3, 5]] *= -1; w[:, 0] += .092 - cara; print('cara de la rueda', round(fuera, 3), 'llanta', len(R))

    g = Glb(); c, m = g.imagen(jpeg(K, N, 86), 'image/jpeg'), g.imagen(jpeg(M, N // 2, 84), 'image/jpeg'); l, nn = g.imagen(jpeg(E, N // 4, 85), 'image/jpeg'), g.imagen(jpeg(relieve, N // 2, 93), 'image/jpeg'); s = io.BytesIO(); matricula().save(s, 'PNG', optimize=True); r = g.imagen(s.getvalue(), 'image/png')
    g.material('chapa', mapa=c, mr=m, metal=1., normalTexture=nn); g.material('piloto', mapa=c, mr=m, metal=1., luz=l, normalTexture=nn); g.material('faro', mapa=c, mr=m, metal=1., luz=l, normalTexture=nn); g.material('forro', (.045, .047, .05, 1), rug=.95)
    g.material('vidrio', (.012, .018, .02, .62), metal=0., rug=.04, alphaMode='BLEND', doubleSided=True); g.material('negro', (.009, .011, .014, 1), rug=.8, doubleSided=True); g.material('rotulos', mapa=r, rug=.45); g.material('goma', (.016, .016, .018, 1), rug=.88); g.material('tapacubos', mapa=c, mr=m, metal=1., doubleSided=True)
    X, Qn, Uv = encajar(W[:, :3]), W[:, 3:6], W[:, 6:8]; Xf = encajar(F); pieza = lambda nombre, mat, t, con=True: g.nodo(nombre, [g.prim(mat, X, Qn, t, Uv if con else None)])
    hijos = [pieza('carroceria', 'chapa', chapa), pieza('lejos', 'chapa', lejos), pieza('faros', 'faro', J[cual == 'faro']), pieza('pilotos', 'piloto', J[cual == 'piloto']), g.nodo('marcos', [g.prim('negro', X, Qn, J[cual == 'marco'])]), pieza('cristales', 'vidrio', J[cual == 'vidrio'], False), g.nodo('forro', [g.prim('forro', Xf, -Qn, f)])]
    pl = [placa(P, Q, .447, .536, .116, True, .008), placa(P, Q, .775, .520, .105, False)]; hijos.append(g.nodo('rotulos', [g.prim('rotulos', encajar(p), n, i, u) for p, n, u, i in pl]))
    Pg, Qg, Ig = goma(); fondo = np.array([[-.02, 0, 0]] + [[-.02, .2 * np.cos(a), .2 * np.sin(a)] for a in np.linspace(0, 2 * np.pi, 25)]); If = np.array([(0, i, i + 1) for i in range(1, 25)])
    rueda = g.nodo('rueda_dd', [g.prim('goma', Pg, Qg, Ig), g.prim('negro', fondo, np.tile([1., 0, 0], (26, 1)), If), g.prim('tapacubos', w[:, :3], w[:, 3:6], R, w[:, 6:8])])
    cache = RAIZ / 'tools/cache/civic'; cache.mkdir(parents=True, exist_ok=True); [f.unlink() for f in cache.glob('*.pkl')]  # lo medido otras veces no vale si cambian los contornos
    g.guardar(cache / 'base.glb', [g.nodo('caja', hijos=hijos), rueda]); chapa_nueva()


if __name__ == '__main__': main()
