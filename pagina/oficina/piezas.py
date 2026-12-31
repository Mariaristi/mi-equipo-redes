# Lo que hace distinto a cada puesto: el telescopio, la máquina de escribir, el telón del set, el sello…
import math
import bpy
import numpy as np
from mathutils import Matrix, Vector
from base import *
from base import _malla, _nodo
from muebles import *
from muebles import T, color, tripode

_HECHOS = {}


def mueble(fn, *a, **k):
    """Hace un mueble una sola vez y después reparte copias que comparten la malla."""
    llave = (fn.__name__, repr(a), repr(k))
    if llave in _HECHOS:
        for o, m in _HECHOS[llave]:
            n = o.copy()
            bpy.context.scene.collection.objects.link(n)
            n.matrix_world = PILA[-1] @ m
        return
    antes = set(o.name for o in D.objects)
    PILA.append(Matrix.Identity(4)); fn(*a, **k); PILA.pop()
    nuevos = [o for o in D.objects if o.name not in antes]
    _HECHOS[llave] = [(o, o.matrix_world.copy()) for o in nuevos]
    for o, m in _HECHOS[llave]:
        o.matrix_world = PILA[-1] @ m


def silueta(nombre, lazos, alto, mat, pos=(0, 0, 0), rot=None, bisel=.002):
    """Una figura plana con huecos: el primer lazo es el borde, los demás son agujeros."""
    c = D.curves.new(nombre, 'CURVE')
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.bevel_resolution = '2D', 'BOTH', max(alto / 2 - bisel, .0002), bisel, 2
    for l in lazos:
        s = c.splines.new('POLY')
        s.points.add(len(l) - 1)
        for q, p in zip(s.points, l):
            q.co = (p[0], p[1], 0, 1)
        s.use_cyclic_u = True
    c.materials.append(T(mat) if isinstance(mat, str) else mat)
    return pon(nombre, c, None, pos, rot, suave=False)


def circulo(r, cx=0, cy=0, n=48):
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


# ————— Los oficios —————
def telescopio(alto=1.7, incl=18):
    """Quien mira se para en -Y."""
    for k in range(3):
        a = math.radians(120 * k + 90)
        tubo('pata', [(.03 * math.cos(a), .03 * math.sin(a), alto - .1), (.42 * math.cos(a), .42 * math.sin(a), .012)], .015, T('nogalz'), suave=False)
        cil('punta', .017, .06, T('laton'), (.42 * math.cos(a), .42 * math.sin(a), 0), n=16)
    tubo('aro patas', [(.2 * math.cos(math.radians(a)), .2 * math.sin(math.radians(a)), alto * .5) for a in range(0, 360, 30)], .005, T('laton'), cerrado=True)
    cil('cabeza', .045, .1, T('laton'), (0, 0, alto - .14))
    with lugar(0, 0, alto):
        PILA.append(PILA[-1] @ giros(incl - 90))
        torno('ocular', [(0, -.44), (.02, -.44), (.023, -.43), (.023, -.37), (.017, -.36), (.017, -.3)], T('laton'))
        torno('tubo atras', [(.032, -.31), (.034, -.3), (.034, .02)], T('lacado'))
        torno('anillo', [(.036, -.02), (.044, -.015), (.044, .03), (.036, .035)], T('laton'))
        torno('tubo adelante', [(.043, .02), (.043, .5)], T('lacado'))
        torno('boca', [(.043, .46), (.052, .465), (.052, .56), (.047, .56), (.045, .5), (0, .5)], T('laton'))
        torno('buscador', [(0, -.2), (.011, -.2), (.013, -.19), (.013, .02), (.016, .03), (.016, .06), (0, .06)], T('laton'), (0, -.066, 0), n=24)
        PILA.pop()


def maquina(pos, giro=0):
    """Máquina de escribir. Quien escribe está en -Y."""
    v, l = T('lacado'), T('laton')
    with lugar(pos[0], pos[1], pos[2], giro):
        placa('base maquina', redondeado(.36, .34, .045), .05, v, (0, 0, .012), r=.012, seg=3)
        blanda('cubierta', lambda p: np.maximum(une(bloque(p, V(0, .07, .09), V(.165, .095, .06), .035), bloque(p, V(0, .01, .06), V(.165, .15, .03), .02), .03), -(bloque(p, V(0, -.005, .15), V(.1, .05, .06), .02))), (-.18, -.18, 0), (.18, .18, .17), .0055, v, afina=2)
        for f in range(4):
            for c in range(10 - (f == 0) * 3):
                x, y, z = (c - (9 - (f == 0) * 3) / 2) * .029 + (f % 2) * .007, -.145 + f * .029, .062 + f * .013
                cil('tecla', .0105, .007, T('marfil') if (c + f * 3) % 11 else l, (x, y, z), giros(12), n=20, canto=.002)
                tubo('varilla', [(x, y, z), (x, y + .02, z - .025)], .0018, l, suave=False)
        cil('rodillo', .021, .39, T('negro'), (-.195, .105, .163), giros(0, 90), n=32)
        for s in (-1, 1):
            cil('perilla', .024, .022, l, (s * .2 - (.022 if s < 0 else 0), .105, .163), giros(0, 90), n=28)
        tubo('palanca', [(-.19, .1, .165), (-.22, .06, .18), (-.225, .02, .185)], .0035, l)
        v2 = [(-.105, .085 + .02 * math.sin(k / 9 * 1.4), .15 + .03 * k) for k in range(8)]
        pon('papel maquina', _malla('pm', v2 + [(-x, y, z) for x, y, z in v2], [(i, i + 1, i + 9, i + 8) for i in range(7)]), T('papel'), grosor=.0008)


def carrete(r=.18, z=.03, rot=None, pos=(0, 0, 0)):
    PILA.append(PILA[-1] @ Matrix.Translation(pos) @ (rot or Matrix.Identity(4)))
    h = [circulo(r, n=72), circulo(r * .07)] + [circulo(r * .24, r * .56 * math.cos(math.radians(72 * k + 18)), r * .56 * math.sin(math.radians(72 * k + 18))) for k in range(5)]
    for s in (-1, 1):
        silueta('cara carrete', h, .006, 'laton', (0, 0, s * z / 2))
    torno('pelicula', [(r * .3, -z / 2 + .004), (r * .86, -z / 2 + .004), (r * .86, z / 2 - .004), (r * .3, z / 2 - .004)], material('pelicula', '#3a1119', rug=.25, barniz=.4), n=72)
    cil('eje', r * .2, z + .012, T('lacado'), (0, 0, -z / 2 - .006))
    PILA.pop()


def claqueta(pos=(0, 0, 0), rot=None, abre=16, w=.3, h=.2):
    PILA.append(PILA[-1] @ Matrix.Translation(pos) @ (rot or Matrix.Identity(4)))
    caja('pizarra', w, .014, h, T('corte'), r=.006)
    for k in range(3):
        caja('renglon', w * .82, .001, .003, T('papel'), (0, .0076, h * (.24 + .22 * k)), r=.0004, seg=1)
    caja('columna', .003, .001, h * .3, T('papel'), (0, .0076, h * .02), r=.0004, seg=1)
    for z0, g in ((h + .002, 0), (h + .034, abre)):
        PILA.append(PILA[-1] @ Matrix.Translation((w / 2 - .012, 0, z0)) @ giros(0, g))
        caja('liston', w, .016, .03, T('papel'), (-w / 2 + .012, 0, 0), r=.004)
        for k in range(5):
            x = -w + .035 + k * .06
            pon('raya', _malla('ry', [(x, .0084, .001), (x + .03, .0084, .001), (x + .015, .0084, .029), (x - .015, .0084, .029)], [(3, 2, 1, 0)]), T('corte'), suave=False)
        PILA.pop()
    cil('bisagra', .012, .02, T('laton'), (w / 2 - .018, .01, h + .018), giros(90), n=24)
    PILA.pop()


def megafono(pos=(0, 0, 0), rot=None, e=1.):
    """Habla hacia +Y."""
    PILA.append(PILA[-1] @ Matrix.Translation(pos) @ (rot or Matrix.Identity(4)) @ Matrix.Scale(e, 4) @ giros(-90))
    torno('bocina', [(.028, -.02), (.03, .02), (.045, .1), (.082, .2), (.125, .262)], T('lacado'), grosor=.005)
    torno('borde', [(.123, .256), (.135, .258), (.137, .268), (.128, .275), (.12, .268)], T('laton'), lazo=True)
    torno('cuerpo mega', [(0, -.13), (.04, -.13), (.046, -.12), (.046, -.02), (.034, -.008), (.03, .0)], T('marfil'))
    torno('tapa mega', [(0, -.15), (.03, -.15), (.041, -.142), (.041, -.128)], T('laton'))
    PILA.pop()
    PILA.append(PILA[-1] @ Matrix.Translation(pos) @ (rot or Matrix.Identity(4)) @ Matrix.Scale(e, 4))
    blanda('mango', lambda p: cono(p, V(0, -.075, -.03), V(0, -.1, -.15), .017, .0155), (-.03, -.13, -.18), (.03, -.04, 0), .004, T('nogal'))
    PILA.pop()


def sello(pos=(0, 0, 0), e=1.):
    with lugar(pos[0], pos[1], pos[2], 0, e):
        torno('goma', [(0, 0), (.044, 0), (.046, .004), (.046, .01)], T('corte'))
        torno('base sello', [(.046, .008), (.05, .011), (.05, .024), (.044, .029), (.02, .033), (0, .033)], T('laton'))
        torno('mango sello', [(.016, .03), (.013, .045), (.012, .06), (.019, .078), (.026, .095), (.025, .112), (.015, .124), (0, .127)], T('nogalz'), sub=1)


def bandeja(pos, giro=0, n=10, semilla=3):
    with lugar(pos[0], pos[1], pos[2], giro):
        placa('bandeja', redondeado(.27, .36, .02), .008, T('nogaly'), r=.003)
        tubo('borde bandeja', [(x, y, .03) for x, y in redondeado(.265, .355, .02)], .004, T('laton'), suave=False, cerrado=True)
        for x in (-1, 1):
            for y in (-1, 1):
                cil('poste', .003, .026, T('laton'), (x * .125, y * .17, .005), n=10)
        if n:
            pila_papel((0, 0, .009), n, semilla=semilla)


def calendario(pos, giro=0, e=1.):
    """Calendario de mesa. Mira hacia +Y."""
    with lugar(pos[0], pos[1], pos[2], giro, e):
        for s in (1, -1):
            PILA.append(PILA[-1] @ Matrix.Translation((0, s * .045, 0)) @ giros(s * 16))
            caja('cara calendario', .22, .004, .17, T('lacado'), r=.002)
            if s > 0:
                caja('hojas calendario', .2, .006, .148, T('papel'), (0, .004, .008), r=.001, seg=1)
                caja('mes', .2, .001, .03, T('lacado'), (0, .0078, .126), r=.0004, seg=1)
                for f in range(4):
                    for c in range(7):
                        caja('dia', .018, .001, .016, T('laton') if (f * 7 + c) == 9 else T('lacado') if (f * 7 + c) in (12, 17, 23) else color('dia', PALO, rug=.8), (.081 - c * .027, .0078, .098 - f * .026), r=.0004, seg=1)
            PILA.pop()
        for k in range(9):
            tubo('argolla', [(-.088 + k * .022, .008 * math.cos(a), .163 + .009 * math.sin(a)) for a in np.linspace(0, 6.28, 11)[:-1]], .0014, T('laton'), cerrado=True)


def burbuja(w, h, mat, pos=(0, 0, 0), rot=None, cola=-1, puntos=False, g=.05):
    PILA.append(PILA[-1] @ Matrix.Translation(pos) @ (rot or Matrix.Identity(4)))

    def f(p):
        d = bloque(p, V(0, 0, h / 2), V(w / 2, g / 2, h / 2), min(g / 2, h / 2) * .98)
        q = np.abs(p[:, 1]) - g / 2 * .55
        x, z = p[:, 0] - cola * w * .26, p[:, 2]
        c = np.maximum(np.maximum(np.abs(x + cola * .012) - (z + h * .24) * .42, z - h * .4), q)
        return une(d, c, .012)
    blanda('burbuja', f, (-w / 2, -g / 2, -h * .3), (w / 2, g / 2, h), .0055, T(mat) if isinstance(mat, str) else mat, afina=4)
    if puntos:
        for k in (-1, 0, 1):
            bola('punto', h * .085, T('laton'), (k * w * .2, g / 2 - .002, h * .5), (1, .6, 1))
    PILA.pop()


def barras(pos=(0, 0, 0), giro=0, e=1.):
    with lugar(pos[0], pos[1], pos[2], giro, e):
        placa('peana', redondeado(.34, .12, .012), .016, T('nogal'))
        for k, (h, m) in enumerate(((.07, 'marmol'), (.12, 'buclerosa'), (.1, 'laton'), (.2, 'lacado'))):
            caja('barra', .058, .07, h, T(m), (-.117 + k * .078, 0, .016), r=.005)


def pouf(r=.27, h=.42, m='terciopelo'):
    mt = T(m)

    def f(p):
        q = np.sqrt(p[:, 0] ** 2 + p[:, 1] ** 2)
        a = np.arctan2(p[:, 1], p[:, 0])
        d = np.stack([q - r + .045, np.abs(p[:, 2] - h / 2 - .015) - h / 2 + .06], 1)
        return np.sqrt((np.maximum(d, 0) ** 2).sum(1)) + np.minimum(d.max(1), 0) - .045 + .005 * np.abs(np.sin(a * 12)) * (p[:, 2] < h * .82)
    blanda('pouf', f, (-r, -r, 0), (r, r, h + .02), .009, mt, afina=2)
    cil('zocalo pouf', r * .84, .03, T('laton'))


def espejo_pie(pos, giro=0, w=.62, h=1.62):
    n = 24
    a = [(w / 2 * math.cos(math.pi * i / n), h - w / 2 + w / 2 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    p = [(-w / 2, 0.0)] + [(w / 2, 0.0)] + a
    with lugar(pos[0], pos[1], pos[2], giro):
        PILA.append(PILA[-1] @ giros(4))
        silueta('luna', [[(-x, y) for x, y in p][::-1]], .012, 'espejo', (0, 0, .02), giros(90), bisel=.001)
        tubo('marco espejo', [(x, 0, y + .02) for x, y in p], .016, T('laton'), suave=False, cerrado=True)
        silueta('respaldo', [[(-x * .99, y * .995) for x, y in p][::-1]], .012, 'nogalz', (0, -.014, .02), giros(90), bisel=.001)
        PILA.pop()
        tubo('pata espejo', [(0, -.06, h * .62), (0, -.42, .01)], .012, T('laton'), suave=False)


def totem(nombre, w=.6, h=1.07, base=.2, m='negro'):
    """Una pantalla vertical, como una historia de tamaño real. Mira hacia +Y."""
    placa('pie totem', redondeado(w * .8, .3, .03), .022, T('laton'))
    for s in (-1, 1):
        cil('barra totem', .014, base + .1, T('laton'), (s * w * .28, -.02, .01), n=20)
    pantalla(nombre, w, h, (0, 0, base + h / 2), marco=.022, grueso=.045, m=m)


def listones(w, h, z=0, paso=.062, ancho=.036):
    caja('fondo listones', w, .012, h, T('corte'), (0, .006, z), r=.002)
    for i in range(int(w / paso)):
        caja('liston pared', ancho, .03, h, T('nogalz'), (-w / 2 + paso * (i + .5), .026, z), r=.003, seg=1)


def ventana(w, h, cols=3, filas=2, g=.16):
    """El hueco ya está en el muro. Va centrada, apoyada en z = 0, y mira hacia +Y."""
    f = T('lacado')
    for x in np.linspace(-w / 2, w / 2, cols + 1):
        k = .05 if abs(abs(x) - w / 2) < 1e-6 else .028
        caja('parante', k, .06, h, f, (min(max(x, -w / 2 + k / 2), w / 2 - k / 2), 0, 0), r=.004)
    for z in np.linspace(0, h, filas + 1):
        k = .05 if z in (0, h) else .028
        caja('travesano', w, .06, k, f, (0, 0, min(max(z - k / 2, 0), h - k)), r=.004)
    pon('cielo', _malla('vd', [(-w / 2, -.03, 0), (w / 2, -.03, 0), (w / 2, -.03, h), (-w / 2, -.03, h)], [(3, 2, 1, 0)]), cielo(), suave=False)
    tubo('riel', [(-w / 2 - .3, .2, h + .13), (w / 2 + .3, .2, h + .13)], .012, T('laton'), suave=False)
    for s in (-1, 1):
        cortina(s * (w / 2 + .1), .34, h + .75, .2, -.62)
    caja('alfeizar', w + .12, g + .1, .035, T('marmol'), (0, .06, -.035), r=.006)


def cielo():
    """Lo que se ve por la ventana: un cielo claro, sin reflejos."""
    if 'cielo ventana' in MATS:
        return MATS['cielo ventana']
    m = D.materials.new('cielo ventana'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    co, se, ra, em, su = (nt.nodes.new(x) for x in ('ShaderNodeTexCoord', 'ShaderNodeSeparateXYZ', 'ShaderNodeValToRGB', 'ShaderNodeEmission', 'ShaderNodeOutputMaterial'))
    ra.color_ramp.elements[0].color, ra.color_ramp.elements[1].color = hx('#f3d9cf'), hx('#fbf1ea')
    ra.color_ramp.elements[1].position = .9
    nt.links.new(co.outputs['Object'], se.inputs[0]); nt.links.new(se.outputs['Z'], ra.inputs[0]); nt.links.new(ra.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], su.inputs[0])
    em.inputs[1].default_value = 1.15
    MATS['cielo ventana'] = m
    return m


def cortina(x, w, h, y, z):
    """Lino recogido a un lado de la ventana."""
    n, v = 64, []
    for i in range(n + 1):
        t = i / n
        o = .034 * math.sin(t * math.pi * 11) + .008 * math.sin(t * 31 + x)
        v += [(x + (t - .5) * w, y + o * .8, z), (x + (t - .5) * w * .93, y + o * .62, z + h)]
    pon('cortina', _malla('cortina', v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]), material('cortina', '#efe2d6', rug=.95, trans=.12, grano=.2, fino=300), grosor=.004)


def telon(w=2.1, alto=1.95, sale=1.55, m='#dcb2ad'):
    """El papel del set: baja por detrás y se curva hacia el piso. Mira hacia +Y."""
    r, pts = .42, []
    pts += [(0, alto - .06 - i * (alto - .06 - r) / 8) for i in range(9)]
    pts += [(r - r * math.cos(a), r - r * math.sin(a)) for a in np.linspace(0, math.pi / 2, 14)[1:]]
    pts += [(r + (sale - r) * i / 6, .0) for i in range(1, 7)]
    v = [(x, y, z + .004) for y, z in pts for x in (-w / 2, w / 2)]
    pon('telon', _malla('telon', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pts) - 1)]), material(f'telon {m}', m, rug=.9, mancha=.012), grosor=.003)
    cil('rollo', .042, w + .12, material(f'telon {m}', m), (-w / 2 - .06, -.005, alto - .03), giros(0, 90))
    for s in (-1, 1):
        x = s * (w / 2 + .1)
        cil('poste telon', .015, alto + .03, T('negro'), (x, -.005, 0), n=20)
        cil('perno', .03, .05, T('laton'), (x - .025, -.005, alto - .03), giros(0, 90), n=24)
        for a in (0, 120, 240):
            tubo('pie telon', [(x, -.005, .3), (x + .24 * math.cos(math.radians(a + 90)), .24 * math.sin(math.radians(a + 90)), .01)], .009, T('negro'), suave=False)


def visto(r=.4):
    """El visto bueno, en la pared. Mira hacia +Y."""
    torno('disco', [(0, 0), (r - .012, 0), (r, .012), (r, .024), (r - .012, .034), (0, .034)], T('lacado'), (0, 0, 0), giros(-90), n=80)
    torno('aro disco', [(r, .0), (r + .022, .004), (r + .022, .034), (r, .04)], T('laton'), (0, 0, 0), giros(-90), n=80, lazo=True)
    tubo('chulo', [(r * .42, .05, .0), (r * .1, .05, -r * .3), (-r * .46, .05, r * .34)], .024, T('laton'), suave=False)


def cuadro(w, h, i=0):
    """Un cuadro con formas de papel recortado. Mira hacia +Y."""
    caja('marco cuadro', w, .022, h, T('nogalz'), (0, .011, 0), r=.003)
    caja('paspartu', w - .04, .004, h - .04, T('papel'), (0, .0225, .02), r=.001)
    F = [[('#5b1628', .28, 0, .36), ('#d9a9a6', .2, -.12, .62)], [('#c39a5d', .16, .1, .66), ('#5b1628', .3, 0, .3)], [('#d9a9a6', .3, 0, .4), ('#3a1119', .14, .1, .6)], [('#5b1628', .22, -.1, .4), ('#c98d95', .22, .12, .5)]][i % 4]
    for k, (c, r, x, z) in enumerate(F):
        cil('forma', r * w, .002 + k * .0012, color(f'recorte {c}', c, rug=.85), (x * w, .0245, z * h), giros(-90), canto=.0003)


def tulipanes(pos, n=11, m='ceramica', semilla=6, tono=('#8a2f45', '#d49aa1', '#efe1d8')):
    a = random.Random(semilla)
    hm = _hoja_larga()
    with lugar(*pos):
        torno('florero', [(.045, 0), (.062, .02), (.066, .08), (.05, .15), (.042, .19), (.05, .215), (.044, .213), (.036, .19)], T(m), n=48, sub=1)
        for i in range(n):
            g, s, h = math.radians(360 * i / n + a.uniform(-20, 20)), a.uniform(.02, .14), a.uniform(.34, .47)
            f = Vector((math.cos(g) * s, math.sin(g) * s, h))
            tubo('tallo', [(0, 0, .15), (f.x * .3, f.y * .3, h * .7), f], .0032, material('tallo', '#6f7f55', rug=.6))
            c = tono[i % len(tono)]
            torno('flor', [(0, -.004), (.014, .002), (.0225, .02), (.021, .042), (.013, .058), (.004, .06)], material(f'petalo {c}', c, rug=.55, piel=.1), f, giros(a.uniform(-14, 14), a.uniform(-14, 14)), n=20, sub=1)
            if i % 2:
                o = D.objects.new('hoja', hm); bpy.context.scene.collection.objects.link(o)
                o.matrix_world = PILA[-1] @ Matrix.Translation((0, 0, .18)) @ giros(a.uniform(48, 70), 0, a.uniform(0, 360))


_HL = []


def _hoja_larga():
    if not _HL:
        from muebles import _hoja, hoja_mat
        _HL.append(_hoja('hoja tulipan', .25, .036, hoja_mat('hoja tulipan', '#66794f', '#8a9a6b'), curva=.25, punta=1.6))
    return _HL[0]


def periodicos(pos, giro=0, n=5):
    a = random.Random(9)
    with lugar(pos[0], pos[1], pos[2], giro):
        for k in range(n):
            R = giros(0, 0, a.uniform(-7, 7))
            placa('periodico', redondeado(.3, .22, .006), .009, color('periodico', '#ece3d8', rug=.95), (0, 0, k * .0095), R, r=.003)
        for f in range(3):
            caja('titular', .2 if f == 0 else .24, .02 if f == 0 else .006, .0006, T('negro') if f == 0 else color('gris texto', '#a8988f', rug=.9), (-.01, .06 - f * .035, n * .0095), r=.0002, seg=1)


# ————— La obra: piso, muros y base —————
def espiga(x0, y0, x1, y1, w=.13, k=6, semilla=8):
    """Piso de roble en espiga: cada tabla con su tono."""
    a = random.Random(semilla)
    g, vistos, v, c, uv, tn = .0012, set(), [], [], [], []
    ni, nj = int((x1 - x0) / w) + 2, int((y1 - y0) / w) + 2
    for i in range(-1, ni):
        for j in range(-1, nj):
            r = (i - j) % (2 * k)
            t = ('h', i - r, j) if r < k else ('v', i, j - (2 * k - 1 - r))
            if t in vistos:
                continue
            vistos.add(t)
            ax, ay = x0 + t[1] * w, y0 + t[2] * w
            bx, by = (ax + k * w, ay + w) if t[0] == 'h' else (ax + w, ay + k * w)
            ax2, ay2, bx2, by2 = max(ax + g, x0), max(ay + g, y0), min(bx - g, x1), min(by - g, y1)
            if bx2 - ax2 < .004 or by2 - ay2 < .004:
                continue
            n = len(v)
            v += [(ax2, ay2, 0), (bx2, ay2, 0), (bx2, by2, 0), (ax2, by2, 0)]
            c.append((n, n + 1, n + 2, n + 3))
            ou, ov = a.uniform(0, 40), a.uniform(0, 40)
            q = [(p[0] - ax, p[1] - ay) if t[0] == 'h' else (p[1] - ay, p[0] - ax) for p in v[-4:]]
            uv += [(ou + s, ov + z) for s, z in q]
            tn.append(a.gauss(1, .045))
    m = _malla('piso', v, c)
    u = m.uv_layers.new(name='uv')
    u.data.foreach_set('uv', np.array(uv, np.float32).ravel())
    at = m.attributes.new('tono', 'FLOAT', 'FACE')
    at.data.foreach_set('value', np.array(tn, np.float32))
    pon('piso', m, madera('roble', '#d9bd9a', '#bb9870', uv=True, tono=True, rug=.38, barniz=.18), suave=False)
    caja('junta', x1 - x0, y1 - y0, .01, color('junta', '#6f5138', rug=.9), ((x0 + x1) / 2, (y0 + y1) / 2, -.0112), r=.001, seg=1)


def muro(largo, alto, huecos=(), g=.14, tapa=True, zocalo=True):
    """Un muro a lo largo de +X, de y = 0 a y = -g (la cara que se ve mira a +Y). huecos: (desde, hasta, piso, techo)."""
    y, x = T('yeso'), 0
    hs = sorted(huecos)
    for a, b, z0, z1 in hs + [(largo, largo, 0, 0)]:
        if a - x > .001:
            caja('muro', a - x, g, alto, y, ((x + a) / 2, -g / 2, 0), r=.0015, seg=1)
        if b > a:
            if z0 > .001:
                caja('muro', b - a, g, z0, y, ((a + b) / 2, -g / 2, 0), r=.0015, seg=1)
            if alto - z1 > .001:
                caja('muro', b - a, g, alto - z1, y, ((a + b) / 2, -g / 2, z1), r=.0015, seg=1)
        x = b
    if tapa:
        caja('corte', largo, g, .014, T('corte'), (largo / 2, -g / 2, alto), r=.002, seg=1)
    if zocalo:
        caja('guardaescoba', largo, .014, .09, T('lacado'), (largo / 2, .007, 0), r=.002, seg=1)


def murito(x0, y0, x1, y1, alto=.34, g=.1):
    """Los muros de adentro, cortados bajitos para que se vea todo."""
    dx, dy = abs(x1 - x0), abs(y1 - y0)
    m = ((x0 + x1) / 2, (y0 + y1) / 2)
    s = (dx if dx > dy else g, dy if dy > dx else g)
    caja('murito', *s, alto, T('yeso'), (*m, 0), r=.0015, seg=1)
    caja('corte murito', *s, .014, T('corte'), (*m, alto), r=.002, seg=1)
