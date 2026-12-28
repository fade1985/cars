"""Árboles medidos: de la altura de la vegetación (LiDAR del IGN) a public/datos/<zona>/arboles.bin.

Alturas: MDSnV025 del IGN (WCS mds, rejilla de 2,5 m). Contraste: ortofoto PNOA de máxima actualidad, para quitar lo que ya no está.
Solo cubre las teselas de 200 m próximas a los tramos de TRAMOS; en el resto del mundo el juego sigue sembrando con la máscara de bosque.
Uso: python3 tools/preparar.py [zona] && python3 tools/arboles.py [zona] [--ver]   (--ver deja en la caché una lámina para comprobarlo)

Formato (enteros de 16 bits sin signo): nº de teselas; por tesela, i+100, j+100, árboles, matas; y luego, en el mismo orden, x, z, altura en decímetros desde la esquina de la tesela.
"""
import io, json, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, requests
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import gaussian_filter, map_coordinates

ZONA = sys.argv[1] if len(sys.argv) > 1 else 'lomba'
OX, OY = dict(lomba=(693500, 4660500))[ZONA]
TRAMOS = dict(lomba=[('ZA-P-2667', 0, 4600)])[ZONA]  # vía, desde, hasta
LEJOS, LADO, L = 200, 200, 1250  # hasta dónde se mide a cada lado, tesela de vegetacion.js y tesela de descarga
AQUI = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(AQUI, '..', 'public', 'datos', ZONA); CACHE = os.path.join(AQUI, 'cache', ZONA, 'mds'); os.makedirs(CACHE, exist_ok=True)
mundo = json.load(open(os.path.join(OUT, 'mundo.json'), encoding='utf8'))

teselas = set()
for ref, s0, s1 in TRAMOS:
    c = mundo['carreteras'][ref]; p = np.array(c['puntos']).reshape(-1, 3)[int(s0 / c['paso']):int(s1 / c['paso']) + 1, ::2]
    a, b = np.floor((p.min(0) - LEJOS) / LADO).astype(int), np.floor((p.max(0) + LEJOS) / LADO).astype(int)
    for i in range(a[0], b[0] + 1):
        for j in range(a[1], b[1] + 1):
            q = np.clip(p, (i * LADO, j * LADO), ((i + 1) * LADO, (j + 1) * LADO))
            if np.hypot(*(p - q).T).min() < LEJOS: teselas.add((i, j))
teselas = sorted(teselas); T = np.array(teselas); x0, z0 = T.min(0) * LADO - 10; x1, z1 = (T.max(0) + 1) * LADO + 10
print(len(teselas), 'teselas;', x0, x1, z0, z1)

def pide(url, **par):
    for intento in range(4):
        try: r = requests.get(url, params=par, timeout=90); r.raise_for_status(); return r
        except requests.RequestException:
            if intento == 3: raise
# ---------- altura de la vegetación ----------
H30 = Transformer.from_crs(25829, 25830, always_xy=True)  # el servicio solo entiende el huso 30
def alturas(x, z):
    e, n = H30.transform(np.asarray(x) + OX, OY - np.asarray(z)); ke, kn = np.floor(e / L).astype(int), np.floor(n / L).astype(int)
    def tesela(k):
        f = os.path.join(CACHE, f'v_{k[0]}_{k[1]}.npy')
        if not os.path.exists(f):
            t = pide('https://wcs-mds.idee.es/mds', service='WCS', version='2.0.1', request='GetCoverage', coverageId='mdsn_v025', subset=[f'y({k[1] * L},{(k[1] + 1) * L})', f'x({k[0] * L},{(k[0] + 1) * L})'], format='application/asc').text
            t = t[t.index('ncols'):].split('--wcs')[0].split('\n'); h = [l.split() for l in t[:6] if l[:1].isalpha()]; n = {a.lower(): float(b) for a, b in h}
            a = np.array(' '.join(t[len(h):]).split(), 'f4').reshape(int(n['nrows']), int(n['ncols'])); a[a < -100] = 0; np.save(f, a)
        return np.load(f)
    ks = sorted(set(zip(ke.ravel().tolist(), kn.ravel().tolist()))); h = np.zeros(e.shape)
    for k, a in zip(ks, ThreadPoolExecutor(6).map(tesela, ks)):
        m = (ke == k[0]) & (kn == k[1]); h[m] = map_coordinates(a, [((k[1] + 1) * L - n[m]) / 2.5 - .5, (e[m] - k[0] * L) / 2.5 - .5], order=1, mode='nearest')
    return h
P = 1.25; gx, gz = np.meshgrid(np.arange(x0 + P / 2, x1, P), np.arange(z0 + P / 2, z1, P)); V = alturas(gx, gz)
# ---------- ortofoto a 1 m ----------
def foto():
    f = os.path.join(CACHE, f'pnoa_{x0}_{z0}_{x1}_{z1}.npy')
    if not os.path.exists(f):
        A = np.zeros((z1 - z0, x1 - x0, 3), 'u1')
        for a in range(x0, x1, 1500):
            for b in range(z0, z1, 1500):
                w, h = min(1500, x1 - a), min(1500, z1 - b)
                r = pide('https://www.ign.es/wms-inspire/pnoa-ma', service='WMS', version='1.1.1', request='GetMap', layers='OI.OrthoimageCoverage', styles='', srs='EPSG:25829', bbox=f'{a + OX},{OY - b - h},{a + OX + w},{OY - b}', width=w, height=h, format='image/png')
                A[b - z0:b - z0 + h, a - x0:a - x0 + w] = np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB'))
        np.save(f, A)
    return np.load(f)
F = foto(); f = np.stack([gaussian_filter(F[..., k].astype(float), 1.5) for k in range(3)], -1); f = f[np.clip((gz - z0).astype(int), 0, len(f) - 1), np.clip((gx - x0).astype(int), 0, f.shape[1] - 1)]
luz = f.mean(-1); verde = (2 * f[..., 1] - f[..., 0] - f[..., 2]) / (3 * luz + 1); rojo = (f[..., 0] - f[..., 2]) / (3 * luz + 1)
if '--ver' in sys.argv:
    for n, m in (('árbol', V > 4), ('raso', V < .3)): print(n, 'luz', np.percentile(luz[m], [5, 25, 50, 75, 95]).round(), 'verde', np.percentile(verde[m], [5, 25, 50, 75, 95]).round(3), 'rojo', np.percentile(rojo[m], [5, 25, 50, 75, 95]).round(3))
    Image.fromarray(F).save(os.path.join(CACHE, 'foto.png')); np.savez(os.path.join(CACHE, 'mide.npz'), V=V, luz=luz, verde=verde, rojo=rojo)

# ---------- del modelo de alturas a árboles sueltos ----------
seco = (luz > 128) | ((rojo > -.012) & (luz > 100))  # suelo claro o tostado: allí ya no hay árbol
def siembra(lo, hi, sep, ocupado):
    """De mayor a menor altura, un pie en cada máximo que quede a más de sep(h) metros de los ya puestos."""
    k = np.flatnonzero((V.ravel() >= lo) & (V.ravel() < hi) & ~seco.ravel()); k = k[np.argsort(-V.ravel()[k], kind='stable')]; r = []
    for q in k:
        i, j = divmod(int(q), V.shape[1])
        if ocupado[i, j]: continue
        h = V[i, j]; d = sep(h) / P; n = int(d) + 1; a, b, c, e = max(0, i - n), i + n + 1, max(0, j - n), j + n + 1
        u, v = np.ogrid[a - i:min(b, V.shape[0]) - i, c - j:min(e, V.shape[1]) - j]; ocupado[a:b, c:e] |= u * u + v * v < d * d; r.append((gx[i, j], gz[i, j], h))
    r = np.array(r); return r + np.c_[np.random.default_rng(7).uniform(-.5, .5, (len(r), 2)), np.zeros(len(r))]
lleno = np.zeros(V.shape, bool); arboles = siembra(2.5, 30, lambda h: max(2.4, .45 * h), lleno); matas = siembra(.9, 2.5, lambda h: 2.3, lleno)
sal, cabeza = [], [len(teselas)]; n = [0, 0]
for i, j in teselas:
    cabeza += [i + 100, j + 100]
    for q, l in enumerate((arboles, matas)):
        m = l[(l[:, 0] >= i * LADO) & (l[:, 0] < (i + 1) * LADO) & (l[:, 1] >= j * LADO) & (l[:, 1] < (j + 1) * LADO)]; n[q] += len(m); cabeza.append(len(m)); sal.append(np.round((m - (i * LADO, j * LADO, 0)) * 10).clip(0, 1999).astype('<u2').ravel())
np.concatenate([np.array(cabeza, '<u2'), *sal]).tofile(os.path.join(OUT, 'arboles.bin'))
quita = ((V > 2.5) & seco).sum() / max(1, (V > 2.5).sum()); print(f'{n[0]} árboles, {n[1]} matas; altura', np.percentile(arboles[:, 2], [10, 50, 90, 99]).round(1), f'; la foto quita el {quita:.0%} de la copa medida;', os.path.getsize(os.path.join(OUT, 'arboles.bin')) // 1024, 'KB')
if '--ver' in sys.argv:
    from PIL import ImageDraw
    I = Image.fromarray(F).resize((F.shape[1] * 2, F.shape[0] * 2)); d = ImageDraw.Draw(I)
    for l, c in ((matas, (255, 230, 80)), (arboles, (255, 60, 60))):
        for x, z, h in l: r = max(1.5, .35 * h * 2) if c[1] == 60 else 1; d.ellipse([(x - x0) * 2 - r, (z - z0) * 2 - r, (x - x0) * 2 + r, (z - z0) * 2 + r], outline=c)
    I.save(os.path.join(CACHE, 'arboles.png'))
    for nombre, x, z in (('a', 1200, -1250), ('b', 900, -950), ('c', 0, -650)): I.crop(((x - x0) * 2, (z - z0) * 2, (x - x0) * 2 + 800, (z - z0) * 2 + 700)).save(os.path.join(CACHE, f'ver_{nombre}.png'))
