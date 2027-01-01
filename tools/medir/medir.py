"""Mide una carretera real con el láser y la ortofoto del IGN y la escribe en los datos del juego. El método, en docs/medir-una-ruta.md.

  python3 tools/medir/medir.py lomba            todos los pasos
  python3 tools/medir/medir.py lomba eje perfil escribir comprobar      solo esos
  python3 tools/medir/medir.py lomba ver 3050 3140      hojas con lo que se ve cada 90 m, para revisarlo a ojo

Pasos: partida teselas nube raya bordes eje perfil escribir margen comprobar. Lo intermedio va a tools/cache/<zona>/medir/; las teselas y la nube no se repiten si ya están ahí.
Coordenadas del juego: x = este - 693500, z = 4660500 - norte (UTM 29N, EPSG:25829). s = metros desde el principio de la vía; lat = metros a la derecha.
"""
import glob, io, json, os, sys, time, warnings
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import PchipInterpolator
from scipy.linalg import solveh_banded
from scipy.ndimage import binary_dilation, gaussian_filter, gaussian_filter1d as g1, map_coordinates, maximum_filter, median_filter
from scipy.sparse import diags
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree

warnings.simplefilter('ignore')
AQUI = os.path.dirname(os.path.abspath(__file__)) + '/'
RAIZ = os.path.abspath(AQUI + '../..') + '/'
OX, OY = 693500, 4660500
ZONA = sys.argv[1] if len(sys.argv) > 1 else 'lomba'
C = json.load(open(f'{AQUI}{ZONA}.json', encoding='utf8'))
DATOS, CACHE = f'{RAIZ}public/datos/{ZONA}/', f'{RAIZ}tools/cache/{ZONA}/medir/'
PARTIDA = f'{AQUI}partida_{ZONA}.json'
SEPARA = [0, .25, .5, .75, 1, 1.5, 2, 2.5, 3, 4, 5, 6]  # el mismo que en src/mundo.js
os.makedirs(CACHE + 't', exist_ok=True)
rampa = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
pc = lambda v, *p: ' '.join('%.3f' % q for q in np.nanpercentile(np.abs(v), p))


# ---------- vía de partida: la de OpenStreetMap o una medida anterior. Todas las `s` y los `lat` de la configuración son sobre ella ----------
def partida():
    if os.path.exists(PARTIDA): return print('ya hay partida')
    j = json.load(open(DATOS + 'mundo.json', encoding='utf8')); v = j['carreteras'][C['ref']]; n = len(v['puntos']) // 3
    json.dump(dict(paso=v['paso'], puntos=v['puntos'], medio=v.get('medio') or [3.4] * n, desvio=v.get('desvio') or [0] * n, puentes=v.get('puentes') or [],
                   otras={k: c['puntos'] for k, c in j['carreteras'].items() if k != C['ref']}), open(PARTIDA, 'w'), separators=(',', ':'))


def via0():
    v = json.load(open(PARTIDA)); return np.array(v['puntos']).reshape(-1, 3), v['paso'], np.array(v['medio']), v


def sobre0(s):  # punto y rumbo de la vía de partida en cada s
    P, paso, _, _ = via0(); k = np.arange(len(P)) * paso; x, z = np.interp(s, k, P[:, 0]), np.interp(s, k, P[:, 2]); tx, tz = np.gradient(x, s), np.gradient(z, s); n = np.hypot(tx, tz); return x, z, tx / n, tz / n


def rumbo(x, z): tx, tz = np.gradient(x), np.gradient(z); n = np.hypot(tx, tz); return tx / n, tz / n


FIN = lambda: int(C['fin']) + 13


# ---------- ortofoto desenrollada a lo largo de la vía ----------
T, G = 120, .125
CAPAS = {'act': ('https://www.ign.es/wms-inspire/pnoa-ma', 'OI.OrthoimageCoverage'), **{str(a): ('https://www.ign.es/wms/pnoa-historico', f'PNOA{a}') for a in (2010, 2014, 2017, 2020, 2023)}}


def teselas(capas=('act', '2014')):
    import requests
    x, z, _, _ = sobre0(np.arange(0, FIN(), 5.)); K = sorted({(int((a + OX + d) // T), int((OY - b + e) // T)) for a, b in zip(x, z) for d in (-14, 0, 14) for e in (-14, 0, 14)})

    def baja(a):
        c, i, k = a; f = f'{CACHE}t/{c}_{i}_{k}.png'
        if os.path.exists(f): return 0
        u, l = CAPAS[c]; q = dict(service='WMS', version='1.3.0', request='GetMap', layers=l, styles='', crs='EPSG:25829', bbox=f'{i * T},{k * T},{(i + 1) * T},{(k + 1) * T}', width=int(T / G), height=int(T / G), format='image/png' if c == 'act' else 'image/jpeg')
        for intento in range(3):
            try: Image.open(io.BytesIO(requests.get(u, params=q, timeout=40).content)).convert('RGB').save(f); return 1
            except Exception as e: err = e
        print('no se pudo bajar', a, str(err)[:80]); return 0
    with ThreadPoolExecutor(6) as e: print(len(K) * len(capas), 'teselas de ortofoto, bajadas', sum(e.map(baja, [(c, *k) for c in capas for k in K])))


def tira(capa, s, lats):
    x, z, tx, tz = sobre0(s); E = OX + x[:, None] - tz[:, None] * lats; N = OY - (z[:, None] + tx[:, None] * lats); out = np.zeros(E.shape + (3,), np.float32); I, J = np.floor(E / T).astype(int), np.floor(N / T).astype(int)
    for i, k in set(zip(I.ravel(), J.ravel())):
        f = f'{CACHE}t/{capa}_{i}_{k}.png'
        if not os.path.exists(f): continue
        a = np.asarray(Image.open(f), np.float32); m = (I == i) & (J == k); px, py = (E[m] - i * T) / G - .5, ((k + 1) * T - N[m]) / G - .5
        for b in range(3): out[m, b] = map_coordinates(a[..., b], [py, px], order=1, mode='nearest')
    return out


# ---------- nube de puntos del láser a menos de 45 m de la vía ----------
def recorta(f):
    import laspy
    P, paso, _, _ = via0(); x, z, _, _ = sobre0(np.arange(0, (len(P) - 1) * paso, .5)); x, y = x + OX, OY - z; t = cKDTree(np.c_[x, y]); sal = [np.zeros((0, 7))]; x0, y0 = x.min() - 60, y.min() - 60  # primero, a bulto por casillas de 15 m
    cas = np.zeros((int((x.max() - x0 + 60) // 15) + 1, int((y.max() - y0 + 60) // 15) + 1), bool); cas[((x - x0) // 15).astype(int), ((y - y0) // 15).astype(int)] = True; cas = binary_dilation(cas, np.ones((9, 9)))
    with laspy.open(f) as r:
        for c in r.chunk_iterator(3_000_000):
            X, Y = np.asarray(c.x), np.asarray(c.y); i, k = ((X - x0) // 15).astype(int), ((Y - y0) // 15).astype(int); m = (i >= 0) & (k >= 0) & (i < cas.shape[0]) & (k < cas.shape[1]); m[m] = cas[i[m], k[m]]; i = np.flatnonzero(m)
            if not len(i): continue
            d, _ = t.query(np.c_[X[i], Y[i]], distance_upper_bound=45); i = i[np.isfinite(d)]
            sal.append(np.c_[X[i] - OX, OY - Y[i], np.asarray(c.z)[i], np.asarray(c.intensity)[i], np.asarray(c.classification)[i], np.asarray(c.return_number)[i], np.asarray(c.number_of_returns)[i]])
    return np.vstack(sal)


def nube():  # columnas: x, z, altitud, intensidad, clase, retorno, retornos
    if os.path.exists(CACHE + 'nube.npy'): return print('ya está recortada')
    F = sorted(glob.glob(os.path.expanduser(C['laz'])))
    if not F: raise SystemExit(f'No hay archivos LAZ en {C["laz"]}: ver docs/medir-una-ruta.md')
    with ProcessPoolExecutor(3) as e: a = np.vstack(list(e.map(recorta, F)))
    np.save(CACHE + 'nube.npy', a); print(len(F), 'archivos,', len(a), 'puntos junto a la vía')


def proyecta(x, z, q, lejos):  # índice (con decimales) y lat de cada punto sobre un eje
    tx, tz = rumbo(x, z); d, j = cKDTree(np.c_[x, z]).query(q, distance_upper_bound=lejos, workers=3); ok = np.isfinite(d); q, j = q[ok], j[ok]; paso = np.hypot(np.diff(x), np.diff(z)).mean()
    return ok, np.clip(((q[:, 0] - x[j]) * tx[j] + (q[:, 1] - z[j]) * tz[j]) / paso + j, 0, len(x) - 1.001), -(q[:, 0] - x[j]) * tz[j] + (q[:, 1] - z[j]) * tx[j]


def rasante(si, la, zz, h0):
    """Altura del eje y caída por metro a cada lado, todo a la vez: mínimos cuadrados con suavidad que van dejando fuera ramas y coches. Incógnitas intercaladas (y, izquierda, derecha): sistema en banda."""
    M = len(h0); i = si.astype(int); t = si - i; il, ir = np.where(la < 0, la, 0.), np.where(la >= 0, la, 0.); F = np.stack([1 - t, (1 - t) * il, (1 - t) * ir, t, t * il, t * ir], 1); ix = 3 * i[:, None] + np.arange(6); R = np.zeros((7, 3 * M))

    def pen(o, co, l):
        j = np.arange(M - len(co) + 1)
        for p in range(len(co)):
            for r in range(p, len(co)): np.add.at(R[3 * (r - p)], 3 * (j + p) + o, l * co[p] * co[r])
    pen(0, [1, -2, 1], 6.); pen(0, [-1, 1], 1e-8)
    for o in (1, 2): pen(o, [1, -2, 1], 60.); pen(o, [-1, 1], .64); R[0, o::3] += .02
    x = np.zeros(3 * M); x[0::3] = h0
    for sg in (.5, .35, .25, .18, .12, .09, .07, .06, .05, .05, .05):
        res = zz - (F * x[ix]).sum(1); li = np.where(res > 0, 2.2, 3.5) * sg; w = np.clip(1 - (res / li) ** 2, 0, None) ** 2; ab = R.copy(); rh = np.zeros(3 * M)
        for p in range(6):
            rh += np.bincount(ix[:, p], F[:, p] * w * zz, 3 * M)
            for r in range(p, 6): ab[r - p] += np.bincount(ix[:, p], F[:, p] * F[:, r] * w, 3 * M)
        x = solveh_banded(ab, rh, lower=True)
    return x[0::3], x[1::3], x[2::3], zz - (F * x[ix]).sum(1)


# ---------- raya central en la ortofoto ----------
def raya():
    la = np.arange(-4.5, 4.51, .05); trozo = lambda s0: tira('act', np.arange(s0, s0 + 100, .25), la).mean(2)
    with ThreadPoolExecutor(3) as e: I = np.vstack(list(e.map(trozo, range(0, FIN(), 100))))
    s = np.arange(len(I)) * .25; W = np.clip(I - (np.roll(I, 8, 1) + np.roll(I, -8, 1)) / 2, 0, 60); W = g1(g1(W, 19.2, axis=0), 1.2, axis=1); c = np.abs(la) < C.get('busca', 1.3); d = la[c][W[:, c].argmax(1)]; f = W[:, c].max(1) / (np.median(W[:, c], 1) + 1.5)
    np.save(CACHE + 'raya.npy', np.c_[s, d, f]); print('raya visible en la foto en el %d %% de la ruta' % (100 * (f > 2.2).mean()))


# ---------- bordes del asfalto en el láser: el asfalto es oscuro y lo de fuera, claro. Centro y medio ancho a la vez, por programación dinámica ----------
def bordes():
    P, paso, medio, _ = via0(); N = np.load(CACHE + 'nube.npy'); f = np.arange(0, (len(P) - 1) * paso, .25); x, z, _, _ = sobre0(f); ok, sl, la = proyecta(x, z, N[:, :2], 46); N = N[ok]; s = np.interp(sl, np.arange(len(f)), f); k = np.arange(len(P)) * paso
    m = (np.abs(la) < 2.4) & np.isin(N[:, 4], (2, 12)) & (N[:, 5] == N[:, 6]); y = rasante(np.clip(s[m] / paso, 0, len(P) - 1.001), la[m], N[m, 2], P[:, 1])[0]
    h = N[:, 2] - np.interp(s, k, y); m = (np.abs(la) < 7) & (np.abs(h) < 2.5); np.save(CACHE + 'pegado.npy', np.c_[s, la, h, N[:, 3], N[:, 4]][m]); m &= (N[:, 5] == N[:, 6]) & np.isin(N[:, 4], (1, 2, 3, 12)); F = np.c_[s, la, h, N[:, 3]][m]; np.save(CACHE + 'asfalto.npy', F)
    DS, DL, H = .5, .05, 6.; NS, nl = int(FIN() / DS), int(2 * H / DL); S = (np.arange(NS) + .5) * DS; Lc = -H + (np.arange(nl) + .5) * DL; F = F[np.abs(F[:, 2]) < 1]; caj = [np.arange(NS + 1) * DS, -H + np.arange(nl + 1) * DL]
    w = gaussian_filter(np.histogram2d(F[:, 0], F[:, 1], bins=caj)[0], (2.4, 1.6)); I = gaussian_filter(np.histogram2d(F[:, 0], F[:, 1], bins=caj, weights=F[:, 3])[0], (2.4, 1.6)) / (w + 1e-6); conf = np.clip(w / .012, 0, 1)
    c = np.abs(Lc) < 1.4; asf = np.array([np.median(I[i, c][conf[i, c] > .5]) if (conf[i, c] > .5).sum() > 8 else np.nan for i in range(NS)]); k = np.isfinite(asf); R = I / median_filter(np.interp(S, S[k], asf[k]), 61)[:, None]; n = int(.45 / DL)
    cs, cw = (np.cumsum(np.pad(v, ((0, 0), (1, 0))), 1) for v in (R * conf, conf)); j = np.arange(nl); a, f = np.clip(j - n, 0, nl), np.clip(j + n, 0, nl); media = lambda p, q: (cs[:, q] - cs[:, p]) / (cw[:, q] - cw[:, p] + 1e-3); hay = lambda p, q: np.clip((cw[:, q] - cw[:, p]) / n * 1.6, 0, 1)
    iz, de = media(a, j), media(j, f); nota = lambda fu, den: (np.clip(fu - den, -.6, .9) / .9 - np.clip((den - 1.18) * 2.5, 0, 1)) * hay(a, j) * hay(j, f); A, B = nota(iz, de), nota(de, iz)
    CE, Q = np.arange(-2.4, 2.41, .05), np.arange(1.4, 3.81, .05); nc, nq = len(CE), len(Q); IA, IB = (np.clip(np.round((CE[:, None] + g * Q[None] + H) / DL).astype(int), 0, nl - 1) for g in (-1, 1))
    M = [(a, b) for a in (-2, -1, 0, 1, 2) for b in (-1, 0, 1)]; pen = [.10 * abs(a) + .05 * a * a + .22 * abs(b) for a, b in M]; sc = np.zeros((nc, nq)); G = np.zeros((NS, nc, nq), np.int8)
    for i in range(NS):
        best = np.full((nc, nq), -1e9); arg = np.zeros((nc, nq), np.int8); pad = np.pad(sc, 2, constant_values=-1e9)
        for t, ((a, b), p) in enumerate(zip(M, pen)): x = pad[2 + a:2 + a + nc, 2 + b:2 + b + nq] - p; q = x > best; best[q] = x[q]; arg[q] = t
        sc = best + A[i, IA] + B[i, IB]; G[i] = arg
    a, b = np.unravel_index(sc.argmax(), sc.shape); cc, qq = np.empty(NS), np.empty(NS)
    for i in range(NS - 1, -1, -1): cc[i], qq[i] = CE[a], Q[b]; t = M[G[i, a, b]]; a += t[0]; b += t[1]
    r = np.arange(NS); sa, sb = A[r, np.clip(np.round((cc - qq + H) / DL).astype(int), 0, nl - 1)], B[r, np.clip(np.round((cc + qq + H) / DL).astype(int), 0, nl - 1)]; np.save(CACHE + 'bordes.npy', np.c_[S, cc, qq, sa, sb]); print('bordes claros en el %d %%' % (100 * ((g1(sa, 4) > .12) & (g1(sb, 4) > .12)).mean()))


# ---------- eje: raya de la foto, raya del láser, centro entre bordes y puntos a mano, con una curva suave que descarta lo que no cuadra ----------
def eje():
    B, rr, F = (np.load(f'{CACHE}{f}.npy') for f in ('bordes', 'raya', 'asfalto')); F = F[np.abs(F[:, 2]) < .6]; N = FIN(); S = np.arange(N) * 1.; mano = np.full(N, np.nan)
    for t in C['mano']: a = np.array(t, float); i = np.arange(int(a[0, 0]), min(N - 1, int(a[-1, 0])) + 1); mano[i] = PchipInterpolator(a[:, 0], a[:, 1])(i)
    cc = np.interp(S, B[:, 0], B[:, 1]); f = np.minimum(*(np.interp(S, B[:, 0], g1(B[:, k], 4)) for k in (3, 4))); guia = np.where(np.isfinite(mano), mano, cc)
    L = np.arange(-1.2, 1.225, .05); W = np.zeros((N, len(L) - 1)); V = W.copy(); u = F[:, 1] - np.interp(F[:, 0], S, guia); k = np.abs(u) < 1.2; si = np.clip(np.round(F[k, 0]).astype(int), 0, N - 1); li = ((u[k] + 1.2) / .05).astype(int).clip(0, len(L) - 2)
    np.add.at(W, (si, li), 1); np.add.at(V, (si, li), F[k, 3]); w = gaussian_filter(W, (4, 1.2)); K = (gaussian_filter(V, (4, 1.2)) / (w + 1e-6) - gaussian_filter(V, (4, 7)) / (gaussian_filter(W, (4, 7)) + 1e-6)) / 7000 * (w > .02); Lc = L[:-1] + .025; K[:, np.abs(Lc) > .65] = 0
    lz = guia + Lc[K.argmax(1)]; bueno = (K.max(1) > .10) & (np.abs(g1(lz, 2) - lz) < .12); o, of = np.interp(S, rr[:, 0], rr[:, 1]), np.interp(S, rr[:, 0], rr[:, 2]); libre = ~np.isfinite(mano)
    e = lambda d, sg: 1 / sg ** 2 / (1 + (d / (2.5 * sg)) ** 2) ** 2; pesos = lambda x: [(cc, ((f > .15) & libre) * e(cc - x, .15)), (lz, bueno * e(lz - x, .07)), (o, (of > 2.5) * e(o - x, .09)), (np.nan_to_num(mano), ~libre * (1 / .22 ** 2))]
    D2 = diags([1., -2., 1.], [0, 1, 2], shape=(N - 2, N)).tocsc(); x = g1(guia, 3)
    for _ in range(12): p = pesos(x); w = sum(q for _, q in p) + 1e-3; x = spsolve((diags(w) + 2.2e4 * D2.T @ D2).tocsc(), sum(a * q for a, q in p) + 1e-3 * x)
    p = pesos(x); v = slice(int(C['ini']), int(C['fin'])); print('el eje se mueve: mediana, p90, p99 y máximo', pc(x[v], 50, 90, 99, 100), '| metros sin ninguna pista', int((~sum((q > 5) for _, q in p).astype(bool)).sum()))
    for q, n in zip(p, ('bordes', 'raya láser', 'raya foto')): k = q[1] > 0; print('  a', n, 'mediana y p90', pc((q[0] - x)[k], 50, 90))
    np.save(CACHE + 'eje.npy', np.c_[S, x])
    # línea blanca de cada borde, en la foto y en el láser, respecto al eje nuevo
    A = np.arange(1.4, 3.8, .05); G = np.arange(-7, 7.01, .1); g = tira('act', S, G).astype(float).min(-1); g -= np.median(g, 1, keepdims=True); u = F[:, 1] - np.interp(F[:, 0], S, x); caj = [np.arange(N + 1) - .5, np.arange(-5, 5.01, .05)]; q = np.arange(-5, 5, .05) + .025; out = [S]
    w = gaussian_filter(np.histogram2d(F[:, 0], u, bins=caj)[0], (5, 1.2)); I = gaussian_filter(np.histogram2d(F[:, 0], u, bins=caj, weights=F[:, 3])[0], (5, 1.2)) / (w + 1e-6)
    for l in (-1, 1):
        M = gaussian_filter(np.array([np.interp(x[i] + l * A, G, g[i]) for i in range(N)]), (5, .6)); cr = M - .5 * (np.roll(M, 5, 1) + np.roll(M, -5, 1)); cr[:, :5] = cr[:, -5:] = 0; out.append(np.where(cr.max(1) > 7, A[cr.argmax(1)], np.nan))
        Q = np.array([np.interp(A, (l * q)[::l], I[i][::l]) for i in range(N)]); Q /= np.median(Q[:, :6], 1, keepdims=True); out.append(np.array([A[np.argmax(r > 1.45)] if (r > 1.45).any() else np.nan for r in Q]))
    np.save(CACHE + 'linea.npy', np.c_[tuple(out)])


# ---------- eje definitivo cada 2 m, anchura, altura, peralte y bombeo; y perfil de la cuneta a cada lado ----------
def perfil():
    P, paso, _, _ = via0(); E = np.load(CACHE + 'eje.npy')[:, 1]; Ln = np.load(CACHE + 'linea.npy'); n0 = len(P); R = max(1, round(paso / 2)); M = R * (n0 - 1) + 1; pn = paso / R; s = np.arange(M) * pn; f = np.minimum(s / paso, n0 - 1.0001); i = f.astype(int); t = f - i
    tx, tz = rumbo(P[:, 0], P[:, 2]); m = lambda A: A[i] * (1 - t) + A[i + 1] * t; ax, az = m(tx), m(tz); n = np.hypot(ax, az); fin = int(C['fin']) + 1; c = np.where(s > fin, E[fin] * rampa(fin + 60, fin, s), np.interp(s, np.arange(len(E)), E)); x, z = g1(m(P[:, 0]) - az / n * c, .6, mode='nearest'), g1(m(P[:, 2]) + ax / n * c, .6, mode='nearest')
    S1 = Ln[:, 0]; lin = np.nanmean([np.nanmedian(np.c_[Ln[:, a], Ln[:, b] + .2, Ln[:, b] + .2], 1) for a, b in ((1, 2), (3, 4))], 0)  # el láser ve el borde de la línea, unos 20 cm antes que su centro
    for a, b, lo, hi in C['linea']['limites']: lin[a:b] = np.clip(lin[a:b], lo, hi)
    for a, b, v0, *v1 in C['linea']['fijas']: b = min(b, len(lin)); lin[a:b] = np.linspace(v0, (v1 or [v0])[0], b - a)
    k = np.isfinite(lin); A = np.interp(s, S1, g1(median_filter(np.interp(S1, S1[k], lin[k]), 31, mode='nearest'), 4)) + .12  # asfalto: 12 cm más allá de la línea
    N = np.load(CACHE + 'nube.npy'); ok, sl, la = proyecta(x, z, N[:, :2], 16); N = N[ok]; k = (np.abs(la) < np.interp(sl, np.arange(M), A) - .15) & ~np.isin(N[:, 4], (7, 18)); y, pi, pd, res = rasante(sl[k], la[k], N[k, 2], np.interp(s, np.arange(n0) * paso, P[:, 1]))
    b = np.abs(res) < .15; cu = np.convolve(np.bincount(sl[k][b].astype(int), minlength=M), np.ones(3), 'same') < 6; v = slice(int(C['ini'] / pn), int(C['fin'] / pn)); g = np.diff(y) / pn; print('altura: residuo mediana y p90', pc(res[b], 50, 90), '| metros casi sin puntos', int(cu[v].sum() * pn), '| pendiente máxima %.1f %%' % (100 * np.abs(g[v]).max()), '| peralte p99 y máximo %.1f %.1f %%' % tuple(100 * np.percentile(np.abs(pi + pd)[v] / 2, (99, 100))))
    ld = .125; nl = int(6.5 / ld); q = np.arange(nl) * ld; cun = []
    for l, p in ((-1, pi), (1, pd)):  # filas cada metro, de cerca a lejos para tapar los huecos
        u = l * la - np.interp(sl, np.arange(M), A); k = (u > -.25) & (u < 6.5) & (N[:, 4] == 2); i = np.minimum(np.round(sl[k] * 2).astype(int), 2 * M - 1); j = np.floor(u[k] / ld + .5).astype(int).clip(0, nl - 1); d = N[k, 2] - np.interp(np.arange(2 * M) / 2, np.arange(M), y + l * A * p)[i]; o = np.abs(d) < 9
        W = np.zeros((2 * M, nl)); H = W.copy(); np.add.at(W, (i[o], j[o]), 1); np.add.at(H, (i[o], j[o]), d[o]); W[:, 0] += 6; nu, de = np.zeros_like(W), np.zeros_like(W)
        for sg, pe in (((.6, .6), 1), ((1.2, 1.2), .05), ((2.5, 3), 2e-3), ((6, 5), 5e-5), ((20, 10), 1e-7)): nu += pe * gaussian_filter(H, sg); de += pe * gaussian_filter(W, sg)
        t = nu / (de + 1e-12); t[:, 0] = 0; f = np.arange(M) * 2; t = (t[np.maximum(f - 1, 0)] + 2 * t[f] + t[np.minimum(f + 1, 2 * M - 1)]) / 4; cun.append([np.interp(SEPARA, q, r) for r in t]); print('cuneta', 'izquierda' if l < 0 else 'derecha', 'residuo mediana y p90', pc(d[o] - t[np.minimum(i[o] // 2, M - 1), j[o]], 50, 90))
    np.save(CACHE + 'via.npy', np.c_[s, x, z, y, pi, pd, A]); np.save(CACHE + 'cuneta.npy', np.array(cun))


# ---------- datos del juego: mundo.json, cuneta.bin y franja.bin ----------
def mdt(px, pz):  # modelo del terreno de 2 m del IGN
    import requests
    from pyproj import Transformer
    L = .004; K = f'{RAIZ}tools/cache/{ZONA}/mdt2/'; os.makedirs(K, exist_ok=True); lo, la = Transformer.from_crs(25829, 4258, always_xy=True).transform(px + OX, OY - pz); i, j = np.floor(la / L).astype(int), np.floor(lo / L).astype(int); r = np.full(px.shape, np.nan)

    def lee(a):
        a, b = a; f = f'{K}{a}_{b}.json'
        if not os.path.exists(f):
            u = f'https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=2.0.1&request=GetCoverage&coverageId=Elevacion4258_2&subset=Lat({a * L:.4f},{(a + 1) * L:.4f})&subset=Long({b * L:.4f},{(b + 1) * L:.4f})&format=application/asc'
            x = requests.get(u, timeout=50).text; l = x[x.index('ncols'):].split('\n'); nc, nr = int(l[0].split()[1]), int(l[1].split()[1]); g = [[float(q) for q in v.split()] for v in l if len(v.split()) > 9][:nr]; assert len(g) == nr and all(len(v) == nc and min(v) > 100 for v in g), a; json.dump(dict(nc=nc, nr=nr, g=g), open(f, 'w'))
        return a, b, json.load(open(f))
    with ThreadPoolExecutor(4) as e:
        for a, b, t in e.map(lee, sorted(set(zip(i.ravel().tolist(), j.ravel().tolist())))):
            k = (i == a) & (j == b); g = np.array(t['g']); u, v = np.clip((a + 1 - la[k] / L) * t['nr'] - .5, 0, t['nr'] - 1.001), np.clip((lo[k] / L - b) * t['nc'] - .5, 0, t['nc'] - 1.001); p, q = u.astype(int), v.astype(int); u, v = u - p, v - q; r[k] = (g[p, q] * (1 - v) + g[p, q + 1] * v) * (1 - u) + (g[p + 1, q] * (1 - v) + g[p + 1, q + 1] * v) * u
    return r


def escribir():
    P, paso, _, V0 = via0(); J = json.load(open(DATOS + 'mundo.json', encoding='utf8')); c = J['carreteras'][C['ref']]; s, x, z, y, pi, pd, A = np.load(CACHE + 'via.npy').T; M = len(s); tx, tz = rumbo(x, z)
    # el eje de antes, sobre el que se anotaron las calles, visto desde el nuevo
    n = len(P); a, b = np.maximum(np.arange(n) - 1, 0), np.minimum(np.arange(n) + 1, n - 1); ux, uz = P[b, 0] - P[a, 0], P[b, 2] - P[a, 2]; l = np.hypot(ux, uz); d = np.array(V0['desvio']); k = np.arange(M) * s[1] / paso; dx = np.interp(k, np.arange(n), P[:, 0] + uz / l * d) - x; dz = np.interp(k, np.arange(n), P[:, 2] - ux / l * d) - z
    r = lambda v, q: [round(float(e), q) for e in v]; c.update(paso=round(float(s[1]), 5), puntos=r(np.c_[x, y, z].ravel(), 3), desvio=r(dx * tz - dz * tx, 2), avance=r(dx * tx + dz * tz, 2), medio=r(A, 2), caida=[[int(round(1000 * e)) for e in v] for v in (pi, pd)], rayas=C['rayas'])
    # suelo del láser en cuadrícula de 2 m, a varias escalas para tapar huecos
    N = np.load(CACHE + 'nube.npy'); g = N[N[:, 4] == 2]; x0, z0 = np.floor(np.array([x.min(), z.min()]) / 64) * 64 - 64; nx, nz = int((x.max() - x0) // 2 + 70), int((z.max() - z0) // 2 + 70); i, j = np.round((g[:, 0] - x0) / 2).astype(int), np.round((g[:, 1] - z0) / 2).astype(int); ok = (i < nx) & (j < nz) & (i >= 0) & (j >= 0); W = np.zeros((nx, nz)); H = W.copy(); h0 = g[:, 2].mean()
    np.add.at(W, (i[ok], j[ok]), 1); np.add.at(H, (i[ok], j[ok]), g[ok, 2] - h0); W2 = np.minimum(W, 4); H = H / np.maximum(W, 1) * W2; nu, de = np.zeros_like(W), np.zeros_like(W)
    for sg, pe in ((.35, 1), (1, .02), (2.5, 5e-4), (6, 1e-5)): nu += pe * gaussian_filter(H, sg); de += pe * gaussian_filter(W2, sg)
    S = nu / (de + 1e-12) + h0; seguro = gaussian_filter(W2, 2.5) > .12

    def suelo(px, pz): f, q = (px - x0) / 2, (pz - z0) / 2; a, b = np.clip(f.astype(int), 0, nx - 2), np.clip(q.astype(int), 0, nz - 2); u, v = f - a, q - b; return (S[a, b] * (1 - v) + S[a, b + 1] * v) * (1 - u) + (S[a + 1, b] * (1 - v) + S[a + 1, b + 1] * v) * u
    T = cKDTree(np.c_[x, z])
    for ref, o in J['carreteras'].items():  # las otras carreteras, a la altura del láser donde se juntan con esta
        if ref == C['ref']: continue
        p = np.array(V0['otras'][ref]).reshape(-1, 3); dd, ii = T.query(p[:, [0, 2]]); w = 1 - rampa(22, 42, dd); e = np.arange(len(p)) * o['paso']
        for a, b in o.get('puentes') or []: w *= rampa(8, 30, np.maximum(np.maximum(a - e, e - b), 0))
        if w.max() <= 0: continue
        al = (p[:, 0] - x[ii]) * -tz[ii] + (p[:, 2] - z[ii]) * tx[ii]; q = np.where(w > 0, suelo(p[:, 0], p[:, 2]), p[:, 1]); q = np.where(dd < 5, y[ii] + np.where(al < 0, pi[ii], pd[ii]) * np.clip(al, -A[ii], A[ii]), q); q = np.where(w > 0, g1(q, .7, mode='nearest'), q); p[:, 1] = p[:, 1] * (1 - w) + q * w; o['puntos'] = r(p.ravel(), 2)
    for t in J['rutas']:
        if t['ref'] == C['ref']: e = np.diff(g1(y, 2)[int(t['ini'] / s[1]):int(t['fin'] / s[1])]); t['sube'], t['baja'] = int(round(e[e > 0].sum())), int(round(-e[e < 0].sum())); print('sube', t['sube'], 'm y baja', t['baja'])
    json.dump(J, open(DATOS + 'mundo.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False); np.round(np.load(CACHE + 'cuneta.npy') * 100).clip(-3000, 3000).astype('<i2').tofile(DATOS + 'cuneta.bin')
    # franja: láser cerca, MDT de 2 m más lejos y nada donde ya vale el relieve de 10 m. Enteros de 16 bits: nº de teselas y, por cada una, i, j y 33 x 33 diferencias en cm, cada 2 m
    h = np.fromfile(DATOS + 'relieve.bin', '<u2').astype(float).reshape(J['n'], -1) * J['escala'] + J['hmin']

    def relieve(px, pz):
        cat = lambda t: (lambda a, b, d: (a, b, 1 - a - b - d, d))(-.5 * t * (1 - t) ** 2, 1 + t * t * (1.5 * t - 2.5), -.5 * t * t * (1 - t)); fx, fz = (np.clip((v + J['medio']) / J['paso'], 1, J['n'] - 3.001) for v in (px, pz)); i, j = fx.astype(int), fz.astype(int); a, b = cat(fx - i), cat(fz - j)
        return sum(b[q] * sum(a[p] * h[j + q - 1, i + p - 1] for p in range(4)) for q in range(4))
    cl = sorted({(int(np.floor((a + e) / 64)), int(np.floor((b + f) / 64))) for a, b in zip(x[::4], z[::4]) for e in range(-50, 51, 10) for f in range(-50, 51, 10) if e * e + f * f <= 2500}); I, K = np.array(cl).T; u = np.arange(33) * 2.; px = I[:, None, None] * 64 + np.broadcast_to(u, (33, 33)); pz = K[:, None, None] * 64 + np.broadcast_to(u[:, None], (33, 33))
    q = np.c_[px.ravel(), pz.ravel()]; d = T.query(q)[0].reshape(px.shape); ag = np.array([[v['puntos'][k], v['puntos'][k + 2], v['media']] for v in J['rios'] for k in range(0, len(v['puntos']), 3)] or [[1e9, 1e9, 0]]); dr, ir = cKDTree(ag[:, :2]).query(q, k=min(12, len(ag))); dr = np.min((dr - ag[ir, 2]).reshape(len(q), -1), 1).reshape(px.shape)
    R0 = relieve(px, pz); m = mdt(px, pz); m = np.where(np.isnan(m), R0, m); a, b = np.round((px - x0) / 2).astype(int).clip(0, nx - 1), np.round((pz - z0) / 2).astype(int).clip(0, nz - 1); m += (1 - rampa(28, 40, d)) * seguro[a, b] * (S[a, b] - m)
    t = np.round((m - R0) * (1 - rampa(36, 50, d)) * rampa(6, 26, dr) * 100).astype(int); k = [n for n in range(len(cl)) if t[n].any()]; np.concatenate([[len(k)], *(np.r_[cl[n], t[n].ravel()] for n in k)]).astype('<i2').tofile(DATOS + 'franja.bin'); print('franja:', len(k), 'teselas')  # junto al río manda el cauce tallado


# ---------- márgenes: cada árbol y cada mata a menos de 14 m del asfalto ----------
def margen():
    c = json.load(open(DATOS + 'mundo.json', encoding='utf8'))['carreteras'][C['ref']]; x, _, z = np.array(c['puntos']).reshape(-1, 3).T; A = np.array(c['medio']); N = np.load(CACHE + 'nube.npy'); ok, f, la = proyecta(x, z, N[:, :2], 21); N = N[ok]; s = f * c['paso']
    g = N[N[:, 4] == 2]; d, k = cKDTree(g[:, :2]).query(N[:, :2], k=5, workers=-1); w = 1 / (d + .05); h = N[:, 2] - (g[k, 2] * w).sum(1) / w.sum(1); u = np.abs(la) - A[f.astype(int)]
    v = (u > .3) & (u < 14) & (s > C['ini'] - 15) & (s < C['fin'] + 40) & (h < 35) & np.isin(N[:, 4], (3, 4, 5)); N, h = N[v], h[v]; x0, z0 = N[:, :2].min(0) - 3
    # árboles: los picos de la copa, más separados cuanto más altos
    q = .5; i, j = ((N[:, 0] - x0) / q).astype(int), ((N[:, 1] - z0) / q).astype(int); H = np.zeros((i.max() + 8, j.max() + 8)); np.maximum.at(H, (i, j), h); H = gaussian_filter(H, .9); pico = np.zeros_like(H, bool)
    for lado, a, b in ((5, 0, 7), (7, 7, 12), (9, 12, 99)): pico |= (H == maximum_filter(H, lado)) & (H >= a) & (H < b)
    a, b = np.nonzero(pico & (H > 2.4)); arb = np.c_[x0 + (a + .5) * q, z0 + (b + .5) * q, H[a, b] * 1.06]
    # matas: los corros de puntos entre 30 cm y 2,4 m, empezando por los más altos y sin encimarlos
    k = (h > .3) & (h < 2.4); M, hm = N[k], h[k]; q = .7; cel = ((M[:, 0] - x0) / q).astype(int) * 100000 + ((M[:, 1] - z0) / q).astype(int); _, r, n = np.unique(cel, return_inverse=True, return_counts=True); suma = lambda e: np.bincount(r, e) / n
    o = np.lexsort((hm, r)); fin = np.cumsum(n); alta = hm[o][np.maximum(fin - 1 - (n * .15).astype(int), 0)]; B = np.c_[suma(M[:, 0]), suma(M[:, 1]), alta][n >= 3]; B = B[np.argsort(-B[:, 2])]; T = cKDTree(B[:, :2]); vale = np.ones(len(B), bool)
    for p in range(len(B)):
        if vale[p]: y = [e for e in T.query_ball_point(B[p, :2], .45 + .25 * B[p, 2]) if e > p]; vale[y] = False
    B = B[vale]; todo = np.r_[np.c_[arb, np.zeros(len(arb))], np.c_[B, np.ones(len(B))]]; print(len(arb), 'árboles y', len(B), 'matas'); np.r_[len(arb), len(B), np.round(todo[:, :3] * 10).astype(int).ravel()].astype('<i2').tofile(DATOS + 'margen.bin')


# ---------- comprobación: lo que lee el juego contra el láser ----------
def comprobar():
    c = json.load(open(DATOS + 'mundo.json', encoding='utf8'))['carreteras'][C['ref']]; x, y, z = np.array(c['puntos']).reshape(-1, 3).T; pn = c['paso']; A = np.array(c['medio']); cd = np.array(c['caida']) / 1000; N = np.load(CACHE + 'nube.npy'); ok, f, la = proyecta(x, z, N[:, :2], 6); N = N[ok]; i = f.astype(int); t = f - i; m = lambda v: v[i] * (1 - t) + v[i + 1] * t
    s = f * pn; v = (s > C['ini'] + 3) & (s < C['fin'] - 7); alt = m(y) + np.where(la < 0, m(cd[0]), m(cd[1])) * la; k = v & (np.abs(la) < A[i] - .2) & (N[:, 4] == 2); r = (N[:, 2] - alt)[k]; print('altura del asfalto contra %d puntos: sesgo %+.3f; mediana, p95 y p99' % (k.sum(), np.median(r)), pc(r, 50, 95, 99))
    n = FIN(); k = v & (np.abs(la) < 1.2) & (np.abs(N[:, 2] - alt) < .4); a, b = np.round(s[k]).astype(int), ((la[k] + 1.2) / .05).astype(int).clip(0, 47); W = np.zeros((n, 48)); V = W.copy(); np.add.at(W, (a, b), 1); np.add.at(V, (a, b), N[k, 3]); w = gaussian_filter(W, (4, 1.2)); I = gaussian_filter(V, (4, 1.2)) / (w + 1e-6) - gaussian_filter(V, (4, 7)) / (gaussian_filter(W, (4, 7)) + 1e-6); I[w < .02] = 0
    g = I.argmax(1) * .05 - 1.175; o = (I.max(1) > 1000) & (np.abs(g) < .9); print('raya central contra el láser: se ve en %d m; sesgo %+.3f; mediana y p90' % (o.sum(), np.median(g[o])), pc(g[o], 50, 90))


# ---------- hojas para mirar: ortofoto de hoy, la de 2014, intensidad y altura del láser, con el eje y los bordes medidos ----------
def ver(*sitios):
    F = np.load(CACHE + 'pegado.npy'); F = F[np.abs(F[:, 2]) < .8]; e = np.load(CACHE + 'eje.npy'); V = np.load(CACHE + 'via.npy'); ds, dl, lar, hh = .1, .05, 90, 322; A = np.interp(e[:, 0], V[:, 0], V[:, 6])
    for s0 in sitios:
        m = (F[:, 0] >= s0) & (F[:, 0] <= s0 + lar); f = F[m]; caj = [np.arange(s0, s0 + lar + ds / 2, ds), np.arange(-7, 7 + dl / 2, dl)]; W = gaussian_filter(np.histogram2d(f[:, 0], f[:, 1], bins=caj)[0], (6, 3)); fs = []; ss = np.arange(s0, s0 + lar - 1e-6, ds)
        for y in ('act', '2014'): t = tira(y, ss, np.arange(-7, 7 - 1e-6, dl)).transpose(1, 0, 2); p, q = np.percentile(t, (1, 98)); fs.append(np.clip((t - p) / (q - p + 1e-6) * 255, 0, 255).astype(np.uint8))
        for k, lo, hi in ((3, 5000, 20000), (2, -.4, .4)): g = gaussian_filter(np.histogram2d(f[:, 0], f[:, 1], bins=caj, weights=f[:, k])[0], (6, 3)) / (W + 1e-9); fs.append(np.repeat(((np.clip((g - lo) / (hi - lo), 0, 1) * 225 + 30) * (W > .0012)).T[..., None], 3, 2).astype(np.uint8))
        im = Image.fromarray(np.vstack(fs)).resize((1500, hh * 4)); d = ImageDraw.Draw(im)
        for r in range(4):
            for L in range(-6, 7): y = hh * r + (L + 7) / 14 * hh; d.line([(0, y), (1500, y)], fill=(255, 220, 0) if L == 0 else (0, 110, 160)); d.text((1, y - 5), str(L), fill=(255, 255, 0))
            for a in range(0, lar, 10): X = a / lar * 1500; d.line([(X, hh * r), (X, hh * r + hh)], fill=(0, 110, 160)); d.text((X + 2, hh * r + 2), str(s0 + a), fill=(0, 255, 255))
            for l in (-1, 0, 1):
                for X in range(0, 1500, 14): y = np.interp(s0 + X / 1500 * lar, e[:, 0], e[:, 1] + l * A); d.line([(X, hh * r + (y + 7) / 14 * hh), (X + 5, hh * r + (y + 7) / 14 * hh)], fill=(255, 40, 40))
        im.save(f'{CACHE}ver_{s0}.png'); print(f'{CACHE}ver_{s0}.png')


if __name__ == '__main__':
    pide = sys.argv[2:]
    if pide[:1] == ['ver']: ver(*map(int, pide[1:]))
    else:
        for p in pide or 'partida teselas nube raya bordes eje perfil escribir margen comprobar'.split(): t = time.time(); print(f'--- {p}'); globals()[p](); print('%.0f s' % (time.time() - t))
