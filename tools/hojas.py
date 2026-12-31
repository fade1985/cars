"""Compone el follaje de árboles, matas y helechos con hojas y ramillas fotografiadas -> public/datos/firmes/hojas.jpg

    python3 tools/hojas.py carpeta

En la carpeta, los JPG de 2K (color y transparencia) de tres modelos de Poly Haven, con licencia CC0: shrub_04, pine_tree_01 (twig) y jacaranda_tree (leaves).
Son 2 x 2 celdas: roble, pino, matorral y helecho. Poly Haven no tiene roble: la hoja del melojo es la de shrub_04, con sus nervios, recortada en lóbulos.
El JPG no guarda transparencia: arriba va el color, extendido por debajo de lo transparente para que no salgan bordes oscuros, y abajo el recorte.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, label, map_coordinates

DESTINO = Path(__file__).resolve().parent.parent / 'public/datos/firmes'
N = 1024 # lado de cada celda al componer; se guarda a la mitad
# Tono medio (lineal) y desviación de cada celda: el color de verdad lo pone cada planta, que cuenta con estos
TONOS = {'roble': ((.278, .360, .078), .085), 'pino': ((.154, .250, .089), .070), 'mata': ((.278, .355, .078), .090), 'helecho': ((.285, .372, .080), .080)}
lineal = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
azar = np.random.default_rng(12)


def abre(nombre, color, recorte):
    a = lambda s, m: np.asarray(Image.open(Path(sys.argv[1]) / f'{nombre}_{s}_2k.jpg').convert(m)).astype(float) / 255
    return np.dstack([a(color, 'RGB'), a(recorte, 'L')])


def extiende(im, umbral=.6): # el color de lo opaco, por debajo de lo transparente
    i = distance_transform_edt(im[..., 3] < umbral, return_distances=False, return_indices=True); return np.dstack([im[..., :3][tuple(i)], im[..., 3]])


def hojas_sueltas(im):
    """Cada hoja, desenrollada: a lo largo del nervio, de abajo arriba en la foto, y a lo ancho de borde a borde."""
    im = im[:, :int(im.shape[1] * .68)]; trozos, n = label(im[..., 3] > .5); im = extiende(im); salida = []
    for k in range(1, n + 1):
        y, x = np.nonzero(trozos == k)
        if len(y) < 9000: continue
        c = np.array([x.mean(), y.mean()]); eje = np.linalg.eigh(np.cov(x, y))[1][:, 1]; eje = eje * -np.sign(eje[1]); lado = np.array([-eje[1], eje[0]])
        l, w = (np.c_[x, y] - c) @ eje, (np.c_[x, y] - c) @ lado; L0, L1 = l.min(), l.max()
        if (w.max() - w.min()) / (L1 - L0) > .6: continue # la ramilla de tres hojas
        t = np.linspace(0, 1, 200); b = np.array([[np.quantile(w[m], q) for q in (.02, .98)] if (m := abs((l - L0) / (L1 - L0) - v) < .012).sum() > 4 else [-1, 1] for v in t]); b = gaussian_filter(b, (3, 0))
        T, V = np.meshgrid(t, np.linspace(-.94, .94, 100)); W = b[:, 0] + (V + 1) / 2 * (b[:, 1] - b[:, 0]); P = c[:, None, None] + eje[:, None, None] * (L0 + T * (L1 - L0)) + lado[:, None, None] * W
        salida.append((np.dstack([map_coordinates(im[..., i], [P[1], P[0]], order=1, mode='nearest') for i in range(3)]), (b[:, 1] - b[:, 0]) / 2 / (L1 - L0)))
    return salida


def hoja(muestra, largo, lobulos):
    """Una hoja tumbada, con el rabillo a la izquierda. Con lóbulos, la del melojo: ancha hacia la punta y muy recortada."""
    foto, ancho = muestra; A = int(largo * .8); X, Y = np.meshgrid(np.linspace(0, 1, largo), np.linspace(-.4, .4, A)); y = abs(Y)
    if lobulos:
        t = np.clip(X - y * .45, 0, 1); lomo = .36 * np.clip(t / .10, 0, 1) ** .5 * (.42 + .58 * np.sin(np.clip(t * 1.25, 0, 1) ** 1.3 * 1.571)) * np.clip((1 - t) / .30, 0, 1) ** .5
        borde = lomo * (.40 + .60 * abs(np.sin(t * 3.1416 * 4.6 + np.sign(Y) * .25)) ** .8); borde = np.where(X < .10, .012, np.maximum(borde, .012)); V = Y / .37
    else: borde = np.interp(X, np.linspace(0, 1, 200), ancho); V = Y / np.maximum(borde, .01)
    a = np.clip((borde - y) * largo + .5, 0, 1); q = [(np.clip(V, -1, 1) + 1) / 2 * 99, X * 199]
    return np.dstack([map_coordinates(foto[..., i], q, order=1) for i in range(3)] + [a])


def pega(lienzo, im, x, y, giro, k=1., centro=(0, .5)):
    """Compone im girada sobre el lienzo, con el punto `centro` (en fracciones) en x, y."""
    h, w = im.shape[:2]; R = int(np.hypot(w, h)) + 2; x0, y0 = int(x) - R, int(y) - R; Y, X = np.mgrid[max(0, y0):min(N, y0 + 2 * R), max(0, x0):min(N, x0 + 2 * R)]
    if not X.size: return
    c, s = np.cos(giro), np.sin(giro); u = (X - x) * c + (Y - y) * s + centro[0] * w; v = -(X - x) * s + (Y - y) * c + centro[1] * h
    m = [map_coordinates(im[..., i], [v, u], order=1, cval=0, mode='nearest' if i < 3 else 'constant') for i in range(4)]; a = m[3][..., None]; z = lienzo[Y[0, 0]:Y[-1, 0] + 1, X[0, 0]:X[0, -1] + 1]
    z[..., :3] = z[..., :3] * (1 - a) + np.dstack(m[:3]) * k * a; z[..., 3:] = z[..., 3:] * (1 - a) + a # premultiplicado


def palo(lienzo, puntos, g0, g1):
    im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); n = len(puntos) - 1
    for i in range(n): d.line([tuple(puntos[i]), tuple(puntos[i + 1])], fill=255, width=max(2, round(g0 + (g1 - g0) * i / n)))
    a = np.asarray(im)[..., None] / 255; lienzo[..., :3] = lienzo[..., :3] * (1 - a) + np.array([.13, .10, .06]) * a; lienzo[..., 3:] = lienzo[..., 3:] * (1 - a) + a


def ramas(lienzo, muestras, n, largo, paso, tam, lobulos, k=1.):
    """Ramillas que salen del centro, con hojas a los lados y una en la punta."""
    for i in range(n):
        a = i / n * 6.283 + azar.random() * .5; p = np.array([N / 2, N / 2]); L = largo * azar.uniform(.65, 1); pts, pon = [p], []
        for d in np.arange(0, L, paso):
            p = p + paso * np.array([np.cos(a), np.sin(a)]); pts.append(p); a += azar.uniform(-.25, .25)
            for l in (-1, 1): pon.append((p, a + l * azar.uniform(.5, 1.25), tam * azar.uniform(.75, 1.15), d / L))
        pon.append((p, a, tam, 1)); palo(lienzo, pts, 6, 3)
        for q, g, t, f in pon: pega(lienzo, hoja(muestras[azar.integers(len(muestras))], int(t), lobulos), *q, g, k * azar.uniform(.72, 1.18) * (.8 + .25 * f))


def recorta(im, x0, y0, x1, y1, tam, alto=1., derecha=False):
    """Una ramilla de la lámina, sin lo que la rodea y con el tallo a la izquierda; `alto` la ensancha."""
    h = len(im); t = im[int(y0 * h):int(y1 * h), int(x0 * h):int(x1 * h)].copy(); trozos, _ = label(t[..., 3] > .3); t[..., 3] *= trozos == np.bincount(trozos.ravel())[1:].argmax() + 1
    t = extiende(t); t = t if derecha else np.rot90(t, -1); w = (tam, round(t.shape[0] * tam / t.shape[1] * alto))
    return np.dstack([np.asarray(Image.fromarray(t[..., i].astype('f4')).resize(w, Image.LANCZOS)) for i in range(4)]).clip(0, 1)


def celda(nombre):
    global azar; azar = np.random.default_rng(12); c = np.zeros((N, N, 4)); lee = lambda *a: (lambda i: np.dstack([lineal(i[..., :3]), i[..., 3]]))(abre(*a))
    if nombre in ('roble', 'mata'):
        s = hojas_sueltas(lee('shrub_04', 'diff', 'alpha'))
        if nombre == 'roble': ramas(c, s, 10, 345, 62, 112, True, .8); ramas(c, s, 6, 200, 58, 108, True)
        else: ramas(c, s, 14, 415, 46, 78, False, .8); ramas(c, s, 9, 260, 46, 68, False)
    elif nombre == 'pino': # penachos: las ramillas salen hacia fuera desde varios puntos, y unas pocas tapan el centro
        im = lee('pine_tree_01', 'twig_diff', 'twig_alpha'); ramitas = [recorta(im, .035, .04, .21, .40, 300), recorta(im, .69, .33, .945, .52, 270, derecha=True)]
        for i in range(44):
            a, d = azar.random() * 6.283, np.sqrt(azar.random()) * 215 * (1 if i < 26 else .5 if i < 36 else .1)
            pega(c, ramitas[i % 2], N / 2 + np.cos(a) * d, N / 2 + np.sin(a) * d, a + azar.uniform(-.7, .7), azar.uniform(.7, 1.25) * (.75 if i < 14 else 1))
    else: pega(c, recorta(lee('jacaranda_tree', 'leaves_diff', 'leaves_alpha'), .15, .015, .995, .48, 1150, 1.65, True), N / 2, N + 130, -1.5708) # la fronda se dibuja estrecha: aquí llena la celda
    return c.reshape(N // 2, 2, N // 2, 2, 4).mean((1, 3))


if __name__ == '__main__':
    M = N // 2; color, forma = np.zeros((N, N, 3)), np.zeros((N, N))
    with ProcessPoolExecutor(4) as p: hechas = list(p.map(celda, TONOS))
    for i, (nombre, c) in enumerate(zip(TONOS, hechas)):
        a = c[..., 3]; rgb = c[..., :3] / np.maximum(a, 1e-3)[..., None]; v = a > .4; tono, desv = TONOS[nombre]; tono = np.array(tono)
        g = rgb.mean(2, keepdims=True); k = min(1.6, desv / tono.mean() / (g[v].std() / g[v].mean())); matiz = rgb / np.maximum(g, 1e-4); matiz /= matiz[v].mean(0)
        rgb = np.clip(1 + (g / g[v].mean() - 1) * k, .12, 2.6) * (1 + (matiz - 1) * .45) * tono; rgb *= tono / rgb[v].mean(0)
        j, f = i // 2 * M, i % 2 * M; color[j:j + M, f:f + M] = extiende(np.dstack([rgb, a]))[..., :3]; forma[j:j + M, f:f + M] = a; print(nombre, 'cubre', round(v.mean(), 3), 'desviación', round(rgb[v].mean(1).std(), 3))
    f = DESTINO / 'hojas.jpg'; t = np.vstack([srgb(np.clip(color, 0, 1)), np.repeat(forma[..., None], 3, 2)]); Image.fromarray((np.clip(t, 0, 1) * 255 + .5).astype('u1')).save(f, quality=84, optimize=True); print(f.name, f.stat().st_size // 1024, 'KB')
