# Rueda: neumático 185/60 R14 y tapacubos de ocho ventanas con cuatro tuercas, como el de la foto delantera-34. Se ejecuta desde coche.py. Eje en x, cara buena hacia +x.
def torno(n, perfil, mat, m=72, lisas=30):  # perfil [(x, radio)]
    k = len(perfil); V = [(x, r * math.cos(2 * math.pi * i / m), r * math.sin(2 * math.pi * i / m)) for i in range(m) for x, r in perfil]; F = [(i * k + j, i * k + j + 1, (i + 1) % m * k + j + 1, (i + 1) % m * k + j) for i in range(m) for j in range(k - 1)]; return suelta(n, V, F, mat, lisas)
RN, RL = .288, .1905  # radio del neumático y del tapacubos
def tapacubos(na=144):  # la cara, como un relieve en polares: cuánto sale en cada radio y ángulo
    rs = np.concatenate([np.linspace(0, .080, 13), np.linspace(.080, .186, 30)[1:], [.1885, RL, RL]]); H = np.zeros((len(rs), na)); hueco = np.zeros_like(H, bool); s1 = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    for j in range(na):
        a = 2 * math.pi * j / na; v = (a + math.pi / 8) % (math.pi / 4) - math.pi / 8
        for i, r in enumerate(rs):
            h = .024 - .016 * s1((r - .085) / .105) + .0025 * s1((r - .172) / .008)  # disco algo abombado y el aro de fuera
            if r < .092: h += .010 * s1((.092 - r) / .040)  # cono del centro
            if r < .031: h += .0025 - .002 * (r / .031) ** 2 if r < .0295 else 0
            b = (a + math.pi / 4) % (math.pi / 2) - math.pi / 4; d = math.hypot(r * math.cos(b) - .056, r * math.sin(b)); h -= .010 * s1((.0125 - d) / .005); h += .0105 * s1((.0068 - d) / .003)  # las cuatro tuercas en su hoyo
            t = r * math.sin(v); u = r * math.cos(v); lado = .0335 * min(1, (max(0, u - .108) / .024)) ** .5 if u > .108 else 0; dentro = min(1, max(0, (lado - abs(t)) / .011)) if lado else 0; k = s1(dentro) * s1((.178 - r) / .004); fondo = s1((u - .108) / .040); h -= k * (.010 + .034 * fondo); hueco[i, j] = k > .97 and u > .146 and abs(t) < .024  # ventana: rampa que se hunde hacia el aro
            H[i, j] = h
    H[-1] = -.03; V = [(H[i, j], rs[i] * math.cos(2 * math.pi * j / na), rs[i] * math.sin(2 * math.pi * j / na)) for i in range(1, len(rs)) for j in range(na)] + [(H[0, 0], 0, 0)]; F, G = [], []; c = len(V) - 1
    for i in range(len(rs) - 2):
        for j in range(na): (G if hueco[i + 1:i + 3, [j, (j + 1) % na]].all() else F).append((i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j))
    F += [(j, (j + 1) % na, c) for j in range(na)]; suelta('tapacubos', V, F, 'llanta', 48); suelta('tapacubos_hueco', V, G, 'hueco', 48)
ruedas = bpy.data.collections.new('RUEDA'); bpy.context.scene.collection.children.link(ruedas); T.destino = ruedas
dib = [(-.0755, RN - .004), (-.0745, RN - .001)] + [q for x in (-.050, -.018, .018, .050) for q in ((x - .0045, RN), (x - .0040, RN - .007), (x + .0040, RN - .007), (x + .0045, RN))] + [(.0745, RN - .001), (.0755, RN - .004)]
torno('neumatico', [(-.070, .176), (-.088, .195), (-.0925, .225), (-.090, .256), (-.083, .276)] + dib + [(.083, .276), (.0885, .262), (.0925, .238), (.0935, .225), (.0925, .212), (.0885, .200), (.080, .1935), (.071, .190), (.060, .176)], 'goma', 80, 28)
for k in range(48):  # tacos del hombro
    a = 2 * math.pi * k / 48
    for x in (-.0655, .0655): o = caja('taco', (x, (RN - .0025) * math.cos(a), (RN - .0025) * math.sin(a)), (.026, .0045, .0065), 'hueco', 0, (a, 0, 0))
tapacubos(); 
for o in [o for o in ruedas.objects if o.name.startswith('tapacubos')]: o.data.transform(Matrix.Translation((.066, 0, 0)))
torno('llanta_dentro', [(-.070, .176), (-.070, .165), (.040, .160), (.040, .02)], 'disco', 40); T.destino = coche
VIA_D, VIA_T = .7035, .714
for x, y in ((VIA_D, 1.2625), (-VIA_D, 1.2625), (VIA_T, -1.2625), (-VIA_T, -1.2625)):
    for o in ruedas.objects: q = o.copy(); coche.objects.link(q); q.matrix_world = Matrix.Translation((x, y, .288)) @ (Matrix.Rotation(math.pi, 4, 'Z') if x < 0 else Matrix())
ruedas.hide_render = True
dice('ruedas')
