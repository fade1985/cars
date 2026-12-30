"""Retoca las texturas del Orion de las fotos: modelos/orion_tripo.glb -> public/datos/orion-fotos.glb

    python3 tools/orion_fotos.py

La malla de Tripo trae la textura en mosaico, así que se calcula en qué punto del coche cae cada píxel y se pinta por posición
(metros; x a la derecha, y arriba, el morro mira a -z). Se puede repetir: siempre parte del original.
En el canal rojo de la textura de metal y rugosidad queda la máscara que lee src/orion.js: 1 pintura, que se tiñe con el color
del coche; 0,5 lo que no se tiñe (gomas, manillas, molduras, ópticas); 0 huecos, que además no reflejan el cielo.
"""
import io, json, subprocess
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

RAIZ = Path(__file__).resolve().parent.parent
N = 2048
PINTURA, RUG, MET = np.array([141., 148, 156]), 96., 108.  # la chapa limpia en la textura
JUNTAS = [[(-.710, .92), (-.734, .82), (-.746, .68), (-.746, .52), (-.730, .42), (-.704, .304)],  # (z, y): puerta delantera, montante, puerta trasera y estribo
          [(.322, .90), (.308, .77), (.300, .60), (.304, .48), (.326, .304)],
          [(1.241, .905), (1.238, .78), (1.222, .73), (1.190, .682), (1.120, .640), (1.062, .598), (1.012, .54), (.950, .43), (.913, .304)],
          [(-.704, .304), (.913, .304)]]
paso = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def leer(ruta):
    b = ruta.read_bytes(); n = int.from_bytes(b[12:16], 'little'); j = json.loads(b[20:20 + n]); datos = b[28 + n:]
    return j, [datos[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]


def escribir(ruta, j, trozos):
    datos = b''
    for v, t in zip(j['bufferViews'], trozos):
        datos += b'\0' * (-len(datos) % 4); v['byteOffset'], v['byteLength'] = len(datos), len(t); datos += t
    datos += b'\0' * (-len(datos) % 4); j['buffers'] = [{'byteLength': len(datos)}]
    t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
    ruta.write_bytes(b'glTF' + (2).to_bytes(4, 'little') + (28 + len(t) + len(datos)).to_bytes(4, 'little')
                     + len(t).to_bytes(4, 'little') + b'JSON' + t + len(datos).to_bytes(4, 'little') + b'BIN\0' + datos)


def accesor(j, trozos, i):
    a = j['accessors'][i]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    return np.frombuffer(trozos[a['bufferView']], {5126: '<f4', 5123: '<u2'}[a['componentType']], a['count'] * n, a.get('byteOffset', 0)).reshape(-1, n)


def rehacer_lejos(j, trozos):  # la de Tripo salía abollada y leía mal la textura: ahora son menos triángulos sobre los vértices de la buena
    buena, lejos = [next(m for m in j['meshes'] if m['name'] == n)['primitives'][0] for n in ('carroceria', 'lejos')]; at = buena['attributes']
    P, Q, U, I = [accesor(j, trozos, i) for i in (at['POSITION'], at['NORMAL'], at['TEXCOORD_0'], buena['indices'])]
    datos = np.array([len(P), len(I) // 3], '<u4').tobytes() + I.astype('<u4').tobytes() + P.tobytes() + np.hstack([Q, U]).astype('<f4').tobytes()
    r = np.frombuffer(subprocess.run(['node', RAIZ / 'tools/orion_lejos.mjs', '12000', '.02'], input=datos, stdout=subprocess.PIPE, check=True, cwd=RAIZ).stdout, '<u4')
    a = j['accessors'][lejos['indices']]; a['count'] = len(r); trozos[a['bufferView']] = r.astype('<u2').tobytes(); lejos['attributes'] = dict(at)
    usa = sorted({i for m in j['meshes'] for q in m['primitives'] for i in (q['indices'], *q['attributes'].values())}); nuevo = {v: k for k, v in enumerate(usa)}
    for q in {id(q): q for m in j['meshes'] for q in m['primitives']}.values(): q['indices'] = nuevo[q['indices']]; q['attributes'] = {k: nuevo[v] for k, v in q['attributes'].items()}
    j['accessors'] = [j['accessors'][i] for i in usa]; vistas = sorted({x['bufferView'] for x in j['accessors'] + j['images']}); nuevo = {v: k for k, v in enumerate(vistas)}
    for x in j['accessors'] + j['images']: x['bufferView'] = nuevo[x['bufferView']]
    j['bufferViews'] = [j['bufferViews'][i] for i in vistas]; return [trozos[i] for i in vistas]


def desplegar(j, trozos):  # posición y normal del coche en cada píxel, y de qué pieza es
    pos, nor, pieza = np.zeros((N, N, 3)), np.zeros((N, N, 3)), np.zeros((N, N), 'u1')
    for k, nombre in enumerate(('carroceria', 'pilotos', 'faros'), 1):
        p = next(m for m in j['meshes'] if m['name'] == nombre)['primitives'][0]
        P, Q, U = [accesor(j, trozos, p['attributes'][a]).astype(float) for a in ('POSITION', 'NORMAL', 'TEXCOORD_0')]; W = U * N - .5
        for t in accesor(j, trozos, p['indices']).reshape(-1, 3):
            a, b, c = W[t]; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(d) < 1e-9: continue
            x0, y0 = np.maximum(np.floor(W[t].min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(W[t].max(0)).astype(int), N - 1)
            X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
            u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; w = 1 - u - v
            m = (u >= -.02) & (v >= -.02) & (w >= -.02); q = np.stack([u[m], v[m], w[m]], 1); y, x = Y[m], X[m]
            pos[y, x], nor[y, x], pieza[y, x] = q @ P[t], q @ Q[t], k
    return pos, nor, pieza


def al_borde(u, v, pts):  # distancia con signo al polígono: positiva dentro
    pts = np.array(pts); d = np.full(u.shape, 9.); dentro = np.zeros(u.shape, bool)
    for (x0, y0), (x1, y1) in zip(pts, np.roll(pts, -1, 0)):
        t = np.clip(((u - x0) * (x1 - x0) + (v - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1)
        d = np.minimum(d, np.hypot(u - x0 - t * (x1 - x0), v - y0 - t * (y1 - y0)))
        with np.errstate(divide='ignore', invalid='ignore'): dentro ^= ((y0 > v) != (y1 > v)) & (u < (x1 - x0) * (v - y0) / (y1 - y0) + x0)
    return np.where(dentro, d, -d)


def pintar(pos, nor, pieza, color, material, luz):
    q = pieza > 0; x, y, z = pos[q].T; nx, ny, nz = nor[q].T; ax = np.abs(x); C, M, E = color[q], material[q], luz[q]
    clara = C.mean(1) / PINTURA.mean(); satura = (C.max(1) - C.min(1)) / np.maximum(C.max(1), 1)
    mezcla = lambda k, valor, a=1.: k + (np.asarray(valor, float) - k) * np.broadcast_to(np.asarray(a, float).reshape(-1, 1), (len(k), 1))
    pinta = paso(.24, .42, clara) * (1 - paso(.20, .34, satura))

    C = mezcla(C, PINTURA, .85 * paso(.76, .86, clara) * (1 - paso(1.05, 1.15, clara)) * (satura < .15) * (pieza[q] == 1))  # suciedad y borrones de la chapa
    lisa = (pieza[q] == 1) & ((ny > .7) & (ax < .62) & ((z > -1.80) & (z < -1.0) & (y > .68) | (z > 1.78) & (z < 2.08) & (y > .86)) | (np.abs(nx) > .5) & (ax > .6) & (z > -.69) & (z < .93) & (y > .315) & (y < .505))
    C[lisa] = PINTURA; M[lisa, 1], M[lisa, 2], pinta[lisa] = RUG, MET, 1

    # --- juntas de las puertas: medidas en el lado izquierdo, donde se ven mejor, y dibujadas igual en los dos
    linea = np.full(len(z), 9.)
    for pts in JUNTAS:
        for (z0, y0), (z1, y1) in zip(pts, pts[1:]):
            t = np.clip(((z - z0) * (z1 - z0) + (y - y0) * (y1 - y0)) / ((z1 - z0) ** 2 + (y1 - y0) ** 2), 0, 1); linea = np.minimum(linea, np.hypot(z - z0 - t * (z1 - z0), y - y0 - t * (y1 - y0)))
    s = (pieza[q] == 1) & (np.abs(nx) > .5) & (ax > .6) & (linea < .012) & (y < .90); C[s] = mezcla(np.full((s.sum(), 3), 24.), PINTURA, paso(.0012, .0040, linea[s])); pinta[s] = 1; M[s, 1], M[s, 2] = RUG, MET

    # --- paragolpes trasero: grietas, rayas y manchas dibujadas en el faldón
    s = (z > 1.66) & (y > .358) & (y < .512) & (np.hypot(z - 1.3025, y - .292) > .375) & (nz > -.4) & (ny > -.75) & (ax > .0) & (clara > .2)
    C[s] = PINTURA * (.90 + .10 * paso(.36, .47, y[s]))[:, None]; M[s, 1], M[s, 2], pinta[s] = RUG, MET, 1

    # --- faros: el contorno sale de la propia textura
    frente = al_borde(ax, y, [(.350, .570), (.372, .612), (.402, .655), (.430, .677), (.462, .692), (.507, .7005), (1.0, .7005), (1.0, .570)])
    costado = al_borde(z, y, [(-1.679, .570), (-1.641, .672), (-1.643, .688), (-1.656, .698), (-1.68, .7005), (-2.2, .7005), (-2.2, .570)])
    cerca = (z < -1.45) & (y > .545) & (y < .735) & (ny > -.6); faro = np.where(cerca, np.minimum(frente, costado), -9)
    fuera = cerca & (faro < -.003) & ((clara > 1.03) | (pieza[q] == 3) & (clara > .5))
    C[fuera] = PINTURA; M[fuera, 1], M[fuera, 2], pinta[fuera] = RUG, MET, 1; E[cerca & (faro < 0)] = 0
    pinta = np.where(faro > -.003, 0, pinta)

    # --- pilotos: rojo abajo; arriba, ámbar y marcha atrás blanca
    atras = al_borde(ax, y, [(.4425, .700), (.455, .800), (.465, .838), (.483, .858), (.5025, .8645), (1.0, .8645), (1.0, .700)])
    lado = al_borde(z, y, [(2.031, .700), (2.039, .770), (2.049, .800), (2.067, .845), (2.082, .859), (2.105, .8645), (2.6, .8645), (2.6, .700)])
    cerca = (z > 1.9) & (y > .66) & (y < .90); piloto = np.where(cerca, np.minimum(atras, lado), -9)
    fuera = cerca & (piloto < -.004) & (pieza[q] == 2) & ((satura > .15) | (clara > .6)); C[fuera] = PINTURA; M[fuera, 1], M[fuera, 2], pinta[fuera] = RUG, MET, 1
    fuera &= (ax < .47) & (y < .836) & (y > .703) | (piloto > -.012) & (y > .72) & (ax < .5); C[fuera] = 29, 31, 32; M[fuera, 1], M[fuera, 2], pinta[fuera] = 157, 0, 0  # el panel negro de la matrícula
    d = piloto > -.004; Y, X = y[d], ax[d]; rojo = Y < .795
    blanco = np.minimum(np.minimum(X - .488, .570 - X), np.minimum(Y - .803, .850 - Y)); foco = np.exp(-((X - .60) / .16) ** 2 - ((Y - .748) / .05) ** 2)
    prisma = 1 - .13 * (np.abs((Y / .0125) % 1 - .5) < .2); K = np.where(rojo[:, None], [168., 9, 12], [214., 92, 16]) * (.80 + .20 * foco)[:, None]
    K = mezcla(K, [205., 206, 202], paso(-.001, .002, blanco)) * prisma[:, None]
    junta = np.minimum(np.abs(Y - .795), np.abs(blanco) + 9 * (blanco < -.004)); K *= (.45 + .55 * paso(.0005, .003, junta))[:, None]
    marco = paso(.001, .005, piloto[d]); K = mezcla(np.full_like(K, 14.), K, marco)
    C[d] = K; M[d, 1], M[d, 2], pinta[d] = 40, 0, 0
    E[cerca] = 0; E[d] = np.array([150., 0, 0]) * (rojo * marco * (.35 + .65 * foco) * prisma)[:, None]

    # --- lo que no va del color del coche: manillas, molduras, triángulo de la puerta trasera y gomas de las ventanillas
    lat = np.abs(nx) > .25; oscuro = lambda s, tono, rug: (C.__setitem__(s, np.array(tono) * np.clip(clara[s] / .45, .6, 1.35)[:, None]), M.__setitem__((s, 1), rug), M.__setitem__((s, 2), 0), pinta.__setitem__(s, 0))
    caja = lambda z0, z1, y0, y1: (ax > .55) & (z > z0) & (z < z1) & (y > y0) & (y < y1)
    oscuro((caja(1.0, 1.16, .772, .835) | caja(.075, .225, .758, .810)) & (clara < .78), (34, 36, 38), 135)
    oscuro(caja(.99, 1.20, .935, 1.17) & lat & (clara < .78), (26, 27, 29), 140)
    eje = np.interp(z, [-.9, 1.0], [.5275, .550]); eje = np.where(z < -1.5, .5275, np.where(z > 1.55, .5745, eje))
    oscuro((np.abs(y - eje) < .009) & (z > -.89) & (z < 1.01) & (ax > .7) & (np.abs(ny) < .95), (40, 42, 44), 140)
    oscuro((np.abs(y - eje) < .014) & ((z > -.89) & (z < 1.01) & (ax > .7) | (z < -1.5) | (z > 1.55)) & (clara < .93) & (piloto < -1) & (faro < -.004) & (np.abs(ny) < .95), (40, 42, 44), 140)

    oscuro((y > .885) & (ax > .3) & (z > -1.0) & (z < 1.75) & (clara < .62), (17, 18, 19), 150)  # gomas de las lunas
    oscuro((z > 1.45) & (z < 1.8) & (y > .93) & (clara < .62) | (z < -.55) & (z > -1.0) & (y > .88) & (clara < .62), (17, 18, 19), 150)
    oscuro((z < -1.8) & (ax < .62) & (y > .395) & (y < .50) & (clara < .80), (15, 16, 17), 150)  # tomas de aire del morro
    oscuro((z < -1.8) & (ax < .36) & (y > .575) & (y < .665) & (clara < .62), (15, 16, 17), 150)

    # --- huecos: pasos de rueda y bajos
    r = np.minimum(np.hypot(z + 1.2225, y - .292), np.hypot(z - 1.3025, y - .292))
    hueco = (pinta < .5) & (clara < .45) & ((r < .40) & (y < .72) & ((np.abs(nx) < .8) | (ax < .74)) | (y < .33))
    M[:, 0] = 255 * np.where(hueco, 0, .5 + .5 * pinta); M[(pinta < .5) & (clara < .6), 2] = 0
    color[q], material[q], luz[q] = C, M, E


def rotulos(im):  # la pegatina de Sanabria es azul: con un filo blanco se lee en cualquier color. EFI, más grande y claro
    im = im.convert('RGBA'); a = np.asarray(im).astype(float)
    x0, y0, x1, y1 = 306, 116, 564, 180; r = Image.fromarray(a[y0:y1, x0:x1].astype('u1')); fondo = distance_transform_edt(np.asarray(r)[..., 3] < 128)
    filo = np.zeros((y1 - y0, x1 - x0, 4), 'u1'); filo[..., :3] = 244; filo[..., 3] = 255 * np.clip(4.2 - fondo, 0, 1); filo = Image.fromarray(filo); filo.alpha_composite(r); im.paste(filo, (x0, y0))
    x0, y0, x1, y1 = 180, 190, 308, 238; e = Image.fromarray(a[y0:y1, x0:x1, 3].astype('u1')); c = e.crop(e.point(lambda v: 255 * (v > 40)).getbbox()); c = c.resize((116, 116 * c.height // c.width), Image.LANCZOS) if 116 * c.height // c.width <= 44 else c.resize((44 * c.width // c.height, 44), Image.LANCZOS)
    c = c.point(lambda v: min(255, v * 255 // max(1, c.getextrema()[1]))); n = Image.new('RGBA', (x1 - x0, y1 - y0), (214, 218, 222, 0)); m = Image.new('L', n.size); m.paste(c, ((n.width - c.width) // 2, (n.height - c.height) // 2)); n.putalpha(m); im.paste(n, (x0, y0))
    return im


if __name__ == '__main__':
    j, trozos = leer(RAIZ / 'modelos/orion_tripo.glb'); vista = [i['bufferView'] for i in j['images']]
    abre = lambda i, modo='RGB', n=N: np.asarray(Image.open(io.BytesIO(trozos[vista[i]])).convert(modo).resize((n, n), Image.BICUBIC)).astype(float).copy()
    pos, nor, pieza = desplegar(j, trozos); color, material, luz = abre(0), abre(1), abre(2); pintar(pos, nor, pieza, color, material, luz)
    lejos, (fy, fx) = distance_transform_edt(pieza == 0, return_indices=True); m = (lejos > 0) & (lejos < 12)  # los bordes de cada pieza del mosaico se estiran hacia fuera, para que no se cuele el vecino
    for t in (color, material, luz): t[m] = t[fy[m], fx[m]]
    def jpeg(t, n, calidad, i): s = io.BytesIO(); Image.fromarray(np.clip(t, 0, 255).astype('u1')).resize((n, n), Image.LANCZOS).save(s, 'JPEG', quality=calidad, subsampling=0, optimize=True); trozos[vista[i]] = s.getvalue()
    jpeg(color, N, 88, 0); jpeg(material, N, 80, 1); jpeg(luz, N // 2, 85, 2)
    s = io.BytesIO(); rotulos(Image.open(io.BytesIO(trozos[vista[4]]))).save(s, 'PNG', optimize=True); trozos[vista[4]] = s.getvalue()
    trozos = rehacer_lejos(j, trozos); vista = [i['bufferView'] for i in j['images']]
    destino = RAIZ / 'public/datos/orion-fotos.glb'; escribir(destino, j, trozos); print(destino.name, destino.stat().st_size // 1024, 'KB', [len(trozos[v]) // 1024 for v in vista])
