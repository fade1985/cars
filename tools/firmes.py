"""Prepara el asfalto y la gravilla de la carretera a partir de fotos escaneadas -> public/datos/firmes/

    python3 tools/firmes.py carpeta

En la carpeta, los JPG de 2K (diff, nor_gl y rough) de Poly Haven, con licencia CC0: asphalt_pit_lane, asphalt_02 y gravel_ground_01.
Cada material queda en dos imágenes: el color, sin manchas grandes para que no se note que se repite y con el tono medio que se le
pide; y el relieve, con la normal en rojo y verde y la rugosidad en azul. Hay una versión de 512 px para el móvil.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

DESTINO = Path(__file__).resolve().parent.parent / 'public/datos/firmes'
# nombre: archivo, tono medio (lineal), cuánto color propio conserva y cuánto se aplanan las manchas grandes
FIRMES = {'asfalto': ('asphalt_pit_lane', (.118, .117, .114), .45, .95), 'gastado': ('asphalt_02', (.150, .148, .143), .35, .75), 'gravilla': ('gravel_ground_01', (.255, .243, .214), .50, .80)}
lineal = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)

if __name__ == '__main__':
    lee = lambda n, modo='RGB': np.asarray(Image.open(Path(sys.argv[1]) / n).convert(modo)).astype(float) / 255
    DESTINO.mkdir(parents=True, exist_ok=True)
    for nombre, (archivo, tono, propio, plano) in FIRMES.items():
        c = lineal(lee(archivo + '_diff_2k.jpg')); g = c.mean(2); ancho = gaussian_filter(g, len(g) / 14, mode='wrap')
        c *= ((g.mean() / ancho) ** plano)[..., None]; g = c.mean(2, keepdims=True); matiz = c / np.maximum(g, 1e-4); matiz /= matiz.mean((0, 1))
        c = g / g.mean() * (1 + (matiz - 1) * propio) * np.array(tono); c *= np.array(tono) / c.mean((0, 1))
        r = lee(archivo + '_nor_gl_2k.jpg') * 2 - 1; r[..., :2] -= r[..., :2].mean((0, 1)); r = np.dstack([r[..., :2] * .5 + .5, lee(archivo + '_rough_2k.jpg', 'L')])
        mitad = lambda t, n: t.reshape(n, len(t) // n, n, len(t) // n, 3).mean((1, 3)) # en lineal: así no se oscurece al reducir
        for n, cola in ((1024, ''), (512, '-512')):
            for tipo, t in (('', srgb(mitad(c, n))), ('-relieve', mitad(r, n))):
                f = DESTINO / f'{nombre}{tipo}{cola}.jpg'; Image.fromarray((np.clip(t, 0, 1) * 255 + .5).astype('u1')).save(f, quality=80 if tipo else 84, subsampling=0, optimize=True)
                print(f.name, f.stat().st_size // 1024, 'KB', (np.clip(t, 0, 1).mean((0, 1)) * 255).round().tolist())
