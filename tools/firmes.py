"""Prepara el asfalto y la gravilla de la carretera, las paredes y tejados de las casas y el suelo del campo y las cortezas, a partir de fotos escaneadas -> public/datos/firmes/

    python3 tools/firmes.py carpeta [nombre...]      sin nombres, los hace todos

En la carpeta, los JPG de 2K (diff, nor_gl y rough) de Poly Haven, con licencia CC0: asphalt_pit_lane, asphalt_02, gravel_ground_01 large_sandstone_blocks_01 (de este, también disp), castle_wall_varriation,
rustic_stone_wall_02, stone_wall, roof_slates_03, white_stucco_02, withered_grass, forest_leaves_04, rock_face_03, bark_willow_02 y pine_bark.
Cada material queda en dos imágenes: el color, sin manchas grandes para que no se note que se repite y con el tono medio que se le
pide; y el relieve, con la normal en rojo y verde y la rugosidad en azul. Hay una versión de 512 px para el móvil.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d

DESTINO = Path(__file__).resolve().parent.parent / 'public/datos/firmes'
# nombre: archivo, tono medio (lineal), cuánto color propio conserva y cuánto se aplanan las manchas grandes
FIRMES = {'asfalto': ('asphalt_pit_lane', (.118, .117, .114), .45, .95), 'gastado': ('asphalt_02', (.150, .148, .143), .35, .75), 'gravilla': ('gravel_ground_01', (.255, .243, .214), .50, .80),
    'sillar': ('large_sandstone_blocks_01', (.42, .395, .345), .45, .85)} # arenisca con líquenes: sin el amarillo pasa por el granito de la zona
FIRMES |= {'piedra': ('castle_wall_varriation', (.335, .300, .240), .50, .60), # granito tomado con mortero claro
    'laja': ('rustic_stone_wall_02', (.270, .205, .130), .80, .60), # la de El Puente: lajas pardas y ocres
    'seca': ('stone_wall', (.200, .180, .145), .45, .60), # tapias sin mortero
    'pizarra': ('roof_slates_03', (.074, .080, .092), .35, .85), 'revoco': ('white_stucco_02', (.80, .80, .79), .25, .80)} # el revoco, casi blanco: el tono lo pone cada casa
FIRMES |= {'prado': ('withered_grass', (.308, .238, .067), 1, .75), 'hojar': ('forest_leaves_04', (.238, .127, .036), .9, .80), 'roque': ('rock_face_03', (.206, .171, .117), .6, .75)}
FIRMES |= {'corteza': ('bark_willow_02', (.47, .47, .47), .60, .75), 'cortezapino': ('pine_bark', (.47, .47, .47), .60, .60)} # claras: el tono lo pone cada tronco
SOLO512 = ('corteza', 'cortezapino') # en un tronco no hace falta más
CONTRASTE = {'prado': .099, 'hojar': .076, 'roque': .084} # del suelo va solo el color: terreno.js saca de su claridad el relieve y qué asoma antes, y cuenta con este tono medio y esta desviación
RECORTE = {'pizarra': (134, 1833)} # 24 hiladas justas, sin el remate de la cumbrera, para que encaje de arriba abajo
# Juntas de los sillares en la foto de 2048 px: dónde empieza cada hilada y, en ella, las verticales
HILADAS = [(145, [530, 1184, 1831]), (640, [411, 1034, 1723]), (1172, [599, 888, 1894]), (1694, [265, 1057, 1481])]
MORTERO = (.62, .59, .52)
lineal = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)


def rejuntar(c, r, alto):
    """Da a cada sillar su tono y rellena las juntas de mortero claro, siguiendo el surco de verdad en el mapa de altura."""
    N = len(c); azar = np.random.default_rng(4); hondo = gaussian_filter(alto, 3, mode='wrap') - gaussian_filter(alto, 40, mode='wrap'); lejos = np.full((N, N), 1e3); tono = np.ones((N, N, 3)); X = np.arange(N)
    surco = lambda franja: gaussian_filter1d(np.argmin(franja, 0).astype(float), 14, mode='nearest') - len(franja) // 2 # franja: a través de la junta y a lo largo
    for i, (y0, cortes) in enumerate(HILADAS):
        largo = (HILADAS[(i + 1) % 4][0] - y0) % N; filas = (y0 + np.arange(largo)) % N
        eje = y0 + surco(hondo[(y0 + np.arange(-14, 15)) % N]); lejos = np.minimum(lejos, np.abs((X[:, None] - eje[None] + N / 2) % N - N / 2))
        for x0, x1 in zip(cortes, cortes[1:] + [cortes[0] + N]):
            v = surco(hondo[filas][:, (x0 + np.arange(-14, 15)) % N].T); lejos[filas] = np.minimum(lejos[filas], np.abs((X[None] - x0 - v[:, None] + N / 2) % N - N / 2))
            tono[np.ix_(filas, np.arange(x0, x1) % N)] = azar.uniform(.72, 1.22) * np.array([1 + (q := azar.uniform(-.03, .06)), 1, 1 - q])
    g = c.mean(2, keepdims=True); c = c * (g.mean() / gaussian_filter(g, (45, 45, 0), mode='wrap')) ** .6 * (g.mean() / g) ** .3 # los líquenes, más suaves que la diferencia entre piedras
    ruido = gaussian_filter(azar.normal(size=(N, N)), 7, mode='wrap'); lejos = lejos + ruido / ruido.std() * 2.2
    junta = np.clip((15 - lejos) / 5, 0, 1)[..., None]; borde = np.clip((26 - lejos) / 11, 0, 1)[..., None] * (1 - junta)
    grano = c.mean(2, keepdims=True); grano = np.clip(grano / gaussian_filter(grano, (12, 12, 0), mode='wrap'), .7, 1.3)
    r[..., :2] *= 1 - .7 * junta # el mortero, casi liso; el escalón lo pone el borde de cada piedra
    return c * tono * (1 - .35 * borde) * (1 - junta) + np.array(MORTERO) * grano * junta

if __name__ == '__main__':
    DESTINO.mkdir(parents=True, exist_ok=True)
    for nombre, (archivo, tono, propio, plano) in FIRMES.items():
        if sys.argv[2:] and nombre not in sys.argv[2:]: continue
        def lee(n, modo='RGB'):
            im = Image.open(Path(sys.argv[1]) / n).convert(modo); w, h = im.size; y0, y1 = RECORTE.get(nombre, (0, h))
            return np.asarray(im.resize((w, w), Image.LANCZOS, (0, y0, w, y1)) if nombre in RECORTE else im).astype(float) / 255
        c = lineal(lee(archivo + '_diff_2k.jpg')); g = c.mean(2); ancho = gaussian_filter(g, len(g) / 14, mode='wrap')
        c *= ((g.mean() / ancho) ** plano)[..., None]; g = c.mean(2, keepdims=True); matiz = c / np.maximum(g, 1e-4); matiz /= matiz.mean((0, 1))
        c = g / g.mean() * (1 + (matiz - 1) * propio) * np.array(tono); c *= np.array(tono) / c.mean((0, 1))
        if nombre == 'piedra': g = c.mean(2, keepdims=True); c *= np.where(g > .45, .45 + (g - .45) * .3, g) / np.maximum(g, 1e-4) # el mortero de la foto, casi blanco, se apaga
        if nombre in CONTRASTE:
            g = c.mean(2, keepdims=True); m = g.mean(); k = CONTRASTE[nombre] / g.reshape(1024, 2, 1024, 2).mean((1, 3)).std(); c *= np.clip(m + (g - m) * k, .015, .75) / np.maximum(g, 1e-4); c *= np.array(tono) / c.mean((0, 1))
        r = lee(archivo + '_nor_gl_2k.jpg') * 2 - 1; r[..., :2] -= r[..., :2].mean((0, 1))
        if nombre == 'sillar': c = rejuntar(c, r, lee(archivo + '_disp_2k.jpg', 'L') * 255)
        r = np.dstack([r[..., :2] * .5 + .5, lee(archivo + '_rough_2k.jpg', 'L')])
        mitad = lambda t, n: t.reshape(n, len(t) // n, n, len(t) // n, 3).mean((1, 3)) # en lineal: así no se oscurece al reducir
        for n, cola in ((1024, ''), (512, '-512'))[1 if nombre in SOLO512 else 0:]:
            for tipo, t in (('', srgb(mitad(c, n))), ('-relieve', mitad(r, n)))[:1 if nombre in CONTRASTE else 2]:
                f = DESTINO / f'{nombre}{tipo}{cola}.jpg'; Image.fromarray((np.clip(t, 0, 1) * 255 + .5).astype('u1')).save(f, quality=80 if tipo else 84, subsampling=0, optimize=True)
                print(f.name, f.stat().st_size // 1024, 'KB', (np.clip(t, 0, 1).mean((0, 1)) * 255).round().tolist())
