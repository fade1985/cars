"""Prepara el Ford Orion Ghia Si: modelos/orion_ghia.glb -> public/datos/orion.glb

    python3 tools/orion.py

El original es una sola malla de Tripo de 710.000 triángulos y tres texturas de 4096. Se toca lo menos posible, para no estropearla:
se le da la vuelta (el morro mira a -z), se lleva a las medidas reales con un estirado suave, se separan las ruedas para que giren
y se aligera. El color es el del original; en la textura de metal y rugosidad se quita el cromado a la pintura y a los negros, y en su
canal rojo va la máscara que lee src/orion.js: 1 pintura, que se tiñe con el color del coche; 0,5 lo demás.
Los tapacubos son de otro modelo de Tripo que los traía bien: modelos/orion_tapacubos.glb es solo su rueda trasera, recortada, con sus texturas.
El original traía techo solar y un panel hundido detrás, que este coche no lleva: el techo se alisa y se repinta.
Medidas en metros: x a la derecha, y arriba.
"""
import io, json, subprocess
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

RAIZ = Path(__file__).resolve().parent.parent
ESCALA, ANCHO, ALTO, RADIO = 4.23, .983, .9315, .292  # de la malla de Tripo a metros; y lo que sobra de ancho y de alto
RUEDAS = [(-1, -1.342, .319), (1, -1.342, .319), (-1, 1.120, .312), (1, 1.120, .312)]  # lado, z e y del centro, en la malla
Z = [(-2.115, -2.0197, 1.031), (-1.342, -1.2225, 1.028), (1.120, 1.3025, .965), (2.115, 2.2099, .87)]  # z en la malla, z real y cuánto se estira ahí
TRIANGULOS, LEJOS, GOMA, TAPACUBOS = 90000, 12000, 4000, 6000
# contornos de lo que no se tiñe: de frente o de atrás (|x|, y) y de costado (z, y)
FARO = [(.350, .570), (.372, .612), (.402, .655), (.430, .677), (.462, .692), (.507, .7005), (1, .7005), (1, .570)], [(-1.692, .570), (-1.650, .672), (-1.652, .688), (-1.665, .698), (-1.69, .7005), (-2.2, .7005), (-2.2, .570)]
PILOTO = [(.4425, .700), (.455, .800), (.465, .838), (.483, .858), (.5025, .8645), (1, .8645), (1, .700)], [(2.038, .700), (2.044, .770), (2.053, .800), (2.069, .845), (2.082, .859), (2.105, .8645), (2.6, .8645), (2.6, .700)]
TAPA, BORDE, FILO = (1.2538, .2899, .0974, -.0283, -.0193), .200, .0975  # z e y del centro del tapacubos en su malla, cuánto está torcido en z y en y, y cuánto achatado; radio y saliente de su aro ya puesto
paso = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
unidad = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)


def leer(ruta):
    b = ruta.read_bytes(); n = int.from_bytes(b[12:16], 'little'); j = json.loads(b[20:20 + n]); datos = b[28 + n:]
    trozos = [datos[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
    def accesor(i):
        a = j['accessors'][i]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        return np.frombuffer(trozos[a['bufferView']], {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']], a['count'] * n, a.get('byteOffset', 0)).reshape(-1, n)
    p = j['meshes'][0]['primitives'][0]; P, Q, U = [accesor(p['attributes'][k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')]
    return P * [-ESCALA, ESCALA, -ESCALA], Q * [-1, 1, -1], U, accesor(p['indices']).reshape(-1, 3).astype(np.int64), [Image.open(io.BytesIO(trozos[i['bufferView']])).convert('RGB') for i in j['images']]


def estirar(z):  # a trozos, pero sin quiebros: devuelve la z real y cuánto se estira en ese punto
    r, d = np.empty_like(z), np.empty_like(z)
    for k, ((a, ra, da), (b, rb, db)) in enumerate(zip(Z, Z[1:])):
        m = (z >= a if k else z > -9) & (z < b if k < len(Z) - 2 else z < 9); h = b - a; t = (z[m] - a) / h
        r[m] = (2 * t**3 - 3 * t**2 + 1) * ra + (t**3 - 2 * t**2 + t) * h * da + (3 * t**2 - 2 * t**3) * rb + (t**3 - t**2) * h * db
        d[m] = ((6 * t**2 - 6 * t) * ra + (3 * t**2 - 4 * t + 1) * h * da + (6 * t - 6 * t**2) * rb + (3 * t**2 - 2 * t) * h * db) / h
    return r, d


def dentro(u, v, pts):
    r = np.zeros(u.shape, bool)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
        if y0 != y1: r ^= ((y0 > v) != (y1 > v)) & (u < (x1 - x0) * (v - y0) / (y1 - y0) + x0)
    return r


def aligerar(P, Q, U, I, quedan, error, normal=.5, uv=1):
    usa, J = np.unique(I, return_inverse=True); P, Q, U = [np.asarray(v[usa], '<f4') for v in (P, Q, U)]
    datos = np.array([len(P), len(I)], '<u4').tobytes() + J.astype('<u4').tobytes() + P.tobytes() + np.hstack([Q, U]).tobytes()
    r = subprocess.run(['node', RAIZ / 'tools/orion_lejos.mjs', *map(str, (quedan, error, normal, uv))], input=datos, stdout=subprocess.PIPE, check=True, cwd=RAIZ).stdout
    r = np.frombuffer(r, '<u4').astype(np.int64); usa, J = np.unique(r, return_inverse=True); return P[usa], Q[usa], U[usa], J.reshape(-1, 3)


def jpeg(t, lado, calidad):
    s = io.BytesIO(); i = t if isinstance(t, Image.Image) else Image.fromarray(np.clip(t, 0, 255).astype('u1'))
    (i if i.width == lado else i.resize((lado, lado), Image.LANCZOS)).save(s, 'JPEG', quality=calidad, subsampling=0, optimize=True); return s.getvalue()


def tapacubos():  # enderezado, a la medida del neumático y mirando a la derecha
    P, Q, U, I, (color, mr, normal) = leer(RAIZ / 'modelos/orion_tapacubos.glb'); z, y, tz, ty, e = TAPA; s = BORDE / .191
    A = np.array([[-1, -ty, -tz], [0, s / (1 + e), 0], [0, 0, -s]]); P = (P - [0, y, z]) @ A.T; P[:, 0] += FILO - .777; Q = unidad(Q @ np.linalg.inv(A))
    r = np.hypot(P[:, 1], P[:, 2]); P[:, 0] -= .003 * paso(BORDE, BORDE + .004, r); I = I[(r[I] < BORDE + .010).all(1)]  # el borde se mete por debajo de la goma
    C, M = [np.asarray(i).astype(np.float32) for i in (color, mr)]; claro = paso(45, 90, C.mean(2))  # la foto lo cogió a la sombra: se aclara la plata, no los huecos
    C += (C.mean(2, keepdims=True) * [1.60, 1.655, 1.72] - C) * claro[..., None]; M[..., 1] = M[..., 1] + (125 - M[..., 1]) * claro; M[..., 2] = 108 * claro; M[..., 0] = 127.5
    return aligerar(P, Q, U, I, TAPACUBOS, .0004), [jpeg(C, 512, 90), jpeg(M, 512, 88), jpeg(normal, 512, 92)]


def separar(P, I):  # qué triángulos son de cada rueda: de lo que cae en su cilindro, el trozo más grande. Lo demás es del paso de rueda y se queda
    m = P[I].mean(1); w = np.unique(P.round(6), axis=0, return_inverse=True)[1].reshape(-1)[I]; n = w.max() + 1; es = np.zeros((len(I), 4), bool)
    def trozos(k): J = w[k]; return connected_components(coo_matrix((np.ones(2 * len(J)), (J[:, :2].T.reshape(-1), J[:, 1:].T.reshape(-1))), shape=(n, n)), directed=False)[1][J[:, 0]]
    for k, (l, z, y) in enumerate(RUEDAS):
        zona = np.flatnonzero((np.hypot((m[:, 2] - z) / .295, (m[:, 1] - y) / .309) < 1.09) & (m[:, 0] * l > (.600 if z < 0 else .6115))); c = trozos(zona); es[zona[c == np.bincount(c).argmax()], k] = True
    queda = np.flatnonzero(~es.any(1)); c = trozos(queda); return es, queda[np.bincount(c)[c] > 3000]  # los trozos pequeños son tiras de goma que se salían del cilindro


def en_techo(x, z):  # 1 donde estaban el techo solar y el panel de detrás; se desvanece antes de llegar al borde del techo
    return (1 - paso(.418, .445, np.abs(x))) * paso(.012, .035, z) * (1 - paso(1.080, 1.095, z))


def curva(x, z, v):  # la superficie suave que mejor pasa por `v`: la misma sirve para la altura y para el color
    base = lambda x, z: np.stack([x**i * (z - .5)**j for i in range(5) for j in range(5 - i)], -1); k = np.ones(len(x), bool)
    for _ in range(4):
        c = np.linalg.lstsq(base(x[k], z[k]), v[k], rcond=None)[0]; e = np.abs(base(x, z) @ c - v).reshape(len(x), -1).max(1); k = e < 3 * np.median(e[k]) + 1e-6
    return lambda x, z: base(x, z) @ c


limpio = lambda x, z: (np.abs(x) < .49) & (z > -.08) & (z < 1.092) & ~((np.abs(x) < .33) & (z > .495) & (z < 1.082)) & ~((np.abs(x) < .425) & (z > .03) & (z < .497) & ~((np.abs(x) < .37) & (z > .08) & (z < .44))) & (np.abs(x) > .02)


def alisar(P, Q):  # el techo, sin las juntas ni el escalón; la antena se queda
    x, y, z = P.T; arriba = (y > 1.3) & (Q[:, 1] > .9); k = arriba & limpio(x, z); f = curva(x[k], z[k], y[k]); t = f(x, z); d = y - t
    w = en_techo(x, z) * (np.abs(x) < .5) * (d > -.03) * (d < np.where(np.abs(x) > .05, .04, .004)); d1 = .001; print('techo: se ajusta a', round(np.abs(d[k]).mean() * 1000, 2), 'mm; se mueve hasta', round(np.abs(d * w).max() * 1000, 1), 'mm')
    n = unidad(np.stack([-(f(x + d1, z) - t) / d1, np.ones(len(x)), -(f(x, z + d1) - t) / d1], 1)); P, Q = P.copy(), Q.copy(); P[:, 1] -= d * w; return P, unidad(Q + (n - Q) * w[:, None]), w > 0


def texturas(P, U, im, ruedas, techo):  # `P`, ya en su sitio
    color, mr, normal = im; n = 1024; C, M = [np.asarray(i).astype(np.float32) for i in (color, mr)]; N = len(C)
    pos = np.full((n, n, 3), np.nan); q = np.clip((U * n).astype(int), 0, n - 1); pos[q[:, 1], q[:, 0]] = P  # dónde cae cada trozo de textura, según el vértice más cercano
    de = np.zeros((n, n), bool); de[q[ruedas, 1], q[ruedas, 0]] = True
    fy, fx = distance_transform_edt(np.isnan(pos[..., 0]), return_distances=False, return_indices=True); g = N // n; amplia = lambda t: np.repeat(np.repeat(t[fy, fx], g, 0), g, 1)
    x, y, z = [amplia(pos[..., k].astype(np.float32)) for k in range(3)]; de = amplia(de); ax = np.abs(x)
    liso = np.zeros((n, n), bool); liso[q[techo, 1], q[techo, 0]] = True; i, j = np.nonzero(amplia(liso)); tx, tz = x[i, j].astype(float), z[i, j].astype(float); w = en_techo(tx, tz)[:, None]
    k = np.flatnonzero(limpio(tx, tz))[::37]; N3 = np.asarray(normal).astype(np.float32)
    for t in (C, M): t[i, j] += (curva(tx[k], tz[k], t[i, j][k].astype(float))(tx, tz) - t[i, j]) * w
    N3[i, j] += ([128, 128, 255] - N3[i, j]) * w
    clara = C.mean(2); satura = (C.max(2) - C.min(2)) / np.maximum(C.max(2), 1); metal = M[..., 2] / 255
    cielo = (C[..., 2] > C[..., 1]) & (C[..., 1] > C[..., 0]) & (z > 1.3) & (z < 2.1) & (y > .85)  # el azul del cielo reflejado en la tapa del maletero es pintura
    faro = (z < -1.5) & dentro(ax, y, FARO[0]) & dentro(z, y, FARO[1]); piloto = (z > 1.9) & dentro(ax, y, PILOTO[0]) & dentro(z, y, PILOTO[1])
    matricula = (z > 1.95) & ((ax < .47) & (y > .693) & (y < .832) | (ax < .275) & (y > .665) & (y < .70)) | (z < -1.85) & (ax < .253) & (y > .254) & (y < .368)
    pegatina = (z > 1.9) & (x > .17) & (x < .52) & (y > .90) & (y < .965)
    ovalo = (z > 1.9) & (np.hypot((x - .443) / .055, (y - .930) / .026) < 1) | (z < -1.85) & (np.hypot(x / .064, (y - .607) / .026) < 1)  # los dos emblemas de Ford
    pinta = paso(.45, .65, metal) * (1 - np.where(pegatina, paso(.12, .20, satura), np.where(cielo, paso(.36, .50, satura), paso(.16, .30, satura)))) * paso(45, 105, clara) * ~(de | faro | piloto | matricula | ovalo)
    luna = (1 - paso(.30, .50, metal)) * paso(25, 45, clara) * (y > .88) * ~de  # con el brillo a manchas del original, los reflejos salían rotos
    negro = (1 - paso(45, 105, clara)) * paso(.3, .6, metal); mezcla = lambda k, valor, a: k + (valor - k) * a
    M[..., 1] = mezcla(mezcla(M[..., 1], 96, pinta), 190, negro); M[..., 2] = mezcla(mezcla(M[..., 2], 108, pinta), 0, negro); M[..., 1] = mezcla(M[..., 1], 80, luna); M[..., 2] = mezcla(M[..., 2], 0, luna); M[..., 0] = 127.5 + 127.5 * pinta
    C += (clara[..., None] * [.961, .996, 1.043] - C) * (pinta * cielo * paso(.06, .16, satura))[..., None]
    print('pintura, mediana', np.median(C[pinta > .9], 0).round())
    E = np.zeros_like(C); rojo = piloto & (y < .797) & (C[..., 0] > 70) & (C[..., 1] < .42 * C[..., 0]); E[rojo] = C[rojo]
    return [jpeg(C, 4096, 86), jpeg(M, 2048, 82), jpeg(N3, 2048, 90), jpeg(E, 1024, 85)]


def escribir(ruta, mallas, nodos, imagenes):
    trozos, vistas, accs = [], [], []
    def mete(b, **o): vistas.append({'buffer': 0, 'byteOffset': sum(map(len, trozos)), 'byteLength': len(b), **o}); trozos.append(b + b'\0' * (-len(b) % 4)); return len(vistas) - 1
    def acc(v, tipo, comp, objetivo, **o): accs.append({'bufferView': mete(v.tobytes(), target=objetivo), 'componentType': comp, 'count': len(v), 'type': tipo, **o}); return len(accs) - 1
    hechas, ms = {}, []
    for nombre, (P, Q, U), I, mat in mallas:
        if id(P) not in hechas:
            p = P.astype('<f4'); hechas[id(P)] = {'POSITION': acc(p, 'VEC3', 5126, 34962, min=p.min(0).tolist(), max=p.max(0).tolist()), 'NORMAL': acc(Q.astype('<f4'), 'VEC3', 5126, 34962), 'TEXCOORD_0': acc(U.astype('<f4'), 'VEC2', 5126, 34962)}
        ancho = ('<u2', 5123) if len(P) < 65536 else ('<u4', 5125); ms.append({'name': nombre, 'primitives': [{'attributes': hechas[id(P)], 'indices': acc(I.reshape(-1).astype(ancho[0]), 'SCALAR', ancho[1], 34963), 'material': mat}]})
    ims = [{'mimeType': 'image/jpeg', 'bufferView': mete(b)} for b in imagenes]
    base = {'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 1}}, 'normalTexture': {'index': 2}}
    j = {'asset': {'version': '2.0', 'generator': 'tools/orion.py'}, 'scene': 0, 'scenes': [{'nodes': [len(nodos) - 1]}], 'nodes': nodos, 'meshes': ms, 'accessors': accs, 'bufferViews': vistas, 'images': ims,
         'textures': [{'source': i, 'sampler': 0} for i in range(len(ims))], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'buffers': [{'byteLength': sum(map(len, trozos))}],
         'materials': [{'name': 'chapa', **base}, {'name': 'piloto', **base, 'emissiveTexture': {'index': 3}, 'emissiveFactor': [1, 1, 1]}, {'name': 'goma', **base}, {'name': 'tapacubos', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 4}, 'metallicRoughnessTexture': {'index': 5}}, 'normalTexture': {'index': 6}}]}
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); datos = b''.join(trozos)
    ruta.write_bytes(b'glTF' + (2).to_bytes(4, 'little') + (28 + len(t) + len(datos)).to_bytes(4, 'little') + len(t).to_bytes(4, 'little') + b'JSON' + t + len(datos).to_bytes(4, 'little') + b'BIN\0' + datos)


if __name__ == '__main__':
    P, Q, U, I, im = leer(RAIZ / 'modelos/orion_ghia.glb'); T = P[I]
    es, queda = separar(P, I); vias = []; print('sueltos que se quitan', len(I) - es.sum() - len(queda))
    for k, (l, z, y) in enumerate(RUEDAS):
        v = P[np.unique(I[es[:, k]])]; print('rueda', l, z, 'triángulos', es[:, k].sum(), 'desde', v.min(0).round(4), 'hasta', v.max(0).round(4)); vias.append((np.abs(v[:, 0]).min() + np.abs(v[:, 0]).max()) / 2 * ANCHO)
    print('medias vías', np.round(vias, 4))

    # la rueda: la trasera derecha, redonda y centrada; de ancho cuenta desde el flanco de dentro, sin el muñón del eje
    r = I[es[:, 3]]; usa = np.unique(r); a, b = P[usa].min(0), P[usa].max(0); a[0] = .6251; k = np.array([ANCHO, 2 * RADIO / (b[1] - a[1]), 2 * RADIO / (b[2] - a[2])])
    V = (P - (a + b) / 2) * k; r = r[~((np.hypot(V[..., 1], V[..., 2]) < BORDE) & (V[..., 0] > 0))[r].any(1)]  # sin su tapacubos
    R = aligerar(V, unidad(Q / k), U, r, GOMA, .0012); W, suyas = tapacubos()

    z, d = estirar(P[:, 2]); F = np.stack([P[:, 0] * ANCHO, P[:, 1] * ALTO, z], 1); G = unidad(Q / np.stack([np.full(len(P), ANCHO), np.full(len(P), ALTO), d], 1))
    F, G, techo = alisar(F, G); ruedas = np.zeros(len(P), bool); ruedas[np.unique(I[es.any(1)])] = True
    B = aligerar(F, G, U, I[queda], TRIANGULOS, .004, .3); C, J = B[:3], B[3]; m = C[0][J].mean(1)
    piloto = (m[:, 2] > 1.75) & (m[:, 1] > .60) & (m[:, 1] < .86) & (np.abs(m[:, 0]) > .40)
    datos = np.array([len(C[0]), len(J)], '<u4').tobytes() + J.astype('<u4').tobytes() + C[0].tobytes() + np.hstack(C[1:]).astype('<f4').tobytes()
    lejos = np.frombuffer(subprocess.run(['node', RAIZ / 'tools/orion_lejos.mjs', str(LEJOS), '.02'], input=datos, stdout=subprocess.PIPE, check=True, cwd=RAIZ).stdout, '<u4')

    mallas = [('carroceria', C, J[~piloto], 0), ('pilotos', C, J[piloto], 1), ('lejos', C, lejos, 0), ('goma', R[:3], R[3], 2), ('tapacubos', W[:3], W[3], 3)]
    nodos = [{'name': n, 'mesh': i} for i, (n, *_) in enumerate(mallas[:3])] + [{'name': 'caja', 'children': [0, 1, 2]}, {'name': 'goma', 'mesh': 3}, {'name': 'tapacubos', 'mesh': 4}, {'name': 'rueda_dd', 'children': [4, 5]}, {'name': 'orion', 'children': [3, 6]}]
    destino = RAIZ / 'public/datos/orion.glb'; ims = texturas(F, U, im, ruedas, techo) + suyas; escribir(destino, mallas, nodos, ims)
    print('carrocería', len(J), 'triángulos y', len(C[0]), 'vértices; goma', len(R[3]), 'y tapacubos', len(W[3]), '|', destino.stat().st_size // 1024, 'KB, imágenes', [len(i) // 1024 for i in ims])
