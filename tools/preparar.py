"""Convierte datos abiertos en los ficheros del juego (public/datos/).

Relieve: Terrain Tiles (AWS). Satélite: Sentinel-2. Carreteras, agua y edificios: Overture/OSM.
Mundo local en metros: x = este, z = sur, origen propio de cada zona (UTM 29N).
Uso: python3 tools/extraer_overture.py [zona] && python3 tools/preparar.py [zona]
Zonas: lago (public/datos/) y lomba (public/datos/lomba/).
"""
import io, json, math, os, sys
from concurrent.futures import ThreadPoolExecutor
import contourpy, networkx as nx, numpy as np, rasterio, requests
from PIL import Image
from pyproj import Transformer
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, map_coordinates
from shapely import transform as sh_transform
from shapely.geometry import LineString, Point, box, shape
from shapely.ops import unary_union

AQUI = os.path.dirname(os.path.abspath(__file__))
ZONA = sys.argv[1] if len(sys.argv) > 1 else 'lago'
CACHE = os.path.join(AQUI, 'cache', ZONA); OUT = os.path.join(AQUI, '..', 'public', 'datos', *([] if ZONA == 'lago' else [ZONA]))
os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)
OX, OY = dict(lago=(688000, 4666500), lomba=(693500, 4660500))[ZONA]
MEDIO, PASO = 4000, 10
N = 2 * MEDIO // PASO + 1
UTM = Transformer.from_crs(4326, 32629, always_xy=True)
GEO = Transformer.from_crs(32629, 4326, always_xy=True)

def local(c):
    x, y = UTM.transform(c[:, 0], c[:, 1]); return np.stack([x - OX, OY - y], 1)
def capa(n):
    return json.load(open(os.path.join(CACHE, 'ov', n + '.json'), encoding='utf8'))['features']
def geom(f):
    return sh_transform(shape(f['geometry']), local)

# ---------- relieve ----------
def relieve():
    f = os.path.join(CACHE, 'relieve.npy')
    if os.path.exists(f): return np.load(f)
    z = 14; n = 2 ** z
    v = np.arange(N) * PASO - MEDIO
    gx, gz = np.meshgrid(v, v)
    lo, la = GEO.transform(gx + OX, OY - gz)
    px = (lo + 180) / 360 * n * 256 - .5
    py = (1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n * 256 - .5
    x0, x1 = int(px.min() // 256), int(px.max() // 256) + 1
    y0, y1 = int(py.min() // 256), int(py.max() // 256) + 1
    mosaico = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256))
    def uno(t):
        x, y = t
        r = requests.get(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png', timeout=60); r.raise_for_status()
        a = np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(float)
        mosaico[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    list(ThreadPoolExecutor(12).map(uno, [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]))
    h = map_coordinates(gaussian_filter(mosaico, 1.2), [py - y0 * 256, px - x0 * 256], order=1)
    np.save(f, h); return h

H = relieve()
print('relieve', H.shape, H.min(), H.max())
def altura(x, z, h=None):
    return map_coordinates(H if h is None else h, [(np.asarray(z) + MEDIO) / PASO, (np.asarray(x) + MEDIO) / PASO], order=1, mode='nearest')

# ---------- lago ----------
rej = from_origin(-MEDIO - PASO / 2, -MEDIO - PASO / 2, PASO, -PASO)
fino = from_origin(-MEDIO - PASO / 2, -MEDIO - PASO / 2, PASO / 4, -PASO / 4)
H0 = H  # relieve sin cauces: de aquí salen las rasantes
rios = []
def distancia(formas):  # distancia con signo a la orilla: negativa dentro del agua
    m = rasterize(formas, (N * 4, N * 4), transform=fino).astype(bool)
    return ((distance_transform_edt(~m) - distance_transform_edt(m)) * PASO / 4).reshape(N, 4, N, 4).mean((1, 3))
if ZONA == 'lago':
    lago = next(geom(f) for f in capa('base_water') if (f['properties'].get('names') or {}).get('primary') == 'Lago de Sanabria')
    sd = distancia([lago])
    NIVEL = float(np.median(H[sd < -80])); print('nivel del lago', NIVEL)
    # dentro: cubeta; fuera: la orilla sube poco a poco hasta el relieve real
    fondo = NIVEL - np.minimum(-sd * .12, 25)
    t = np.clip(sd / 60, 0, 1); t = t * t * (3 - 2 * t)
    orilla = NIVEL + np.clip(sd, 0, 60) * .06
    H = np.where(sd < 0, fondo, orilla * (1 - t) + np.where(sd < 400, np.maximum(H, NIVEL - 12), H) * t)
    H0 = H
else:
    NIVEL = float(H.min()) - 100; lago = None  # sin lago
    marco = box(-MEDIO, -MEDIO, MEDIO, MEDIO); lineas = [(f, geom(f)) for f in capa('base_water') if f['properties'].get('class') == 'river']
    def rio(g, media, llega=None):
        """Eje del río con su nivel, que solo baja. `media`: medio cauce; `llega`: nivel del río donde desemboca."""
        g = max(getattr(g.intersection(marco), 'geoms', [g.intersection(marco)]), key=lambda l: l.length)
        p = np.array([g.interpolate(v).coords[0] for v in np.arange(0, g.length, 10)]); h = altura(p[:, 0], p[:, 1])
        if h[:20].mean() < h[-20:].mean(): p, h = p[::-1], h[::-1]
        y = gaussian_filter1d((np.minimum.accumulate(h) + np.maximum.accumulate(h[::-1])[::-1]) / 2, 12, mode='nearest')
        y = np.minimum.accumulate(y) - .8
        if llega is not None: y = np.maximum(y, llega(p[-1]))
        rios.append(dict(media=media, puntos=np.stack([p[:, 0], y, p[:, 1]], 1))); return p, y
    tera = next(g for f, g in lineas if (f['properties'].get('names') or {}).get('primary') == 'Río Tera')
    pt, yt = rio(tera, 32)
    en = lambda q: yt[np.argmin(((pt - q) ** 2).sum(1))]
    truchas = max((g for f, g in lineas if g.geom_type == 'LineString' and not f['properties'].get('names') and g.distance(tera) < 5), key=lambda g: g.length)
    rio(truchas, 9, en)
    # solo las láminas que tocan el eje del Tera; donde falta el polígono, un cauce de ancho medio
    sd = distancia([g for f, g in lineas if g.geom_type != 'LineString' and g.distance(tera) < 5] + [tera.buffer(9), truchas.buffer(5)])
    todos = np.concatenate([np.array(r['puntos']) for r in rios]); v = np.arange(N) * PASO - MEDIO; gx, gz = np.meshgrid(v, v)
    dc, ic = cKDTree(todos[:, [0, 2]]).query(np.stack([gx.ravel(), gz.ravel()], 1)); nivel = todos[ic, 1].reshape(N, N); dc = dc.reshape(N, N)
    t = np.clip(sd / 45, 0, 1); t = t * t * (3 - 2 * t)
    H = np.where(sd < 0, nivel - np.clip(.5 - sd * .2, 0, 2), (nivel + .5 + np.clip(sd, 0, 45) * .09) * (1 - t) + np.where(dc < 90, np.maximum(H, nivel + .6), H) * t)

# ---------- carreteras ----------
g = nx.Graph()
for f in capa('transportation_segment'):
    if f['properties']['class'] not in ('secondary', 'tertiary', 'unclassified'): continue
    c = [tuple(np.round(p, 1)) for p in np.asarray(geom(f).coords)]
    for a, b in zip(c, c[1:]): g.add_edge(a, b, weight=math.dist(a, b) * (1 if f['properties']['class'] != 'unclassified' else 4))
nodos = np.array(list(g))
def cerca(x, y):  # coordenadas UTM
    p = (x - OX, OY - y); return tuple(nodos[np.argmin(((nodos - p) ** 2).sum(1))])
def camino(*pts):
    r = []
    for a, b in zip(pts, pts[1:]):
        s = nx.shortest_path(g, cerca(*a), cerca(*b), 'weight'); r += s[1:] if r else s
    return np.array(r)
def suavizar(c, sigma=7):
    l = LineString(c); n = int(l.length); d = np.linspace(0, l.length, n + 1)
    p = np.array([l.interpolate(v).coords[0] for v in d])
    q = np.stack([gaussian_filter1d(p[:, i], sigma, mode='nearest') for i in (0, 1)], 1)
    q[0], q[-1] = p[0], p[-1]; return q

def perfil(p, g=.11):
    """Rasante: relieve suavizado con pendiente máxima g, centrada en el terreno para no acumular deriva."""
    h = altura(p[:, 0], p[:, 1], H0); d = altura(p[:, 0], p[:, 1], sd)
    if ZONA == 'lago': h = np.where(d < 250, np.maximum(h, NIVEL + 1.8), h)
    else: h = np.where(d < 30, np.maximum(h, altura(p[:, 0], p[:, 1], nivel) + 3.6), h)  # los puentes, por encima del agua
    h = gaussian_filter1d(h, 40, mode='nearest')
    sup, inf = h.copy(), h.copy()
    for i in range(1, len(h)): sup[i] = min(sup[i], sup[i - 1] + g); inf[i] = max(inf[i], inf[i - 1] - g)
    for i in range(len(h) - 2, -1, -1): sup[i] = min(sup[i], sup[i + 1] + g); inf[i] = max(inf[i], inf[i + 1] - g)
    return gaussian_filter1d((sup + inf) / 2, 12, mode='nearest')
carreteras = {}
def empalmar(p, h, q, hq):
    """El arranque de un ramal queda enrasado con la carretera de la que sale."""
    D = np.hypot(p[:200, None, 0] - q[None, :, 0], p[:200, None, 1] - q[None, :, 1])
    k = np.clip((D.min(1) - 9) / 80, 0, 1); k = k * k * (3 - 2 * k); h[:200] = hq[D.argmin(1)] * (1 - k) + h[:200] * k
def guardar(ref, p, h, ramal=0, puentes=()):
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
    n = int(s[-1] // 4); u = np.linspace(0, s[-1], n + 1)
    q = [np.interp(u, s, v) for v in (p[:, 0], h, p[:, 1])]
    carreteras[ref] = dict(ref=ref, paso=round(s[-1] / n, 5), puntos=np.round(np.stack(q, 1), 2).ravel().tolist())
    if ramal: carreteras[ref]['ramal'] = ramal
    if puentes: carreteras[ref]['puentes'] = [[round(float(v), 1) for v in t] for t in puentes]
    dif = h - altura(p[:, 0], p[:, 1])
    print(ref, round(s[-1]), 'm; alturas', round(h.min()), round(h.max()), 'pend max %.3f' % np.abs(np.gradient(h, s)).max(), 'desmonte/terraplén', dif.min().round(1), dif.max().round(1))
def pk(ref, x, y):
    q = np.array(carreteras[ref]['puntos']).reshape(-1, 3); d = np.hypot(q[:, 0] - (x - OX), q[:, 2] - (OY - y))
    return float(np.argmin(d) * carreteras[ref]['paso'])

if ZONA == 'lago':
    CRUCE = (691010, 4665405)
    r104 = suavizar(camino((691980, 4664760), CRUCE, (686860, 4664990), (686130, 4665830)))
    r103 = suavizar(camino(CRUCE, (690740, 4667010), (688350, 4667640), (687130, 4667180), (688700, 4668500), (688300, 4669550), (687250, 4670450)))
    h104 = perfil(r104); h103 = perfil(r103); empalmar(r103, h103, r104, h104)
    guardar('ZA-104', r104, h104); guardar('ZA-103', r103, h103, 1)
    j4 = pk('ZA-104', *CRUCE); total4 = len(carreteras['ZA-104']['puntos']) / 3 * carreteras['ZA-104']['paso']
    sm = pk('ZA-103', 688330, 4667130)
    rutas = [
        dict(id='orilla', nombre='La orilla', ref='ZA-104', desde='el cruce de Galende', hasta='Ribadelago', ini=j4 - 60, fin=min(j4 + 5100, total4 - 120)),
        dict(id='sanmartin', nombre='Subida a San Martín', ref='ZA-103', desde='el cruce del lago', hasta='San Martín de Castañeda', ini=60, fin=sm),
        dict(id='peces', nombre='Horquillas de los Peces', ref='ZA-103', desde='San Martín de Castañeda', hasta='el alto de los Peces', ini=sm + 250, fin=sm + 5250),
    ]
else:
    def geo(*l): return [UTM.transform(lo, la) for la, lo in l]
    def tramo(*l): return suavizar(camino(*geo(*l)))
    def ramal(*l):
        """Como `tramo`, sin los metros que comparte al salir con la carretera principal."""
        c = camino(*geo(*l)); i = 0
        while i + 2 < len(c) and tuple(c[i + 1]) in principal: i += 1
        return suavizar(c[i:])
    def puentes(p, *rs):
        """Tramos de `p` sobre el agua, con sus estribos."""
        d = LineString(p); r = []
        for c, media in rs:
            q = d.intersection(c)
            for x in getattr(q, 'geoms', [q]):
                if not x.is_empty: s = d.project(x.centroid); r.append((s - media, s + media))
        return r
    INI, CRUZ = (42.0835863, -6.6417648), (42.0754679, -6.6682979)
    r104 = tramo((42.0801772, -6.6247389), (42.0831447, -6.6410147), INI, (42.0838106, -6.6426236), (42.0926734, -6.6469452))
    eje2667 = camino(*geo(INI, (42.0826552, -6.6426646), (42.0768289, -6.6643671), CRUZ, (42.0659511, -6.679672), (42.0641935, -6.6804686), (42.0635698, -6.6816922), (42.0550033, -6.6784182)))
    r2667, principal = suavizar(eje2667)[:5350], set(map(tuple, eje2667))
    este, oeste = ramal(CRUZ, (42.0682597, -6.6503727)), ramal(CRUZ, (42.0811657, -6.6950751))
    h104 = perfil(r104); h2667 = perfil(r2667); empalmar(r2667, h2667, r104, h104)
    guardar('ZA-104', r104, h104, puentes=puentes(r104, (tera, 18))); guardar('ZA-P-2667', r2667, h2667, 1, puentes(r2667, (truchas, 13)))
    for ref, p in (('ZA-L-2694', este), ('ZA-L-2694 O', oeste)):
        h = perfil(p); empalmar(p, h, r2667, h2667); guardar(ref, p, h, 2, puentes(p, (truchas, 13)))
    x, y = UTM.transform(-6.6811, 42.0637)
    rutas = [dict(id='lomba', nombre='El Puente a San Miguel', ref='ZA-P-2667', desde='El Puente de Sanabria', hasta='San Miguel de Lomba', ini=22, fin=pk('ZA-P-2667', x, y))]
for r in rutas:
    q = np.array(carreteras[r['ref']]['puntos']).reshape(-1, 3); p = carreteras[r['ref']]['paso']
    h = q[int(r['ini'] / p):int(r['fin'] / p), 1]; dh = np.diff(h)
    r.update(ini=round(r['ini'], 1), fin=round(r['fin'], 1), sube=round(float(dh[dh > 0].sum())), baja=round(float(-dh[dh < 0].sum())))
    print(r)

# ---------- satélite, bosque ----------
base = '/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/29/T/PG/2026/6/S2A_29TPG_20260619_1_L2A/'
def banda(n):
    f = os.path.join(CACHE, n + '.npy')
    if not os.path.exists(f):
        with rasterio.open(base + n + '.tif') as r:
            np.save(f, r.read(window=from_bounds(OX - MEDIO, OY - MEDIO, OX + MEDIO, OY + MEDIO, r.transform)))
    return np.load(f).astype(float)
tci, rojo, nir = banda('TCI'), banda('B04')[0], banda('B08')[0]
ndvi = (nir - rojo) / (nir + rojo + 1)
luz = tci.mean(0)
sdp = (sd[:-1, :-1] + sd[1:, 1:]) / 2
bosque = np.clip((ndvi - .55) / .25, 0, 1) * np.clip((75 - luz) / 30, 0, 1) * (sdp > (8 if lago else 3))
roca = np.clip((.5 - ndvi) / .25, 0, 1) * (sdp > (8 if lago else 3))
bosque = gaussian_filter(bosque, .7)
print('bosque', (bosque > .4).mean(), 'roca', (roca > .5).mean())
col = np.clip(tci / 255, 0, 1) ** .62
# el lago se rellena con el color de la orilla para que no manche la ribera
agua = sdp < (12 if lago else 3); idx = distance_transform_edt(agua, return_indices=True)[1]
col = np.where(agua, col[:, idx[0], idx[1]], col)
Image.fromarray((col.transpose(1, 2, 0) * 255).astype('uint8')).resize((1600, 1600), Image.BICUBIC).save(os.path.join(OUT, 'suelo.webp'), quality=88)
np.concatenate([(bosque * 255).astype('uint8').ravel(), (roca * 255).astype('uint8').ravel()]).tofile(os.path.join(OUT, 'mascaras.bin'))
# horizonte: montañas a baja resolución alrededor del mundo jugable
LM, LP = 14000, 100; LN = 2 * LM // LP + 1
def horizonte():
    f = os.path.join(CACHE, 'horizonte.npy')
    if os.path.exists(f): return np.load(f)
    z = 11; n = 2 ** z; v = np.arange(LN) * LP - LM; gx, gz = np.meshgrid(v, v)
    lo, la = GEO.transform(gx + OX, OY - gz)
    px = (lo + 180) / 360 * n * 256 - .5; py = (1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n * 256 - .5
    x0, y0 = int(px.min() // 256), int(py.min() // 256); nx_, ny_ = int(px.max() // 256) - x0 + 2, int(py.max() // 256) - y0 + 2
    M = np.zeros((ny_ * 256, nx_ * 256))
    for x in range(nx_):
        for y in range(ny_):
            r = requests.get(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x0+x}/{y0+y}.png', timeout=60); r.raise_for_status()
            a = np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(float)
            M[y * 256:(y + 1) * 256, x * 256:(x + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    h = map_coordinates(M, [py - y0 * 256, px - x0 * 256], order=1); np.save(f, h); return h
horizonte().round().clip(0, 65535).astype('<u2').tofile(os.path.join(OUT, 'horizonte.bin'))
fl = os.path.join(CACHE, 'tci_lejos.npy')
if not os.path.exists(fl):
    with rasterio.open(base + 'TCI.tif') as r:
        np.save(fl, r.read(window=from_bounds(OX - LM, OY - LM, OX + LM, OY + LM, r.transform), out_shape=(3, 700, 700), resampling=Resampling.average))
Image.fromarray(((np.load(fl) / 255.) ** .62 * 255).astype('uint8').transpose(1, 2, 0)).save(os.path.join(OUT, 'horizonte.webp'), quality=80)
HMIN = float(H.min()) - 1; ESC = (float(H.max()) + 1 - HMIN) / 65535
((H - HMIN) / ESC).round().astype('<u2').tofile(os.path.join(OUT, 'relieve.bin'))

# ---------- edificios ----------
lineas = [LineString(np.array(c['puntos']).reshape(-1, 3)[:, [0, 2]]) for c in carreteras.values()]
casas = []
for f in capa('buildings_building'):
    b = geom(f); c = b.centroid
    if max(abs(c.x), abs(c.y)) > MEDIO - 50 or b.area < 18: continue
    if min(l.distance(c) for l in lineas) > 900: continue
    r = np.array(b.minimum_rotated_rectangle.exterior.coords)[:4]
    a, w = r[1] - r[0], r[2] - r[1]
    if np.hypot(*a) < np.hypot(*w): a, w = w, -a
    la, lw = np.hypot(*a), np.hypot(*w); k = min(1, math.sqrt(b.area / (la * lw)) + .02); la, lw = la * k, lw * k
    rect = b.minimum_rotated_rectangle
    if min(l.distance(rect) for l in lineas) < 5: continue
    alto = f['properties'].get('height') or (3.2 if b.area < 45 else 6)
    casas += [round(c.x, 1), round(c.y, 1), round(la, 1), round(lw, 1), round(math.atan2(a[1], a[0]), 3), round(min(float(alto), 12), 1)]
print('casas', len(casas) // 6)

# ---------- mapa del menú ----------
def ruta_svg(p, tol=8):
    p = np.asarray(LineString(p).simplify(tol).coords)
    return 'M' + 'L'.join(f'{x:.0f} {y:.0f}' for x, y in p)
eje = np.arange(N) * PASO - MEDIO
cg = contourpy.contour_generator(eje, eje, gaussian_filter(H, 2.5))
curvas = {}
for z in range(int(math.ceil(H.min() / 40)) * 40, int(H.max()), 40):
    if abs(z - NIVEL) < 4: continue
    d = ''.join(ruta_svg(l, 12) for l in cg.lines(z) if LineString(l).length > 500)
    curvas['maestras' if z % 200 == 0 else 'finas'] = curvas.get('maestras' if z % 200 == 0 else 'finas', '') + d
pol = np.asarray(lago.simplify(3).exterior.coords) if lago else np.zeros((0, 2))
borde = np.asarray(lago.buffer(45).simplify(4).exterior.coords) if lago else pol
json.dump(dict(medio=MEDIO, paso=PASO, n=N, hmin=HMIN, escala=ESC, nivel=round(NIVEL, 2), lago=np.round(pol, 1).ravel().tolist(),
    lejos=dict(medio=LM, paso=LP, n=LN), lagoAgua=np.round(borde, 1).ravel().tolist(),
    carreteras=carreteras, rutas=rutas, casas=casas, **(dict(rios=[dict(media=r['media'], puntos=np.round(r['puntos'], 2).ravel().tolist()) for r in rios]) if rios else {})), open(os.path.join(OUT, 'mundo.json'), 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
json.dump(dict(curvas=curvas, lago=ruta_svg(pol, 6) + 'Z') if lago else dict(curvas=curvas, rios=[ruta_svg(r['puntos'][:, [0, 2]], 6) for r in rios]), open(os.path.join(OUT, 'mapa.json'), 'w'), separators=(',', ':'))
for f in sorted(os.listdir(OUT)):
    if os.path.isfile(os.path.join(OUT, f)): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
