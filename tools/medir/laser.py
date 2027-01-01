"""Lo que hay a los lados de la carretera, sacado del láser del IGN y escrito como lo piden las calles (src/afueras.js…). El método, en docs/medir-una-ruta.md.

  python3 tools/medir/laser.py lomba tejados 360 660            todos los tejados entre esos metros: techo, alero y cumbre de cada uno
  python3 tools/medir/laser.py lomba tejado 1196,-942.5 1210.5,-942.5 1210.5,-931 1196,-931      uno solo, el que cae en esas esquinas (x,z); con --alto=949,953, solo los puntos entre esas altitudes
  python3 tools/medir/laser.py lomba cortes 360 420 4           el terreno y lo que sobresale, a lo ancho de la calle, cada 4 m: para los muros que la siguen
  python3 tools/medir/laser.py lomba muro 1224,-978 1196,-970   lo mismo a los lados de una línea cualquiera: para los muros que no la siguen
  python3 tools/medir/laser.py lomba arboles 360 660            los árboles, listos para copiar
  python3 tools/medir/laser.py lomba plano 360 660              dibujo desde arriba, con las casas que ya hay en el juego; con --en=1215,-950,40, solo 40 m alrededor de ese punto y con las altitudes

Con --lejos=120 se mira hasta 120 m de la carretera (80 si no se dice; los árboles, 26). Los dibujos y la nube del tramo van a tools/cache/<zona>/medir/.
x, z, s y lat son los del juego; los lat ya salen como se anotan en las calles. Las altitudes, en metros sobre el mar.
"""
import glob, json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy.optimize import least_squares
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import ConvexHull, cKDTree

AQUI = os.path.dirname(os.path.abspath(__file__)) + '/'
RAIZ = os.path.abspath(AQUI + '../..') + '/'
OX, OY = 693500, 4660500
SUELO, MATA, ARBOL, CASA = 2, 4, 5, 6  # clases del láser


# ---------- el tramo: lo que sabe el juego y los puntos del láser ----------
def juego(zona, s0, s1):  # eje, lat anotados y casas puestas, de mundo.mjs
    r = subprocess.run(['node', AQUI + 'mundo.mjs', zona, str(s0), str(s1)], capture_output=True, text=True, encoding='utf8')
    if r.returncode: raise SystemExit(r.stderr)
    j = json.loads(r.stdout); j['lat'] = np.array([e.pop() for e in j['eje']]); j['eje'] = np.array(j['eje']); j['lats'] = np.array(j['lats']); return j


def trozo(a):  # de un archivo LAZ, lo que queda a menos de `lejos` metros de unos puntos
    import laspy
    f, xz, lejos = a; t = cKDTree(xz); lo, hi = xz.min(0) - lejos, xz.max(0) + lejos; sal = [np.zeros((0, 5))]
    with laspy.open(f) as r:
        (x0, y0, _), (x1, y1, _) = r.header.mins, r.header.maxs
        if x1 - OX < lo[0] or x0 - OX > hi[0] or OY - y0 < lo[1] or OY - y1 > hi[1]: return sal[0]
        for c in r.chunk_iterator(3_000_000):
            x, z = np.asarray(c.x) - OX, OY - np.asarray(c.y); i = np.flatnonzero((x > lo[0]) & (x < hi[0]) & (z > lo[1]) & (z < hi[1]))
            if len(i): i = i[np.isfinite(t.query(np.c_[x[i], z[i]], distance_upper_bound=lejos)[0])]; sal.append(np.c_[x[i], z[i], np.asarray(c.z)[i], np.asarray(c.classification)[i], np.asarray(c.intensity)[i]])
    return np.vstack(sal)


def nube(zona, xz, lejos, nombre):  # columnas: x, z, altitud, clase, intensidad
    k = f'{RAIZ}tools/cache/{zona}/medir/'; os.makedirs(k, exist_ok=True); f = f'{k}laser_{nombre}_{lejos:g}.npy'; laz = json.load(open(f'{AQUI}{zona}.json', encoding='utf8'))['laz']; F = sorted(glob.glob(os.path.expanduser(laz)))
    if os.path.exists(f) and all(os.path.getmtime(f) > os.path.getmtime(a) for a in F): return np.load(f)
    if not F: raise SystemExit(f'No hay archivos LAZ en {laz}: ver docs/medir-una-ruta.md')
    with ProcessPoolExecutor(3) as e: P = np.vstack(list(e.map(trozo, [(a, xz, lejos) for a in F])))
    if not len(P): raise SystemExit('Los archivos LAZ no cubren ese sitio')
    np.save(f, P); return P


class Suelo:  # altitud del terreno en cualquier punto
    def __init__(s, P): s.g = P[P[:, 3] == SUELO]; s.t = cKDTree(s.g[:, :2])
    def __call__(s, xz, k=6): return np.median(s.g[s.t.query(np.atleast_2d(xz), k)[1], 2], axis=1)


def dentro(pol, xz):  # puntos dentro de un polígono
    r = np.zeros(len(xz), bool); x, z = xz[:, 0], xz[:, 1]
    for (ax, az), (bx, bz) in zip(pol, np.roll(pol, -1, 0)):
        if az != bz: r ^= ((az > z) != (bz > z)) & (x < (bx - ax) * (z - az) / (bz - az) + ax)
    return r


# ---------- tejados ----------
def lisos(q):  # los puntos que forman un plano con sus vecinos, que son los del tejado (fuera quedan paredes, ramas, chimeneas y antenas), y hacia dónde sube ese plano
    k = min(12, len(q)); d, j = cKDTree(q[:, :2]).query(q[:, :2], k); M = q[j]; w = d < .95; A = np.concatenate([M[..., :2] - q[:, None, :2], np.ones((*j.shape, 1))], 2); W = A * w[..., None]
    c = np.linalg.solve(np.einsum('nki,nkj->nij', W, A) + 1e-6 * np.eye(3), np.einsum('nki,nk->ni', W, M[..., 2] - q[:, None, 2])[..., None])[..., 0]
    r = np.sort(np.where(w, np.abs(np.einsum('nki,ni->nk', A, c) - (M[..., 2] - q[:, None, 2])), 9), 1); n = w.sum(1); ok = (n >= 7) & (r[np.arange(len(q)), np.maximum((n * .8).astype(int) - 1, 0)] < .09) & (np.hypot(c[:, 0], c[:, 1]) < 1.6); return ok, c[:, :2]


def altura(p, u, v, W, F):  # tejado de cuatro aguas; con los faldones a cero, de dos. p: alero de delante, el de detrás, cumbrera, a qué distancia va y lo que le falta por cada punta
    yf, yb, yc, vc, l, r = p; vc = np.clip(vc, .02, F - .02); h = yc - (yf + (yb - yf) * vc / F); y = yf + (yb - yf) * v / F
    return np.minimum(np.minimum(yf + (yc - yf) * v / vc, yb + (yc - yb) * (F - v) / (F - vc)), np.minimum(y + h * u / max(l, .01), y + h * (W - u) / max(r, .01)))


def ajusta(a):  # si sobran unos pocos puntos (un porche, un balcón), se repite sin ellos; el error se da con todos
    q, g, mira = a; t = encaja(q, g, mira); bien = resto(t, q) < .3
    if .75 < bien.mean() < 1: t = encaja(q[bien], g[bien], mira)
    r = resto(t, q); t['res'] = np.median(r), np.percentile(r, 90); return t


def resto(t, q): f, d = t['f'], np.array([t['f'][1], -t['f'][0]]); A = np.array(t['techo'][:2]); yc, *x = t['cumbre']; return np.abs(altura((*t['alero'], yc, *x), (q[:, :2] - A) @ d, -(q[:, :2] - A) @ f, t['W'], t['F']) - q[:, 2])


def encaja(q, g, mira):  # el rectángulo y las aguas que mejor casan con los puntos de un tejado. mira: hacia dónde da la fachada
    g = g[np.hypot(*g.T) > .1]; f = np.array(mira, float) / np.hypot(*mira); conf = 0
    if len(g) > 10:
        t = 4 * np.arctan2(g[:, 1], g[:, 0]); m = np.sin(t).mean(), np.cos(t).mean(); conf = float(np.hypot(*m))
        if conf > .3: t = np.arctan2(*m) / 4 + np.arange(4) * np.pi / 2; c = np.c_[np.cos(t), np.sin(t)]; f = c[(c @ f).argmax()]
    if conf <= .3:  # casi llano: el giro sale de la planta, con el rectángulo más pequeño que la encierra
        h = q[ConvexHull(q[:, :2]).vertices, :2]; c = [np.array([np.cos(t), np.sin(t)]) for t in np.arange(0, np.pi / 2, .01)]; e = min(c, key=lambda c: np.ptp(h @ c) * np.ptp(h @ [-c[1], c[0]])); f = max((e, -e, np.array([-e[1], e[0]]), np.array([e[1], -e[0]])), key=lambda c: c @ f)
    mejor = None; s, pocos = (q[::max(1, len(q) // n)] for n in (500, 120))  # se tantea con pocos puntos y se remata con más
    for ff in (f, np.array([-f[1], f[0]])):  # la cumbrera, a lo largo de la fachada o de través
        d = np.array([ff[1], -ff[0]]); U, V = q[:, :2] @ d, q[:, :2] @ ff; (u0, u1), (v0, v1) = ((np.percentile(e, .6) - .15, np.percentile(e, 99.4) + .15) for e in (U, V)); W, F = u1 - u0, v1 - v0; A = d * u0 + ff * v1; top = np.percentile(s[:, 2], 97)
        def prueba(t, x, n): u, v = (t[:, :2] - A) @ d, -(t[:, :2] - A) @ ff; return least_squares(lambda p: altura((p[0] - p[1], p[0] - p[2], *p[[0, 3, 4, 5]]), u, v, W, F) - t[:, 2], x, loss='soft_l1', f_scale=.08, max_nfev=n, bounds=([top - 9, 0, 0, 0, 0, 0], [top + 9, 9, 9, F, W * .75, W * .75]))
        o = [prueba(pocos, [top, 1.5, 1.5, vc * F, l, r], 30) for vc in (.02, .5, .98) for l, r in ((.05, .05), (.4 * W, .4 * W), (.4 * W, .05), (.05, .4 * W))]; o.sort(key=lambda t: t.cost)
        for t in o[:2]:
            t = prueba(s, t.x, 50); c = t.cost * (1 if ff is f else 1.04)
            if mejor is None or c < mejor[0]: mejor = c, t.x, ff, d, A, W, F
    _, (yc, a, b, vc, l, r), f, d, A, W, F = mejor; l, r = (0 if k < .7 else k for k in (l, r))
    if vc < .5: vc = a = 0
    if F - vc < .5: vc = F; b = 0
    B = A + d * W; celda = len(np.unique(np.floor(q[:, :2] / .7), axis=0)) * .49
    return dict(techo=[*A, *B, F], alero=[yc - a, yc - b], cumbre=[yc, vc, l, r], f=f, W=W, F=F, pies=np.array([A, B, B - f * F, A - f * F]), llena=min(1, celda / (W * F)), n=len(q))


def cuenta(n, t, suelo, E=None):  # lo que se copia al código y, debajo, lo que ayuda a comprobarlo
    r = lambda v, d: ', '.join(f'{round(float(e), d) + 0:g}' if d < 2 else f'{e:.2f}' for e in v); P = t['pies']; c = P.mean(0); g = []; c0, *cu = t['cumbre']
    for a, b in zip(P, np.roll(P, -1, 0)): d = b - a; g.append(suelo(a + d * np.array([[.1], [.5], [.9]]) + np.array([-d[1], d[0]]) / np.hypot(*d) * .4))  # justo delante de cada cara, al principio, en medio y al final
    print(f"{n:>3}  techo: [{r(t['techo'], 1)}], alero: [{r(t['alero'], 2)}], cumbre: [{c0:.2f}, {r(cu, 1)}],"); donde = ''
    if E is not None: e = E[np.hypot(*(E[:, 1:3] - c).T).argmin()]; d = c - e[1:3]; donde = f"metro {e[0]:.0f}, a {np.hypot(*d):.0f} m a la {'derecha' if d @ [-e[4], e[3]] > 0 else 'izquierda'} · "
    duda = [q for q, k in (('no casa bien, quizá son varios cuerpos: pártelo con «tejado»', t['res'][1] > .15), ('la planta no llena el rectángulo', t['llena'] < .75), ('pocos puntos', t['n'] < 60)) if k]
    print(f"     {donde}{t['W']:.1f} × {t['F']:.1f} m, error {t['res'][0] * 100:.0f} cm (el peor 10 %, {t['res'][1] * 100:.0f}) · suelo por cara " + ' | '.join(' '.join(f'{e:.1f}' for e in k) for k in g) + (' · OJO: ' + '; '.join(duda) if duda else ''), flush=True)


def tejados(P, J):
    E = J['eje']; q = P[np.isin(P[:, 3], (ARBOL, CASA))]; ok, g = lisos(q); k = np.flatnonzero(q[:, 3] == CASA); o6, g6 = lisos(q[k]); ok[k] |= o6; g[k[o6]] = g6[o6]; q, g, casa = q[ok, :3], g[ok], q[ok, 3] == CASA  # medio tejado puede venir marcado como árbol; las copas casi nunca son lisas
    p = cKDTree(q[:, :2]).query_pairs(.95, output_type='ndarray'); i, j = p.T; d = q[j] - q[i]; sube = lambda k: np.abs(d[:, 2] - (g[k] * d[:, :2]).sum(1)); p = p[(np.abs(d[:, 2]) < .1 + .35 * np.hypot(d[:, 0], d[:, 1])) | (np.minimum(sube(i), sube(j)) < .12)]  # siguen el mismo plano o se juntan en la cumbrera; un escalón separa dos tejados
    n, c = connected_components(coo_matrix((np.ones(len(p)), (p[:, 0], p[:, 1])), shape=(len(q), len(q))), False); L = []
    ax = cKDTree(E[:, 1:3])
    for k in np.flatnonzero(np.bincount(c) >= 40):
        m = c == k
        if casa[m].mean() < .25: continue  # un seto recortado
        o = np.median(q[m, :2], 0); i = ax.query(o)[1]
        if 0 < i < len(E) - 1: L.append((q[m], g[m], E[i, 1:3] - o, E[i, 0]))  # lo que cae fuera del tramo se mide en el suyo
    L.sort(key=lambda t: t[3])
    with ProcessPoolExecutor(min(6, os.cpu_count() or 1)) as e: return list(e.map(ajusta, [t[:3] for t in L]))


# ---------- cortes ----------
def cortes(P, suelo, filas, medio, lat):  # filas: [nombre, x, z, tx, tz, altitud de referencia, distancias de verdad de cada columna]; medio: metros a cada lado a lo largo
    T = cKDTree(P[:, :2]); an = (lat[1] - lat[0]) / 2 + .06; pinta = lambda n, v: print(f'{n:<8}' + ' '.join(f'{e:>5}' for e in v)); pinta('lat', [f'{l:g}' for l in lat])
    for n, x, z, tx, tz, y, real in filas:
        q = P[T.query_ball_point((x, z), np.hypot(np.abs(real).max() + 1, medio))]; d = q[:, :2] - [x, z]; u, l = d @ [tx, tz], d @ [-tz, tx]; q, l = q[np.abs(u) < medio], l[np.abs(u) < medio]; g = suelo(np.c_[x - tz * real, z + tx * real], 4); a, b = [], []
        for c, h in zip(real, g):
            e = q[np.abs(l - c) < an]; s, o, k = e[e[:, 3] == SUELO, 2], e[(e[:, 3] != SUELO) & (e[:, 3] != CASA), 2] - h, (e[:, 3] == CASA).any(); o = np.sort(o[(o > .15) & (o < 6)]); G = [t for t in np.split(o, np.flatnonzero(np.diff(o) > .7) + 1) if len(t) > 1]  # bajo una copa puede haber un muro: vale lo que está más cerca del suelo
            a.append(f'{np.median(s) - y:.2f}' if len(s) else '.'); b.append('##' if k else f'{np.percentile(G[0], 90):.1f}' if G else '.')
        pinta(n, a); pinta('  encima', b)


# ---------- árboles ----------
def arboles(P, J, suelo, lejos):
    E = J['eje']; ax = cKDTree(E[:, 1:3]); v = P[np.isin(P[:, 3], (MATA, ARBOL))]; d, i = suelo.t.query(v[:, :2], 3); h = v[:, 2] - np.median(suelo.g[i, 2], 1); D = ax.query(v[:, :2])[0]; ok = (h > 1.5) & (h < 25) & (d[:, 0] < 6) & (D < lejos); v, h = v[ok, :2], h[ok]
    T = cKDTree(v); cable = np.zeros(len(v), bool)
    for a in np.flatnonzero(h > 7): w = h[T.query_ball_point(v[a], 1.3)]; w = w[w < h[a] - .3]; cable[a] = len(w) < 8 or h[a] - w.max() > 1.6  # en el aire y sin nada justo debajo: un cable
    v, h = v[~cable], h[~cable]; T = cKDTree(v); liso = lisos(np.c_[v, h])[0]; casa = cKDTree(P[P[:, 3] == CASA][:, :2]) if (P[:, 3] == CASA).any() else None; libre = np.ones(len(v), bool); r = []
    for a in np.argsort(-h):  # de los más altos a los más bajos; cada uno se queda con lo que cae bajo su copa
        if not libre[a] or h[a] < 3: continue
        p = v[a]; j = np.array(T.query_ball_point(p, 2.5 + .33 * h[a])); alto = j[h[j] > h[a] * .55]
        if h[a] > 7 and len(alto) < .25 * len(j): libre[alto] = False; continue  # un tendido por encima de matas: se quita y se sigue con lo de debajo
        libre[j] = False; k = ax.query(p)[1]
        if len(j) < 22 or liso[j].mean() > .5 or k in (0, len(E) - 1) or casa and len(casa.query_ball_point(p, .8)) > 2 or any(dentro(np.array(c['pies']), p[None])[0] for c in J['casas']): continue
        s, x, z, tx, tz, _, semi = E[k]; lat = (p - [x, z]) @ [-tz, tx]
        if abs(lat) < semi: continue  # la copa tapa la calzada: su tronco es otro pico
        if abs(lat) < semi + 1.7: lat = np.sign(lat) * (semi + 1.8); p = np.array([x - tz * lat, z + tx * lat])  # la copa asoma; el tronco, no
        r.append((s, lat, *p, h[a]))
    return sorted(r)


# ---------- dibujo desde arriba ----------
def plano(P, J, suelo, T, sal, en=None):
    from PIL import Image, ImageDraw, ImageFont
    E = J['eje']; (x0, z0), (x1, z1) = (np.array(en[:2]) - en[2] / 2, np.array(en[:2]) + en[2] / 2) if en else (E[:, 1:3].min(0) - 60, E[:, 1:3].max(0) + 60); px = min(34, 1400 / (x1 - x0)) if en else 8; R = lambda p: ((p[0] - x0) * px, (p[1] - z0) * px); F = ImageFont.load_default(13)
    k = (P[:, 0] > x0) & (P[:, 0] < x1) & (P[:, 1] > z0) & (P[:, 1] < z1); q = P[k]; h = q[:, 2] - suelo(q[:, :2]); o = np.argsort(q[:, 2]); q, h = q[o], h[o]; im = np.full((int((z1 - z0) * px) + 1, int((x1 - x0) * px) + 1, 3), 255, np.uint8); m = max(1, int(px * .22)); t = np.clip(h / 10, 0, 1)[:, None]
    C = np.where(q[:, 3:4] == CASA, np.array([60, 60, 180]) + t * [195, 60, -160], np.where(h[:, None] > .3, np.array([205, 230, 195]) - t * [150, 100, 150], 225.)); i, j = ((q[:, 1] - z0) * px).astype(int), ((q[:, 0] - x0) * px).astype(int)
    for a in range(-m, m + 1):
        for b in range(-m, m + 1): im[np.clip(i + a, 0, im.shape[0] - 1), np.clip(j + b, 0, im.shape[1] - 1)] = C
    im = Image.fromarray(im); D = ImageDraw.Draw(im); lazo = lambda p, c, w: D.line([R(e) for e in (*p, p[0])], fill=c, width=w); cada = 2 if en and en[2] <= 45 else 10
    for e in range(int(np.ceil(x0 / cada)) * cada, int(x1) + 1, cada): D.line([R((e, z0)), R((e, z1))], fill=(190, 190, 190)); D.text((R((e, z0))[0] + 2, 2), str(e), fill=(200, 0, 0), font=F)
    for e in range(int(np.ceil(z0 / cada)) * cada, int(z1) + 1, cada): D.line([R((x0, e)), R((x1, e))], fill=(190, 190, 190)); D.text((2, R((x0, e))[1] + 1), str(e), fill=(200, 0, 0), font=F)
    for l in (-1, 0, 1): D.line([R((e[1] - e[4] * l * e[6], e[2] + e[3] * l * e[6])) for e in E], fill=(0, 130, 0), width=2)
    for e in E[::10]: D.text(R(e[1:3]), f'{e[0]:.0f}', fill=(0, 100, 0), font=F)
    for c in J['casas']: lazo(c['pies'], (255, 0, 200) if c['medida'] else (255, 150, 0), 2)
    for n, t in enumerate(T): lazo(t['pies'], (0, 0, 0), 2); D.text(R(t['pies'].mean(0)), str(n), fill=(0, 0, 0), font=ImageFont.load_default(18))
    if en:
        v = set()
        for x, z, y in q[q[:, 3] == CASA][::-1, :3]:
            c = int(x // 1.5), int(z // 1)
            if c not in v: v.add(c); D.text((R((x, z))[0] - 14, R((x, z))[1] - 6), f'{y:.1f}', fill=(0, 0, 0), font=F)
    im.save(sal); print(f'{sal}: verde, la calzada; rosa, las casas medidas que ya hay en el juego; naranja, las puestas a ojo' + ('; negro, los tejados de la lista' if T else ''))


def main():
    a = [e for e in sys.argv[1:] if not e.startswith('--')]; o = dict(re.match(r'--(\w+)=(.*)', e).groups() for e in sys.argv[1:] if re.match(r'--\w+=', e)); num = lambda t: [float(e) for e in t.split(',')]
    if len(a) < 4 or a[1] not in ('tejados', 'tejado', 'cortes', 'muro', 'arboles', 'plano'): raise SystemExit(__doc__)
    zona, orden, *r = a; cache = f'{RAIZ}tools/cache/{zona}/medir/'; lejos = float(o.get('lejos', 80))
    if orden in ('tejado', 'muro'):  # sin metros: por puntos del mundo
        p = np.array([num(e) for e in r]); c = p.mean(0); lejos = float(np.hypot(*(p - c).T).max() + 12); P = nube(zona, c[None], lejos, f'en_{c[0]:.0f}_{c[1]:.0f}'); suelo = Suelo(P)
        if orden == 'muro':
            lat = np.arange(-4, 4.1, .5); F = []; s = 0
            for A, B in zip(p, p[1:]):
                L = np.hypot(*(B - A)); t = (B - A) / L
                for u in np.arange(min(1.5, L / 2), L, 3): c = A + t * u; y = suelo(c)[0]; F.append((f'{s + u:.1f} m', *c, *t, y, lat))
                s += L
            print('De la primera punta a la última, mirando hacia ella: lat negativo, a la izquierda. Arriba, el terreno respecto a la línea; debajo, lo que sobresale de él.'); return cortes(P, suelo, F, 1.5, lat)
        q = P[np.isin(P[:, 3], (ARBOL, CASA)) & dentro(p, P[:, :2])][:, :3]; lo, hi = num(o['alto']) if 'alto' in o else (-1e9, 1e9); q = q[(q[:, 2] > lo) & (q[:, 2] < hi)]
        if len(q) < 20: raise SystemExit(f'Ahí solo hay {len(q)} puntos de tejado')
        ok, g = lisos(q); q, g = q[ok], g[ok]
        if len(q) < 20: raise SystemExit('Ahí no hay ningún plano de tejado')
        return cuenta(0, ajusta((q, g, num(o['mira']) if 'mira' in o else p[1] - p[2])), suelo)
    s0, s1 = float(r[0]), float(r[1]); J = juego(zona, s0, s1); E = J['eje']; P = nube(zona, E[:, 1:3], lejos, f'{s0:g}_{s1:g}'); suelo = Suelo(P)
    if orden == 'tejados':
        T = tejados(P, J); [cuenta(n, t, suelo, E) for n, t in enumerate(T)]; plano(P, J, suelo, T, f'{cache}tejados_{s0:g}_{s1:g}.png')
    elif orden == 'cortes':
        m = np.isin(J['lats'], np.arange(-11, 11.1, .5)); paso = float(r[2]) if len(r) > 2 else 5
        print('lat, como se anota en las calles. Arriba, el terreno respecto al eje; debajo, lo que sobresale de él («##», tejado).'); cortes(P, suelo, [(f's {e[0]:.0f}', *e[1:6], l[m]) for e, l in zip(E, J['lat']) if (e[0] - E[0, 0]) % paso < 1e-6], .9, J['lats'][m])
    elif orden == 'arboles':
        L = arboles(P, J, suelo, float(o.get('lejos', 26))); print(f'{len(L)} árboles. El láser no dice la especie: el tamaño es el de un nogal; para una conífera, altura / 9,8.')
        for i in range(0, len(L), 8): print('    ' + ', '.join(f"['nogal', {x:.1f}, {z:.1f}, {min(1.75, h / 6.6):.2f}]" for _, _, x, z, h in L[i:i + 8]) + ',' + f'  // metros {L[i][0]:.0f} a {L[min(i + 7, len(L) - 1)][0]:.0f}')
    else: plano(P, J, suelo, [], f'{cache}plano_{s0:g}_{s1:g}.png', num(o['en']) if 'en' in o else None)


if __name__ == '__main__': [t.reconfigure(encoding='utf8') for t in (sys.stdout, sys.stderr)]; main()
