"""Fondo del mapa del menú: ortofoto PNOA del IGN con el relieve sombreado y los colores del juego.

Uso: python3 tools/fondo.py            (solo lomba; necesita numpy, Pillow y curl)
Escribe public/datos/lomba/fondo.webp (apaisado) y fondo-estrecho.webp (de pie). Los recuadros son los de `fondo` en src/zonas.js.
"""
import io, json, os, subprocess
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(AQUI, '..', 'public', 'datos', 'lomba'); CACHE = os.path.join(AQUI, 'cache', 'lomba')
OX, OY = 693500, 4660500                    # origen de la zona, UTM 29N
# Lo que llega a verse en el menú (metros) y metros por píxel. De pie, el mapa es una franja: hace falta más ancho y menos detalle
FOTOS = {'fondo.webp': (-4000, -2850, 3100, 2600, 2.5, 66), 'fondo-estrecho.webp': (-7500, -3000, 8500, 2600, 6, 72)}
FONDO = np.array([15, 47, 36]) / 255        # el color del menú, al que se funden los bordes

def orto(X0, Z0, X1, Z1, W, H):
    f = os.path.join(CACHE, f'fondo_{X0}_{Z0}_{X1}_{Z1}_{W}.png')
    if not os.path.exists(f):
        u = ('https://www.ign.es/wms-inspire/pnoa-ma?service=WMS&version=1.3.0&request=GetMap&layers=OI.OrthoimageCoverage&styles=&crs=EPSG:25829&format=image/png'
             f'&bbox={OX + X0},{OY - Z1},{OX + X1},{OY - Z0}&width={W}&height={H}')
        datos = subprocess.run(['curl', '-sSf', '-m', '150', u], check=True, capture_output=True).stdout  # el servidor rechaza el urllib de Python
        Image.open(io.BytesIO(datos)).convert('RGB').save(f)
    return np.asarray(Image.open(f).convert('RGB')) / 255.

def borroso(a, r):
    k = np.exp(-np.arange(-3 * r, 3 * r + 1) ** 2 / (2 * r * r)); k /= k.sum()
    for eje in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * r, mode='edge'), k, 'valid'), eje, a)
    return a

def sombra(X0, Z0, X1, Z1, W, H):
    m = json.load(open(os.path.join(OUT, 'mundo.json'), encoding='utf-8')); n, paso, medio = m['n'], m['paso'], m['medio']
    h = np.fromfile(os.path.join(OUT, 'relieve.bin'), '<u2').reshape(n, n) * m['escala']; luz = np.array([-.55, .62, -.56]); luz /= np.linalg.norm(luz)  # luz del noroeste, como en los mapas
    def cara(h, ex):
        gz, gx = np.gradient(h, paso); gx, gz = gx * ex, gz * ex; return (-gx * luz[0] + luz[1] - gz * luz[2]) / np.sqrt(gx * gx + gz * gz + 1) - luz[1]
    s = cara(borroso(h, 1), 1.5) * .45 + cara(borroso(h, 5), 2.6) * .7  # el detalle y la forma de las lomas
    b = np.minimum(np.arange(n), np.arange(n)[::-1]) * paso / 500; b = np.clip(np.minimum.outer(b, b), 0, 1); s *= b       # fuera del relieve de la zona no hay sombra
    m = max(0, int(np.ceil((max(-X0, -Z0, X1, Z1) - medio) / paso))); s = np.pad(s, m); medio += m * paso
    return np.asarray(Image.fromarray(s.astype('f4')).resize((W, H), Image.BICUBIC, box=((X0 + medio) / paso, (Z0 + medio) / paso, (X1 + medio) / paso, (Z1 + medio) / paso)))

for nombre, (X0, Z0, X1, Z1, PX, calidad) in FOTOS.items():
    W, H = int((X1 - X0) / PX), int((Z1 - Z0) / PX)
    o, s = orto(X0, Z0, X1, Z1, W, H), np.clip(sombra(X0, Z0, X1, Z1, W, H), -.7, .7)[..., None]
    g = o.mean(2, keepdims=True); c = np.clip(g + (o - g) * 1.35 - .085, 0, 1)                     # sin la bruma de la foto y con algo más de color
    c = c ** .92 * np.array([.90, .98, .80]) + np.array([.010, .040, .028])                        # hacia el verde del juego
    c = c * (1 + s * np.where(s > 0, .95, .85)) + np.clip(s, 0, 1) * np.array([.11, .10, .04])     # ladera al sol, cálida
    c = np.where(c > .55, .55 + (c - .55) * .5, c)                                                 # tejados y gravas no compiten con la ruta
    x, z = np.meshgrid(np.arange(W) * PX, np.arange(H) * PX); b = np.minimum.reduce([x, z, X1 - X0 - x, Z1 - Z0 - z]) / 420; b = np.clip(b, 0, 1); b = (b * b * (3 - 2 * b))[..., None]
    f = os.path.join(OUT, nombre); Image.fromarray((np.clip(FONDO + (c - FONDO) * b, 0, 1) * 255 + .5).astype('u1')).save(f, quality=calidad, method=6); print(nombre, (W, H), os.path.getsize(f) // 1024, 'KB')
