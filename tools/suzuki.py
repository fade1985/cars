"""Rehace public/datos/suzuki.glb desde el original de Tripo, modelos/suzuki_samurai.glb. Uso: python3 tools/suzuki.py
Hace lo mismo que tools/orion.py, del que coge casi todo: pone el coche a tamaño real, separa las ruedas para que giren, cambia las lunas pintadas
por cristales, pasa la chapa roja a plata para poder teñirla y lo aligera de 1.540.000 triángulos a unos 90.000. La malla no se deforma.
Las ruedas de delante venían giradas: se quitan, y en el juego las cuatro son la trasera derecha."""
import subprocess, sys
from pathlib import Path
import numpy as np
from scipy.ndimage import distance_transform_edt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.path.insert(0, str(Path(__file__).resolve().parent))
import orion as o
from orion import RAIZ, MARCO, al_borde, aligerar, curva, jpeg, paso, unidad

o.ESCALA = 4.01  # con el largo del Samurai largo, 4,01 m, salen también sus 2,375 m entre ejes
RADIO, SUBE = .337, -.0045  # el de la rueda; y lo que se sube la caja, para que al bajar 2 cm en src/coche.js los ejes caigan en su sitio
RUEDAS = [(1, -33.86, (.6241, .3373, -1.3209)), (-1, 19.80, (-.6268, .3435, -1.4071)), (1, -1.66, (.640, .3413, .9536)), (-1, 0, (-.650, .3420, .9471))]  # lado, giro en grados y centro
TRIANGULOS, LEJOS, GOMA, LLANTA, FORRO = 88000, 14000, 5000, 5000, 12000
LLANTA_R = .215  # hasta dónde llega la llanta, desde el centro
BULTO = (0, -1.42)  # x y z
REPUESTO = (.189, .979)  # x e y del centro de la rueda de repuesto
# contorno de las lunas, como en tools/orion.py: las de los costados (z, y) y las otras dos (x, y). La puerta lleva derivabrisas, y la de atrás es corredera
DERIVA = [(-.567, 1.528), (-.710, 1.225), (-.707, 1.134), (-.545, 1.134)]
PUERTA = [(-.527, 1.538), (.070, 1.538), (.054, 1.134), (-.503, 1.134)]
ATRAS_1 = [(.574, 1.546), (1.000, 1.546), (1.037, 1.156), (.621, 1.156)]
ATRAS_2 = [(1.040, 1.540), (1.390, 1.540), (1.428, 1.158), (1.080, 1.158)]
PARABRISAS = [(-.536, 1.597), (.493, 1.597), (.529, 1.569), (.597, 1.236), (.571, 1.199), (-.586, 1.199), (-.616, 1.231), (-.569, 1.569)]
LUNETA = [(-.493, 1.597), (-.05, 1.615), (.436, 1.600), (.457, 1.579), (.543, 1.066), (-.590, 1.066), (-.510, 1.564)]
LUNAS = [(0, l, 2, p) for p in (DERIVA, PUERTA, ATRAS_1, ATRAS_2) for l in (-1, 1)] + [(2, -1, 0, PARABRISAS), (2, 1, 0, LUNETA)]
PLATA = np.array([164, 171, 176], np.float32)


def separar(P, I):  # los triángulos de cada rueda: dentro de su cilindro, el trozo más grande
    m = P[I].mean(1); w = np.unique(P.round(6), axis=0, return_inverse=True)[1].reshape(-1)[I]; n = w.max() + 1; es = np.zeros((len(I), 4), bool)
    for k, (l, giro, c) in enumerate(RUEDAS):
        t = np.radians(giro); eje = np.array([l * np.cos(t), 0, -np.sin(t)]); q = m - c; a = q @ eje; r = np.hypot(q @ np.cross([0, 1, 0], eje), q[:, 1])
        zona = np.flatnonzero((r < .352) & (a > -.150) & (a < .20)); J = w[zona]
        g = connected_components(coo_matrix((np.ones(2 * len(J)), (J[:, :2].T.reshape(-1), J[:, 1:].T.reshape(-1))), shape=(n, n)), directed=False)[1][J[:, 0]]; es[zona[g == np.bincount(g).argmax()], k] = True
    return es


def abrir(P, Q, U, I):  # quita las lunas pintadas y hace los cristales
    V, N, J, gomas = [], [], [], []
    for eje, lado, a, pts in LUNAS:
        u, v, w = P[:, a], P[:, 1], P[:, eje] * lado; d = al_borde(u, v, pts)[0]; k = np.flatnonzero(((d > .015) | (al_borde(u, v, PUERTA)[0] > .015 if pts is DERIVA else False)) & (Q[:, eje] * lado > .2) & (w > (.5 if eje == 0 else .55))); k = k[np.argsort(w[k])]
        if (eje, lado) == (2, 1): k = k[w[k] < 1.765]  # sin la rueda de repuesto
        k = k[np.unique(np.floor(np.stack([u[k], v[k]], 1) / .015), axis=0, return_index=True)[1]]; f = curva(u[k], v[k], w[k]); print('luna', eje, lado, 'se ajusta a', round(np.median(np.abs(w[k] - f(u[k], v[k]))) * 1000, 2), 'mm')
        T = P[I]; m = T.mean(1); tu, tv = m[:, a], m[:, 1]; em = m[:, eje] * lado - f(tu, tv); (a0, b0), (a1, b1) = np.min(pts, 0), np.max(pts, 0)
        caja = (T[..., a].max(1) > a0) & (T[..., a].min(1) < a1) & (T[..., 1].max(1) > b0) & (T[..., 1].min(1) < b1) & (m[:, eje] * lado > 0)
        ds = d[I[caja]]; k = np.flatnonzero(caja)[(np.abs(em[caja]) < .03) & (ds.max(1) > -.03) & (ds.min(1) < .03)]; gomas += [o.pintar_marco(U[t] * 4096, P[t][:, [a, 1]], pts) for t in I[k]]
        suya = caja & (np.abs(em) < (.004 if (eje, lado) == (2, -1) else .014)); P, Q, U, resto, _ = o.partir(P, Q, U, I[suya], P[:, a], P[:, 1], pts); hondo = al_borde(tu, tv, pts)[0]
        sobra = caja & ~suya & (hondo > MARCO) & (em < 0) & (em > -.03)
        if (eje, lado) == (2, -1): sobra |= caja & ~suya & (hondo > MARCO) & (em < .035) & (tv > 1.34)  # la pegatina y las motas; más abajo están los limpiaparabrisas
        lejos = np.hypot(tu - REPUESTO[0], tv - REPUESTO[1])
        if (eje, lado) == (2, 1): sobra |= caja & ~suya & (hondo > MARCO) & (em < np.where(lejos > .345, .08, (lejos - .20) * .65 - .012))  # el limpiaparabrisas de atrás, a medio hacer; el flanco de la rueda de repuesto se queda
        I = np.concatenate([I[~suya & ~sobra], resto]); W, G, t = o.cristal(f, pts, eje, lado, a); J.append(t + sum(map(len, V))); V.append(W); N.append(G)
    V = np.concatenate(V); return P, Q, U, I, np.unique(np.concatenate(gomas).clip(0, 4095), axis=0), (V, np.concatenate(N), np.zeros((len(V), 2))), np.concatenate(J)


def capo(P, Q):  # quita el bulto del centro del capó, un chorro de agua a medio hacer
    x, y, z = P.T; r = np.hypot(x - BULTO[0], z - BULTO[1]); arriba = (y > 1) & (y < 1.2) & (Q[:, 1] > .8); k = arriba & (r > .13) & (r < .24); f = curva(x[k], z[k] - BULTO[1], y[k]); k = np.flatnonzero((r < .13) & (y > 1) & (y < 1.2) & (np.abs(y - f(x, z - BULTO[1])) < .04))
    w = 1 - paso(.09, .13, r[k]); g = lambda a, b: f(a, b - BULTO[1]); t = g(x[k], z[k]); h = .001; n = unidad(np.stack([-(g(x[k] + h, z[k]) - t) / h, np.ones(len(k)), -(g(x[k], z[k] + h) - t) / h], 1)); print('capó: se mueve hasta', round(np.abs((y[k] - t) * w).max() * 1000, 1), 'mm')
    P, Q = P.copy(), Q.copy(); P[k, 1] += (t - y[k]) * w; Q[k] = unidad(Q[k] + (n - Q[k]) * w[:, None]); return P, Q


def tapa():  # disco oscuro por detrás de la rueda de repuesto, que al abrir la luneta queda hueca
    t = np.linspace(0, 2 * np.pi, 49)[:-1]; W = np.stack([REPUESTO[0] + .30 * np.cos(t), REPUESTO[1] + .30 * np.sin(t), np.full(48, 1.775)], 1); W = np.concatenate([W, [[*REPUESTO, 1.775]]]); k = np.arange(48)
    t = np.stack([k, (k + 1) % 48, np.full(48, 48)], 1); return np.concatenate([W, W]), np.repeat([[0., 0., 1.], [0., 0., -1.]], 49, 0), np.zeros((98, 2)), np.concatenate([t, t[:, ::-1] + 49])


def texturas(P, U, im, goma):  # la chapa roja, a plata; los pilotos, encendidos; y la máscara de lo que se tiñe
    n = 1024; C, M = [np.asarray(i).astype(np.float32) for i in im[:2]]; N3 = np.array(im[2]); pos = np.full((n, n, 3), np.nan); q = np.clip((U * n).astype(int), 0, n - 1); pos[q[:, 1], q[:, 0]] = P
    fy, fx = distance_transform_edt(np.isnan(pos[..., 0]), return_distances=False, return_indices=True); g = len(C) // n; x, y, z = [np.repeat(np.repeat(pos[fy, fx, k].astype(np.float32), g, 0), g, 1) for k in range(3)]
    marco = tuple(goma.T); C[marco] = 17; N3[marco] = [128, 128, 255];
    techo = (y > 1.655) & (np.abs(x) < .50) & ((z > -.48) & (z < .09) | (z > .30) & (z < 1.66)); blanco = np.median(C[techo], 0); C[techo] += (blanco - C[techo]) * (1 - paso(170, 215, C[techo].mean(1)))[:, None]  # motas negras en las juntas del techo
    r = np.maximum(C[..., 0], 1); vivo = 1 - np.maximum(C[..., 1], C[..., 2] * .85) / r  # cuánto de rojo tiene cada punto
    bajo = (y < .605) & ((z < -1.55) | (z > 1.60)); pinta = paso(.30, .62, vivo) * paso(28, 60, r) * ~bajo  # en los parachoques van los pilotos, los intermitentes y la matrícula
    rojo = np.median(C[pinta > .95], 0); print('rojo de la chapa', rojo.round()); C += (PLATA * (r / rojo[0])[..., None] - C) * pinta[..., None]
    liso = (y > 1) & (y < 1.2) & (np.hypot(x - BULTO[0], z - BULTO[1]) < .11); N3[liso] = [128, 128, 255]; C[liso] = np.median(C[liso], 0); pinta[liso] = 1
    piloto = (z > 1.60) & (y > .475) & (y < .575) & (np.abs(x) > .28) & (np.abs(x) < .64); E = np.zeros_like(C); luz = piloto & (r > 90) & (C[..., 1] < .42 * r); E[luz] = C[luz]
    faro = (z < -1.6) & (np.hypot(np.abs(x) - .485, y - .795) < .095); claro = paso(90, 170, C.mean(2)); M[..., 1] = np.where(faro | piloto, 40, 165 - 45 * claro)  # el original lo trae todo como un espejo: goma y plástico negro, mates; techo y llantas, satinados
    M[marco] = [0, 180, 0]; M[..., 1] += (96 - M[..., 1]) * pinta; M[..., 2] = 60 * pinta; M[..., 0] = 127.5 + 127.5 * pinta
    return [jpeg(C, 4096, 84), jpeg(M, 2048, 80), jpeg(N3, 2048, 88), jpeg(E, 1024, 85)]


if __name__ == '__main__':
    P, Q, U, I, im = o.leer(RAIZ / 'modelos/suzuki_samurai.glb'); es = separar(P, I); print('ruedas', es.sum(0)); queda = I[~es.any(1)]
    m = P[queda].mean(1); m = m[(np.abs(m[:, 0]) > .66) & (np.abs(m[:, 1] - .62) < .02)]
    for z in (-1.38, .95): k = m[np.abs(m[:, 2] - z) < .6, 2] - z; print('paso de rueda, de', round(z + k[k < 0].max(), 3), 'a', round(z + k[k > 0].min(), 3))

    r = I[es[:, 2]]; t = np.radians(RUEDAS[2][1]); A = np.array([[np.cos(t), 0, -np.sin(t)], [0, 1, 0], [np.sin(t), 0, np.cos(t)]]); V = (P - np.array(RUEDAS[2][2])) @ A.T; G = Q @ A.T; d = np.hypot(V[r][..., 1], V[r][..., 2]).max(1); k = RADIO / np.percentile(np.hypot(V[np.unique(r)][:, 1], V[np.unique(r)][:, 2]), 99.5); V = V * [1, k, k]
    dentro = d < LLANTA_R; R, W = aligerar(V, G, U, r[~dentro], GOMA, .0015), aligerar(V, G, U, r[dentro], LLANTA, .0008); print('rueda: ajuste', round(k, 4), 'desde', V[r].min((0, 1)).round(3), 'hasta', V[r].max((0, 1)).round(3))

    P, Q = capo(P, Q); P, Q, U, queda, goma, cristal, Jc = abrir(P, Q, U, queda); F = P + [0, SUBE + .02, 0]; cristal = (cristal[0] + [0, SUBE + .02, 0], *cristal[1:])
    B = aligerar(F, Q, U, queda, TRIANGULOS, .004, .3); C, J = B[:3], B[3]; m = C[0][J].mean(1); piloto = (m[:, 2] > 1.60) & (np.abs(m[:, 1] - .54) < .06) & (np.abs(m[:, 0]) > .28) & (np.abs(m[:, 0]) < .64)
    datos = np.array([len(C[0]), len(J)], '<u4').tobytes() + J.astype('<u4').tobytes() + C[0].tobytes() + np.hstack(C[1:]).astype('<f4').tobytes()
    lejos = np.frombuffer(subprocess.run(['node', RAIZ / 'tools/orion_lejos.mjs', str(LEJOS), '.03'], input=datos, stdout=subprocess.PIPE, check=True, cwd=RAIZ).stdout, '<u4')
    m = F[queda].mean(1); forro = aligerar(F, Q, U * 0, queda[(m[:, 1] > .85) & (m[:, 2] > -.97) & (m[:, 2] < 1.80) & (np.abs(m[:, 0]) < .70)], FORRO, .0015, 0, 0); T = tapa()
    forro = tuple(np.concatenate(p).astype('<f4') for p in ((forro[0], T[0]), (-forro[1], T[1]), (forro[2], T[2]))), np.concatenate([forro[3][:, ::-1], T[3] + len(forro[0])])
    mallas = [('carroceria', C, J[~piloto], 0), ('pilotos', C, J[piloto], 1), ('lejos', C, lejos, 0), ('forro', *forro, 4), ('cristales', cristal, Jc, 5), ('goma', R[:3], R[3], 2), ('tapacubos', W[:3], W[3], 3)]
    nodos = [{'name': n, 'mesh': i} for i, (n, *_) in enumerate(mallas)]; n = len(nodos); nodos += [{'name': 'caja', 'children': list(range(n - 2))}, {'name': 'rueda_dd', 'children': [n - 2, n - 1]}, {'name': 'suzuki', 'children': [n, n + 1]}]
    destino = RAIZ / 'public/datos/suzuki.glb'; ims = texturas(P, U, im, goma); o.escribir(destino, mallas, nodos, ims)
    print('caja de', C[0].min(0).round(3), 'a', C[0].max(0).round(3), '| carrocería', len(J), 'pilotos', piloto.sum(), 'lejos', len(lejos) // 3, 'forro', len(forro[1]), 'cristales', len(Jc), 'goma', len(R[3]), 'llanta', len(W[3]), '|', destino.stat().st_size // 1024, 'KB', [len(i) // 1024 for i in ims])
