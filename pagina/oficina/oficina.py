# La oficina completa: doce puestos en el orden en que se hace un video.
#   blender -b -P oficina.py -- <carpeta de trabajo> armar            → deja oficina.blend
#   blender -b oficina.blend -P retratar.py -- …                       → saca las imágenes
import glob, math, os, sys, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from base import *
import muebles as M
from muebles import *
from muebles import T, color
from piezas import *
from base import _malla

PX, PY, ALTO = 3.6, 3.45, 2.55
PUESTOS = [('radar', 0, 0), ('referentes', 1, 0), ('estadisticas', 2, 0), ('direccion', 3, 0),
           ('estilo', 3, 1), ('guiones', 2, 1), ('set', 1, 1), ('edicion', 0, 1),
           ('salida', 0, 2), ('historias', 1, 2), ('linkedin', 2, 2), ('comunidad', 3, 2)]
ANCHO, HONDO = 4 * PX, 3 * PY
PASO = 2.93                       # a qué distancia del fondo de cada puesto pasa la línea
QUIEN = {}


def gente(quien, x=0, y=0, z=0, giro=0, esc=1.):
    with lugar(x, y, z, giro, esc):
        for o in QUIEN[quien]:
            bpy.context.scene.collection.objects.link(o)
            o.matrix_world = PILA[-1] @ o.matrix_basis      # recién traído del archivo, matrix_world todavía no está calculada


def radar():
    with lugar(1.98, -.012, 1.6, 180):       # la pantalla redonda
        torno('aro radar', [(.6, 0), (.66, .0), (.66, .05), (.63, .058), (.6, .05)], T('laton'), rot=giros(-90), n=90, lazo=True)
        torno('vidrio radar', [(0, .03), (.61, .03)], T('pantalla'), rot=giros(-90), n=90)
        M.QUADS['radar'] = [PILA[-1] @ Vector(p) for p in ((.6, .034, .6), (-.6, .034, .6), (-.6, .034, -.6), (.6, .034, -.6))]
    alfombra(2.1, 2.1, '#e6d5cb', (1.05, -1.62, 0), redonda=True, borde='#7a2239')
    with lugar(.98, -1.62, 0, 78):
        mueble(telescopio)
        gente('simon', 0, -.86, esc=1.04)
    with lugar(2.25, -.52, 0, 180):
        mueble(escritorio, 1.75, .62)
    with lugar(2.25, -.52, .74):
        monitor('radar-notas', .56, .34, (-.1, .1, 0), 168)
        periodicos((-.55, -.02, 0), 8)
        taza((.42, -.1, 0), 'ceramicav')
        lampara_mesa((.68, .12, 0), 150)
    with lugar(2.3, -1.2, 0, 24):
        mueble(silla_oficina, 'bucle')
    ficus((.42, -.42, 0), 1.75, 1, 'ceramica', .2)


def referentes():
    with lugar(1.8, -.0, 0, 180):
        listones(3.2, 2.2, .09)
        pantalla('referentes', 2.0, 1.125, (0, .075, 1.5), marco=.014, grueso=.03)
    with lugar(1.8, -.27, 0, 180):
        mueble(comoda, 2.1, .46, .4, 'nogal', 3, 1)
    with lugar(1.8, -.27, .46):
        libros((-.78, .0, 0), ['#4d1120', '#e6cfca', '#8a6a4e'], 80)
        carrete(.14, .03, giros(82, 0, 20), (.84, -.02, .148))
        jarron('ceramica', (.6, .04, 0), .7)
    alfombra(2.6, 1.75, '#521a28', (1.72, -1.62, 0), borde='#e2c3bc')
    with lugar(1.12, -1.78, .016, -24):
        mueble(butaca, 'buclerosa')
        gente('greta')
        with lugar(.0, .37, .635, 0):
            PILA.append(PILA[-1] @ giros(24)); cuaderno((0, 0, 0), 0, '#5c1628'); PILA.pop()
    with lugar(2.5, -1.85, .016, 28):
        mueble(butaca, 'buclerosa')
        cojin('terciopelo', (0, -.1, .62), giros(72), .38)
    with lugar(1.82, -1.3, .016):
        mueble(mesa_baja, .32, .36)
        taza((.08, -.1, .36)); libros((-.1, .08, .36), ['#5c1628', '#efe7dc'], 20)
    lampara_arco((3.12, -.72, 0), 118, 1.78, .8)


def estadisticas():
    with lugar(1.72, -.0, 1.52, 180):
        pantalla('estadisticas', 2.05, 1.2, (0, .06, 0), marco=.03, grueso=.05, m='laton', fondo='papel')
    gente('iris', .62, -.86, 0, -112, 1.0)
    with lugar(2.2, -1.42, 0):
        mueble(escritorio, 1.6, .72)
    with lugar(2.2, -1.42, .74):
        monitor('estadisticas-tabla', .62, .37, (.12, .14, 0), 180)
        teclado((.08, -.17, 0))
        barras((-.52, .1, 0), 180, 1.1)
        taza((.62, -.1, 0))
        lapicero((-.6, -.2, 0), 'ceramica')
    with lugar(2.25, -2.12, 0, 14):
        mueble(silla_oficina, 'terciopelo')
    sansevieria((3.28, -.36, 0), .95, 3, 'ceramicav', .17)


def direccion():
    with lugar(1.62, -.0, 1.52, 180):
        pantalla('direccion', 2.3, 1.24, (0, .06, 0), marco=.03, grueso=.05, m='nogal', fondo='papel')
    alfombra(2.35, 2.35, '#e8d9cd', (1.5, -1.55, 0), redonda=True, borde='#c98f97')
    with lugar(1.5, -1.58, .016):
        mueble(mesa_redonda, .62, .73, 'marmol', 'lacado')
        with lugar(-.12, .84, 0, 186):
            mueble(silla, 'terciopelo'); gente('abril')
        with lugar(-.86, -.28, 0, -72):
            mueble(silla, 'terciopelo')
        with lugar(.72, -.62, 0, 48):
            mueble(silla, 'terciopelo')
        with lugar(0, 0, .73):
            cuaderno((-.1, .32, 0), 184); lapiz((-.3, .3, .0), 30)
            portatil('direccion-pc', (-.44, -.02, 0), 100, 112, .3, .21)
            tulipanes((.2, .0, 0))
            taza((.3, .32, 0), 'ceramicav'); taza((.18, -.36, 0))
            pila_papel((-.06, -.36, 0), 6, .15, .21, giro=70)
    olivo((3.18, -.46, 0), 1.85, 2, 'terracota', .22)


def estilo():
    espejo_pie((.5, -.42, 0), 205)
    with lugar(1.62, -.3, 0, 180):           # el tablero con las frases
        for s in (-1, 1):
            caja('pata tablero', .035, .05, 1.42, T('nogalz'), (s * .74, 0, 0), r=.004)
            caja('pie tablero', .05, .36, .03, T('nogaly'), (s * .74, 0, 0), r=.004)
        caja('marco tablero', 1.5, .03, .92, T('nogal'), (0, 0, .5), r=.005)
        pantalla('estilo', 1.42, .84, (0, .024, .96), marco=.001, grueso=.004, m='lino', fondo='papel')
    with lugar(1.3, -1.72, 0, 180):
        mueble(escritorio, 1.3, .64)
        with lugar(0, -.63, 0):
            mueble(silla, 'buclerosa', .465); gente('olmo')
        with lugar(0, 0, .74):
            cuaderno((0, -.16, 0), 0); lampara_mesa((-.5, .1, 0), -160, 'ceramica'); lapicero((.5, .12, 0)); taza((.42, -.14, 0), 'ceramicav')
            libros((-.26, .16, 0), ['#efe7dc', '#6f2235', '#d8c4ae'], 90)
    pampas((.42, -1.35, 0), 1.15, 4, 'ceramica', 13)


def guiones():
    with lugar(.24, -1.12, 0, -90):
        mueble(estante, 1.75, 1.18, .32, 3, 3, 'nogal', 4)
    with lugar(.24, -.62, 1.18): sansevieria((0, 0, 0), .42, 5, 'ceramica', .09)
    with lugar(.24, -1.5, 1.18): libros((0, 0, 0), ['#4d1120', '#efe7dc', '#c39298', '#2f2427'], 90)
    alfombra(2.5, 1.7, '#ead9cc', (2.0, -1.4, 0), borde='#7a2239')
    with lugar(2.02, -1.68, .016, 172):
        mueble(escritorio, 1.75, .76)
        with lugar(.0, -.6, 0):
            mueble(silla_oficina, 'terciopelo'); gente('tomas', esc=1.02)
        with lugar(0, 0, .74):
            maquina((0, -.05, 0))
            pila_papel((.44, .0, 0), 26, semilla=2, giro=-4); pila_papel((-.42, -.06, 0), 5, semilla=8, giro=6)
            lampara_mesa((-.66, .16, 0), -150); taza((.7, -.16, 0))
    with lugar(3.05, -.5, 0): mueble(pouf, .25, .4, 'buclerosa')


def set_():
    with lugar(.14, -1.32, 0, -90):
        telon(2.1, 1.95, 1.75)
    with lugar(1.0, -1.3, .004, -84):
        mueble(taburete, .66); gente('tu')
    aro_luz((2.62, -1.52, 0), 88, 1.36)
    softbox((1.75, -.38, 0), (1.05, -1.3, 1.05), 1.78)
    with lugar(3.12, -.62, 0, 180):
        mueble(comoda, .78, .56, .4, 'nogal', 1, 2)
        with lugar(0, 0, .56): claqueta((.12, 0, 0), giros(0, 0, 14)); taza((-.24, .06, 0), 'ceramicav')


def edicion():
    with lugar(.0, -1.32, 0, -90):           # tres cuadros sobre el puesto
        for i, (x, w, h) in enumerate(((-.78, .52, .68), (.0, .62, .82), (.78, .52, .68))):
            with lugar(x, .0, 2.0 - h / 2): cuadro(w, h, i)
    alfombra(1.9, 2.4, '#521a28', (1.3, -1.36, 0), borde='#e2c3bc')
    with lugar(.56, -1.36, 0, 90):
        mueble(escritorio, 2.25, .78)
        with lugar(0, 0, .74):
            monitor('edicion-video', .74, .42, (-.4, .14, 0), 174); monitor('edicion-linea', .74, .42, (.4, .14, 0), 186)
            parlante((-.96, .14, 0), 200, .3); parlante((.96, .14, 0), 160, .3)
            teclado((-.02, -.2, 0)); taza((-.56, -.2, 0)); lapicero((.62, -.16, 0))
    with lugar(1.3, -1.36, .016, 90):
        mueble(silla_oficina, 'bucle'); gente('vera')
    olivo((.5, -.36, 0), 1.45, 12, 'ceramica', .17)


def salida():
    with lugar(.0, -1.55, 1.62, -90): visto(.4)
    alfombra(2.0, 2.0, '#e8d9cd', (2.35, -1.12, 0), redonda=True, borde='#c98f97')
    with lugar(2.2, -1.3, 0, 206):
        mueble(mostrador)
        with lugar(.02, -.98, 0, 0): mueble(silla_alta)
        with lugar(0, 0, 1.015):
            bandeja((-.38, -.02, 0), 26, 14); sello((.0, .06, 0), 1.25); lampara_mesa((.62, -.32, 0), -60, 'ceramica'); lapiz((-.1, -.02, 0), 40)
            with lugar(.36, .02, 0, 0):
                caja('atril', .2, .05, .02, T('laton'), r=.004); pantalla('salida', .3, .2, (0, -.01, .125), giros(-14), marco=.008, grueso=.012, m='laton')


def silla_alta():
    """Tu silla: terciopelo vinotinto y laton."""
    mt, z = T('terciopelo'), .7

    def f(p):
        r = np.sqrt(p[:, 0] ** 2 + p[:, 1] ** 2)
        alto = z + .34 - .2 * np.clip((p[:, 1] + .1) / .3, 0, 1)
        d = np.maximum(np.maximum(np.abs(r - .235) - .022, p[:, 1] - .12), np.maximum(p[:, 2] - alto, z - .1 - p[:, 2])) - .016
        return une(d + .003 * np.abs(np.sin(np.arctan2(p[:, 0], -p[:, 1]) * 10)), np.maximum(r - .2, np.abs(p[:, 2] - z + .03) - .025) - .025, .015)
    blanda('silla alta', f, (-.3, -.3, z - .15), (.3, .3, z + .4), .0085, mt, afina=2)
    for a in (45, 135, 225, 315):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        tubo('pata alta', [(.13 * c, .13 * s, z - .08), (.23 * c, .23 * s, .005)], .012, T('laton'), suave=False)
    tubo('reposapies', [(.19 * math.cos(math.radians(a)), .19 * math.sin(math.radians(a)), .28) for a in range(0, 360, 24)], .008, T('laton'), cerrado=True)


def historias():
    for x, y, g, n, b in ((.62, -.5, 172, 'historias-1', .16), (1.36, -.36, 180, 'historias-2', .3), (2.1, -.5, 188, 'historias-3', .16)):
        with lugar(x, y, 0, g): totem(n, .58, 1.03, b)
    alfombra(2.0, 2.0, '#e2b9b4', (1.62, -1.72, 0), redonda=True, borde='#f0e4da')
    with lugar(1.5, -1.66, .016, 206):
        mueble(pouf, .27, .43, 'terciopelo'); gente('luna')
        celular('luna', (0, .37, .97), giros(-22, 0, 180))
    with lugar(2.36, -1.62, .016): mueble(pouf, .23, .34, 'buclerosa')
    ficus((3.2, -.48, 0), 1.45, 7, 'ceramicav', .18)


def linkedin():
    with lugar(1.55, -.3, 0, 180):
        for s in (-1, 1):
            caja('pata panel', .035, .05, 1.5, T('nogalz'), (s * .98, 0, 0), r=.004); caja('pie panel', .05, .36, .03, T('nogaly'), (s * .98, 0, 0), r=.004)
        caja('marco panel', 1.98, .03, .96, T('nogal'), (0, 0, .54), r=.005)
        pantalla('linkedin', 1.9, .88, (0, .024, 1.02), marco=.001, grueso=.004, m='lino', fondo='lino')
    with lugar(1.95, -1.72, 0, 186):
        mueble(escritorio, 1.65, .72)
        with lugar(0, -.62, 0): mueble(silla_oficina, 'bucle'); gente('julia')
        with lugar(0, 0, .74):
            portatil('linkedin-pc', (0, -.05, 0), 0); taza((.36, -.12, 0), 'ceramicav'); megafono((-.5, .08, .1), giros(8, 0, -150), .8); calendario((.6, .14, 0), 180 + 170, .9)
            cil('apoyo megafono', .05, .03, T('laton'), (-.5, .09, 0))
    sansevieria((3.2, -.42, 0), .85, 11, 'ceramica', .15)


def comunidad():
    alfombra(2.9, 2.0, '#ead9cc', (1.75, -1.5, 0), borde='#7a2239')
    with lugar(1.72, -.52, .016, 180):
        mueble(sofa, 'terciopelo', 1.35, 58)
        with lugar(-.5, .34, 0, -26):
            gente('pipe'); portatil('comunidad-pc', (0, .42, .655), 0, 116, .3, .21)
        cojin('buclerosa', (.62, .2, .69), giros(66, 0, 28), .4); cojin('lino', (.18, .02, .7), giros(68, 0, 6), .42)
    with lugar(1.62, -1.72, .016):
        mueble(mesa_baja, .42, .33)
        libros((-.12, .06, .33), ['#efe7dc', '#5c1628', '#c39298'], 15); taza((.16, -.12, .33), 'ceramicav')
    lampara_pie((.36, -.42, 0), 1.55)
    pampas((3.22, -.52, 0), 1.3, 15, 'ceramicav', 15)


HACER = dict(radar=radar, referentes=referentes, estadisticas=estadisticas, direccion=direccion, estilo=estilo, guiones=guiones, set=set_, edicion=edicion, salida=salida, historias=historias, linkedin=linkedin, comunidad=comunidad)


def camino():
    """La línea del piso, por el centro de cada pasillo, con las esquinas redondeadas."""
    y = lambda f: -(f * PY + PASO)
    p = [(.75, y(0)), (3 * PX + 3.02, y(0)), (3 * PX + 3.02, y(1)), (.55, y(1)), (.55, y(2)), (3 * PX + 2.0, y(2))]
    r, s = .42, []
    for i, q in enumerate(p):
        if i in (0, len(p) - 1):
            s.append(q); continue
        a, b = Vector(p[i - 1]) - Vector(q), Vector(p[i + 1]) - Vector(q)
        a, b = Vector(q) + a.normalized() * r, Vector(q) + b.normalized() * r
        s += [tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * Vector(q) + t * t * b) for t in np.linspace(0, 1, 9)]
    return s


def cinta(pts, ancho, z, mat, alto=.004):
    v = []
    for i, p in enumerate(pts):
        a, b = Vector(pts[max(0, i - 1)]), Vector(pts[min(len(pts) - 1, i + 1)])
        t = (b - a).normalized()
        n = Vector((-t.y, t.x)) * ancho / 2
        v += [(p[0] + n.x, p[1] + n.y, z), (p[0] - n.x, p[1] - n.y, z)]
    pon('linea', _malla('linea', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pts) - 1)]), mat, suave=False)


def obra():
    b = .3                                                                              # la base, como una maqueta
    placa('base', [(x + ANCHO / 2, y - HONDO / 2) for x, y in redondeado(ANCHO + .28 + 2 * b, HONDO + .28 + 2 * b, .22, 14)], .2, T('corte'), (0, 0, -.235), r=.012, seg=3)
    placa('zocalo base', [(x + ANCHO / 2, y - HONDO / 2) for x, y in redondeado(ANCHO + .28 + 2 * b - .02, HONDO + .28 + 2 * b - .02, .21, 14)], .022, T('yeso'), (0, 0, -.034), r=.006, seg=3)
    espiga(0, -HONDO, ANCHO, 0)
    with lugar(0, 0, 0, 180): PILA.append(PILA[-1] @ Matrix.Translation((-ANCHO, 0, 0))); muro(ANCHO, ALTO); PILA.pop()
    v = [(.75, 2.45), (2 * PY + .95, 2 * PY + 2.15 + .0)]
    huecos = [(.62, 2.42, .72, 2.22), (PY * 2 + .22, PY * 2 + 1.02, .72, 2.22), (PY * 2 + 2.1, PY * 2 + 3.1, .72, 2.22)]
    with lugar(0, 0, 0, -90):
        muro(HONDO, ALTO, huecos)
        for a, c, z0, z1 in huecos:
            with lugar((a + c) / 2, -.07, z0): mueble(ventana, round(c - a, 3), z1 - z0, 3 if c - a > 1.2 else 2)
    caja('esquina', .14, .14, ALTO, T('yeso'), (-.07, .07, 0), r=.0015, seg=1); caja('corte', .14, .14, .014, T('corte'), (-.07, .07, ALTO), r=.002, seg=1)
    for f in (1, 2):
        murito(0 if f == 1 else 1.2, -f * PY, 3 * PX + 2.4 if f == 1 else ANCHO, -f * PY)
    for c in (1, 2, 3):
        for f in range(3):
            murito(c * PX, -f * PY - (.05 if f else 0), c * PX, -f * PY - 2.32)
    p = camino()
    cinta(p, .105, .0012, T('laton')); cinta(p, .082, .0018, material('linea', '#58101f', rug=.35, barniz=.3))
    for q in (p[0], p[-1]):
        cil('punta linea', .1, .004, T('laton'), (*q, 0), canto=.001); cil('punta linea', .078, .0052, material('linea', '#58101f'), (*q, 0), canto=.001)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    reg = open(os.path.join(a[0], 'armar.log'), 'w', encoding='utf8', buffering=1); sys.stdout = sys.stderr = reg
    try:
        import json
        t0 = time.time()
        for o in list(D.objects): D.objects.remove(o, do_unlink=True)
        for f in glob.glob(os.path.join(a[0], 'g*.blend')):
            with bpy.data.libraries.load(f) as (de, a_):
                a_.collections = [c for c in de.collections if c.startswith('p-')]
            for c in a_.collections: QUIEN[c.name[2:].split('.')[0]] = list(c.objects)
        obra()
        for n, c, f in PUESTOS:
            antes = set(o.name for o in bpy.context.scene.objects); t = time.time()
            with lugar(c * PX, -f * PY): HACER[n]()
            k = D.collections.new('s-' + n); bpy.context.scene.collection.children.link(k)
            for o in list(bpy.context.scene.collection.objects):
                if o.name not in antes: k.objects.link(o); bpy.context.scene.collection.objects.unlink(o)
            print(n, round(time.time() - t, 1), 's', len(k.objects), 'objetos')
        datos = dict(quads={k: [list(p) for p in v] for k, v in M.QUADS.items()}, luces=[[list(l[0]), l[1], list(l[2]) if len(l) > 2 else None] for l in M.LUCES], camino=camino(), px=PX, py=PY, puestos=PUESTOS)
        json.dump(datos, open(os.path.join(a[0], 'oficina.json'), 'w'))
        for s in list(D.scenes):
            if s != bpy.context.scene: D.scenes.remove(s)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(a[0], 'oficina.blend'), compress=False)
        print('armada en', round(time.time() - t0, 1), 's;', len(bpy.context.scene.objects), 'objetos;', sum(len(m.polygons) for m in D.meshes), 'caras')
    except Exception:
        traceback.print_exc()
    print('FIN'); reg.close()
