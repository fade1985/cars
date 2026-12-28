"""Dibuja los iconos con los que el juego se instala en el móvil: python tools/iconos.py"""
from pathlib import Path
from PIL import Image, ImageDraw

SALIDA = Path(__file__).resolve().parent.parent / "public" / "iconos"
MONTE, LADERA, AGUA, VIA, TINTA = "#17432f", "#2d6349", "#8fc7de", "#ffd21f", "#14181a"
L = 2048  # se dibuja en grande y se reduce


def carretera(t):  # de abajo a la izquierda al collado, con dos curvas; se estrecha al alejarse
    p = [(.20, 1.06), (.52, .80), (1.02, .66), (.30, .50), (.55, .36)]
    q = [list(a) for a in p]
    while len(q) > 1:
        q = [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] for a, b in zip(q, q[1:])]
    return q[0]


def dibujo():
    im = Image.new("RGB", (L, L), AGUA)
    d = ImageDraw.Draw(im)
    d.polygon([(0, .52 * L), (.24 * L, .33 * L), (.42 * L, .43 * L), (.68 * L, .24 * L), (L, .46 * L), (L, L), (0, L)], fill=LADERA)
    d.polygon([(0, .62 * L), (.30 * L, .45 * L), (.55 * L, .35 * L), (.80 * L, .46 * L), (L, .58 * L), (L, L), (0, L)], fill=MONTE)
    for ancho, color in ((.20, TINTA), (.15, VIA)):
        for i in range(1500):
            t = i / 1499
            x, y = carretera(t)
            r = ancho * (1 - .80 * t) * L / 2
            d.ellipse([x * L - r, y * L - r, x * L + r, y * L + r], fill=color)
    return im


SALIDA.mkdir(parents=True, exist_ok=True)
im = dibujo()
for nombre, lado in (("icono-192", 192), ("icono-512", 512), ("apple-touch-icon", 180)):
    im.resize((lado, lado), Image.LANCZOS).save(SALIDA / f"{nombre}.png", optimize=True)
