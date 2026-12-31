# Los muebles y objetos de la oficina. Cada función los deja en el lugar actual (ver "lugar" en base.py).
import math
import bpy
import numpy as np
from mathutils import Matrix, Vector
from base import *
from base import _malla, _nodo, _principal

VINO, VINO2, ROSA, PALO, MARFIL, CAMEL, CARBON, SALVIA = '#4d1120', '#6a1a2d', '#c98d95', '#e3c3bf', '#efe7dc', '#b98a5e', '#2b2023', '#7d8a6c'


def _espejo_vidrio():
    """Vidrio que deja pasar la luz sin ensuciar las sombras."""
    if 'vidrio' in MATS:
        return MATS['vidrio']
    m, nt, b = _principal('vidrio')
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    t, g, mx, fr = nt.nodes.new('ShaderNodeBsdfTransparent'), nt.nodes.new('ShaderNodeBsdfAnisotropic'), nt.nodes.new('ShaderNodeMixShader'), nt.nodes.new('ShaderNodeFresnel')
    t.inputs[0].default_value = (.93, .95, .94, 1)
    g.inputs['Roughness'].default_value = .02
    fr.inputs['IOR'].default_value = 1.5
    nt.links.new(fr.outputs[0], mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(g.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    MATS['vidrio'] = m
    return m


def _marmol():
    if 'marmol' in MATS:
        return MATS['marmol']
    m, nt, b = _principal('marmol')
    co = _nodo(nt, 'ShaderNodeTexCoord')
    r = _nodo(nt, 'ShaderNodeTexNoise', Scale=1.7, Detail=9., Roughness=.62, Distortion=2.2)
    nt.links.new(co.outputs['Object'], r.inputs['Vector'])
    k = _nodo(nt, 'ShaderNodeValToRGB')
    e = k.color_ramp.elements
    e[0].position, e[0].color = .455, hx('#f3ece7')
    e[1].position, e[1].color = .545, hx('#f1e9e3')
    x = e.new(.5); x.color = hx('#a9767c')
    x = e.new(.485); x.color = hx('#e6d3cf')
    x = e.new(.515); x.color = hx('#e6d3cf')
    nt.links.new(r.outputs[0], k.inputs[0]); nt.links.new(k.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .16
    b.inputs['Coat Weight'].default_value = .4
    MATS['marmol'] = m
    return m


def T(n):
    """Los materiales de la casa, por nombre."""
    return {
        'yeso': lambda: material('yeso', '#f3ece5', rug=.82, grano=.18, fino=26, mancha=.015),
        'corte': lambda: material('corte', '#471020', rug=.42, barniz=.15),
        'lacado': lambda: material('lacado', '#5b1628', rug=.4, barniz=.25),
        'nogal': lambda: madera('nogal', '#80553a', '#452a1c'),
        'nogaly': lambda: madera('nogaly', '#80553a', '#452a1c', eje='Y'),
        'nogalz': lambda: madera('nogalz', '#80553a', '#452a1c', eje='Z'),
        'roblez': lambda: madera('roblez', '#d3b592', '#ab8762', eje='Z'),
        'laton': lambda: material('laton', '#c39a5d', rug=.27, metal=1.),
        'acero': lambda: material('acero', '#b9b2b0', rug=.32, metal=1.),
        'negro': lambda: material('negro', '#1d1517', rug=.42),
        'pantalla': lambda: material('pantalla', '#150a0e', rug=.24, barniz=.3),
        'marfil': lambda: material('marfil', '#f0e9e0', rug=.5),
        'papel': lambda: material('papel', '#f7f2ec', rug=.8),
        'ceramica': lambda: material('ceramica', '#efe6dc', rug=.38, barniz=.35, mancha=.03),
        'ceramicav': lambda: material('ceramicav', '#5e1a2b', rug=.32, barniz=.5),
        'terracota': lambda: material('terracota', '#b9806a', rug=.75, mancha=.05),
        'terciopelo': lambda: material('terciopelo', '#43101e', rug=.75, pelusa=.55, brillo=.15, mancha=.06, ancha=5),
        'bucle': lambda: material('bucle', '#efe6da', rug=.95, pelusa=.25, grano=.9, fino=170, brillo=.1),
        'buclerosa': lambda: material('buclerosa', '#e2bfba', rug=.95, pelusa=.25, grano=.9, fino=170, brillo=.1),
        'lino': lambda: material('lino', '#e4d6c7', rug=.9, grano=.3, fino=420),
        'tierra': lambda: material('tierra', '#3a2a22', rug=1.),
        'tronco': lambda: material('tronco', '#6d5442', rug=.9, grano=.5, fino=60),
        'marmol': _marmol, 'vidrio': _espejo_vidrio,
        'espejo': lambda: material('espejo', '#f4eeea', rug=.02, metal=1.),
        'cuero': lambda: material('cuero', '#7a4a30', rug=.42, grano=.2, fino=260, barniz=.1),
        'cafe': lambda: material('cafe', '#2a160f', rug=.15),
        'tulipa': lambda: material('tulipa', '#f3e7d8', rug=.8, luz=0.),
    }[n]()


def color(n, c, **k):
    return material(n, c, **k)


# ————— Asientos —————
def silla_oficina(m='terciopelo', z=.47):
    mt, pata = T(m), T('laton')
    blanda('asiento', lambda p: bloque(p, V(0, 0, z - .035), V(.235, .225, .045), .04) - .006 * np.cos(p[:, 0] * 9) * np.cos(p[:, 1] * 9), (-.25, -.24, z - .1), (.25, .24, z + .02), .008, mt, afina=2)

    def espalda(p):  # una concha que abraza
        r = np.sqrt(p[:, 0] ** 2 + (p[:, 1] - .1) ** 2)
        d = np.abs(r - .335) - .02
        d = np.maximum(d, np.abs(p[:, 0]) - .235)
        d = np.maximum(d, p[:, 1] + .08)
        h = z + .43 - (np.abs(p[:, 0]) / .25) ** 3 * .1
        return une(np.maximum(np.maximum(d, p[:, 2] - h), z + .07 - p[:, 2]), np.full(len(p), 9.), .01) - .012
    blanda('espaldar', espalda, (-.27, -.3, z), (.27, 0, z + .47), .009, mt, afina=4)
    tubo('soporte', [(0, -.1, z - .07), (0, -.24, z - .05), (0, -.268, z + .1)], .013, pata)
    cil('piston', .02, z - .15, pata, (0, 0, .07))
    for k in range(5):
        a = math.radians(72 * k + 18)
        tubo('estrella', [(0, 0, .09), (.15 * math.cos(a), .15 * math.sin(a), .075), (.29 * math.cos(a), .29 * math.sin(a), .058)], .014, pata)
        cil('rueda', .026, .03, T('negro'), (.29 * math.cos(a), .29 * math.sin(a) - .015, .027), giros(-90))


def silla(m='bucle', z=.46):
    """Silla de mesa: concha tapizada y cuatro patas de nogal."""
    mt, w = T(m), T('nogalz')

    def concha(p):
        r = np.sqrt(p[:, 0] ** 2 + (p[:, 1] - .02) ** 2)
        d = np.maximum(np.abs(r - .235) - .012, p[:, 1] + .02 - .0)
        d = np.maximum(d, p[:, 2] - (z + .3 - (np.abs(p[:, 0]) / .25) ** 2 * .1))
        d = np.maximum(d, z - .02 - p[:, 2]) - .012
        return une(d, bloque(p, V(0, .01, z - .025), V(.215, .215, .035), .034), .03)
    blanda('concha', concha, (-.27, -.27, z - .08), (.27, .25, z + .33), .009, mt, afina=3)
    for x in (-1, 1):
        for y in (-1, 1):
            torno('pata', [(.009, 0), (.016, z - .05)], w, (x * .16, y * .16, 0), n=16)


def butaca(m='terciopelo'):
    mt = T(m)

    def f(p):
        r = np.sqrt(p[:, 0] ** 2 + (p[:, 1] - .06) ** 2)
        alto = .72 - .17 * np.clip((p[:, 1] + .25) / .5, 0, 1)
        d = np.maximum(np.abs(r - .36) - .045, p[:, 1] - .28)
        d = np.maximum(np.maximum(d, p[:, 2] - alto), .14 - p[:, 2]) - .02
        canal = .0045 * np.abs(np.sin(np.arctan2(p[:, 0], -(p[:, 1] - .06)) * 11)) * np.clip((p[:, 2] - .16) / .08, 0, 1) * np.clip((alto - p[:, 2]) / .06, 0, 1)
        return une(d + canal, bloque(p, V(0, .08, .22), V(.31, .3, .09), .05), .02)
    blanda('butaca', f, (-.46, -.42, .1), (.46, .42, .78), .011, mt, afina=2)
    blanda('cojin', lambda p: bloque(p, V(0, .1, .37), V(.3, .29, .065), .06) - .008 * np.cos(p[:, 0] * 5) * np.cos((p[:, 1] - .1) * 5), (-.33, -.22, .28), (.33, .42, .46), .01, mt, afina=2)
    for a in (45, 135, 225, 315):
        cil('pata', .014, .13, T('laton'), (.26 * math.cos(math.radians(a)), .06 + .26 * math.sin(math.radians(a)), 0))


def sofa(m='buclerosa', R=1.35, abre=62):
    """Sofá curvo: un arco que abraza la mesa."""
    mt = T(m)
    c = V(0, R, 0)

    def arco(p, r0, r1, z0, z1, k, a=abre):
        q = p - c
        r = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2)
        g = np.arctan2(q[:, 0], -q[:, 1])
        exc = np.maximum(np.abs(g) - math.radians(a), 0) * r
        d = V(0, 0, 0)
        x = np.abs(r - (r0 + r1) / 2) - (r1 - r0) / 2 + k
        z = np.abs(p[:, 2] - (z0 + z1) / 2) - (z1 - z0) / 2 + k
        return np.sqrt(np.maximum(x, 0) ** 2 + np.maximum(z, 0) ** 2 + exc ** 2) + np.minimum(np.maximum(x, z), 0) - k
    L = (R + .5)
    lo, hi = (-L * 1.0, -.5, .02), (L * 1.0, R + .2, .82)
    blanda('sofa', lambda p: une(arco(p, R - .5, R + .3, .08, .4, .07), arco(p, R + .06, R + .33, .1, .74, .11), .03), lo, hi, .014, mt, afina=2)
    n = 3
    for i in range(n):
        g = math.radians((-1 + 2 * (i + .5) / n) * abre)
        m0 = abre / n - 1.2
        co, se = math.cos(g), math.sin(g)

        def coj(p, co=co, se=se, m0=m0):
            q = p - c
            q = np.stack([q[:, 0] * co + q[:, 1] * se, -q[:, 0] * se + q[:, 1] * co, q[:, 2]], 1) + c
            return arco(q, R - .52, R + .1, .385, .5, .055, m0) - .01 * np.cos((np.sqrt((q[:, 0]) ** 2 + (q[:, 1] - R) ** 2) - R + .2) * 5)
        blanda('cojin sofa', coj, lo, hi, .015, mt, afina=2)


def taburete(z=.66, m='nogal'):
    torno('asiento', [(0, 0), (.15, 0), (.17, .012), (.17, .03), (.155, .04), (0, .032)], T(m), (0, 0, z - .04))
    for k in range(4):
        a = math.radians(45 + 90 * k)
        tubo('pata', [(.1 * math.cos(a), .1 * math.sin(a), z - .04), (.19 * math.cos(a), .19 * math.sin(a), 0)], .011, T('laton'), suave=False)
    tubo('aro', [(.155 * math.cos(math.radians(a)), .155 * math.sin(math.radians(a)), .24) for a in range(0, 360, 30)], .007, T('laton'), cerrado=True)


def cojin(m, pos, rot=None, t=.42, g=.075):
    def f(p):
        x, y = p[:, 0] / (t / 2), p[:, 1] / (t / 2)
        h = g * np.sqrt(np.maximum(1 - np.abs(x) ** 3.2, 0) * np.maximum(1 - np.abs(y) ** 3.2, 0)) + .006
        borde = np.maximum(np.abs(p[:, 0]), np.abs(p[:, 1])) - t / 2 * (1 - .06 * (1 - (np.minimum(np.abs(x), np.abs(y))) ** 2))
        return np.maximum((np.abs(p[:, 2]) - h) * .75, borde) + .004 * ruido(p, 9)
    blanda('cojin', f, (-t / 2, -t / 2, -g), (t / 2, t / 2, g), .009, m if not isinstance(m, str) else T(m), pos, rot, afina=3)


# ————— Mesas —————
def escritorio(w=1.7, d=.72, h=.74, m='nogal', patas='laton', faldon=False):
    placa('tapa', redondeado(w, d, .05), .032, T(m), (0, 0, h - .032), r=.007)
    p = T(patas)
    for s in (-1, 1):
        x = s * (w / 2 - .12)
        tubo('pata', [(x, -d / 2 + .08, h - .035), (x, -d / 2 + .08, .03), (x, -d / 2 + .1, .011), (x, d / 2 - .1, .011), (x, d / 2 - .08, .03), (x, d / 2 - .08, h - .035)], .014, p, suave=False)
    caja('cajon', w * .42, d * .62, .075, T(m), (w * .2, 0, h - .11), r=.006)
    if faldon:
        caja('faldon', w - .3, .018, .34, T('lacado'), (0, d / 2 - .05, h - .39), r=.004)


def mesa_redonda(r=.55, h=.73, tapa='marmol', pie='lacado'):
    torno('tapa', [(0, 0), (r - .02, 0), (r, .014), (r, .022), (r - .01, .03), (0, .03)], T(tapa), (0, 0, h - .03), n=72)
    torno('pie', [(r * .5, 0), (r * .5, .015), (r * .16, .05), (.055, .3), (.055, h - .2), (r * .3, h - .035), (0, h - .03)], T(pie), n=48, sub=1)


def mesa_baja(r=.42, h=.34, m='nogal'):
    torno('mesa baja', [(0, 0), (r * .82, 0), (r * .86, .02), (r * .86, h - .07), (r - .02, h - .045), (r, h - .03), (r, h - .01), (r - .012, h), (0, h)], T(m), n=72)


def mostrador():
    """El mostrador donde apruebas: frente acanalado vinotinto y tapa de mármol."""
    n = 26
    for i in range(n):
        a = (i / (n - 1) - .5) * 2.05
        cil('canal', .036, .92, T('lacado'), (1.02 * math.sin(a), 1.02 * math.cos(a) - .82, .05), n=20)
    v = [(1.09 * math.sin(a), 1.09 * math.cos(a) - .82) for a in np.linspace(1.12, -1.12, 34)] + [(.62 * math.sin(a), .62 * math.cos(a) - .82) for a in np.linspace(-1.12, 1.12, 34)]
    placa('tapa mostrador', v, .045, T('marmol'), (0, 0, .97), r=.008)
    v = [(.985 * math.sin(a), .985 * math.cos(a) - .82) for a in np.linspace(1.02, -1.02, 34)] + [(.94 * math.sin(a), .94 * math.cos(a) - .82) for a in np.linspace(-1.02, 1.02, 34)]
    placa('cuerpo mostrador', v, .92, T('corte'), (0, 0, .05), r=.004)
    v = [(1.0 * math.sin(a), 1.0 * math.cos(a) - .82) for a in np.linspace(1.03, -1.03, 34)] + [(.9 * math.sin(a), .9 * math.cos(a) - .82) for a in np.linspace(-1.03, 1.03, 34)]
    placa('zocalo', v, .05, T('laton'), r=.003)


def estante(w=2.4, h=1.4, d=.32, filas=3, cols=4, m='nogal', semilla=1, vacios=.16):
    """Estantería con libros de verdad: ninguno mide lo mismo."""
    a = random.Random(semilla)
    w2 = T('nogalz')
    caja('fondo', w, .012, h, w2, (0, -d / 2 + .006, 0), r=.002)
    for x in np.linspace(-w / 2, w / 2, cols + 1):
        caja('lado', .026, d, h, w2, (min(max(x, -w / 2 + .013), w / 2 - .013), 0, 0), r=.003)
    alto = (h - .06) / filas
    for k in range(filas + 1):
        caja('repisa', w, d, .026, T(m), (0, 0, .03 + k * alto if k < filas else h - .002), r=.003)
    caja('zocalo', w, d, .03, T('corte'), r=.002)
    tonos = [('#4d1120', 5), ('#6f2235', 3), ('#c39298', 3), ('#e6cfca', 3), ('#efe7dc', 6), ('#d8c4ae', 3), ('#8a6a4e', 2), ('#2f2427', 2)]
    bolsa = [c for c, n in tonos for _ in range(n)]
    cw = w / cols
    for f in range(filas):
        z = .056 + f * alto
        for c in range(cols):
            x, fin = -w / 2 + c * cw + .03, -w / 2 + (c + 1) * cw - .03
            q = a.random()
            if q < vacios:
                [lambda: jarron('ceramica', (x + cw * .4, 0, z), .62), lambda: jarron('ceramicav', (x + cw * .42, 0, z), .55), lambda: cuadrito((x + cw * .42, -.05, z), a)][a.randrange(3)]()
                continue
            tope = fin - (a.random() * cw * .45 if a.random() < .6 else 0)
            while x < tope:
                g, hh, dd = a.uniform(.018, .046), min(alto - .05, a.uniform(.19, .3)), a.uniform(.17, .24)
                if x + g > tope:
                    break
                t = bolsa[a.randrange(len(bolsa))]
                caja('libro', g, dd, hh, color(f'libro {t}', t, rug=.7), (x + g / 2, d / 2 - dd / 2 - .02, z), giros(0, 0, 0) if a.random() < .93 or x + g + .06 > tope else giros(0, 9), r=.003, seg=1)
                x += g + .0015
            if fin - x > .16 and a.random() < .6:
                for k in range(a.randrange(2, 5)):
                    t = bolsa[a.randrange(len(bolsa))]
                    caja('libro echado', min(.2, fin - x - .02), .15, .028, color(f'libro {t}', t, rug=.7), ((x + fin) / 2, d / 2 - .1, z + k * .029), giros(0, 0, a.uniform(-5, 5)), r=.003, seg=1)


def cuadrito(pos, a=azar):
    with lugar(*pos):
        caja('marco', .15, .012, .2, T('laton'), (0, 0, 0), giros(-10), r=.002)
        caja('foto', .13, .013, .18, T('papel'), (0, .003, .01), giros(-10), r=.001)


def comoda(w=1.5, h=.62, d=.42, m='nogal', cols=3, filas=2):
    caja('comoda', w, d, h - .12, T(m), (0, 0, .12), r=.01)
    for c in range(cols):
        for f in range(filas):
            cw, fh = w / cols, (h - .15) / filas
            x, z = -w / 2 + cw * (c + .5), .13 + fh * f + .004
            caja('frente', cw - .02, .016, fh - .014, T(m), (x, d / 2 + .004, z), r=.004)
            cil('perilla', .013, .02, T('laton'), (x, d / 2 + .034, z + fh * .5), giros(90), n=20)
    for x in (-1, 1):
        for y in (-1, 1):
            cil('pata', .013, .12, T('laton'), (x * (w / 2 - .09), y * (d / 2 - .07), 0), n=16)


# ————— Aparatos —————
QUADS = {}   # dónde queda cada pantalla, para pintarla después en vivo


def pantalla(nombre, w, h, pos=(0, 0, 0), rot=None, marco=.016, grueso=.03, m='negro', r=.0, fondo='pantalla'):
    """Una pantalla con su marco. Mira hacia +Y local; pos es el centro."""
    R = Matrix.Translation(pos) @ (rot if rot is not None else Matrix.Identity(4))
    PILA.append(PILA[-1] @ R)
    caja('marco ' + nombre, w + marco * 2, grueso, h + marco * 2, T(m), (0, -grueso / 2, -h / 2 - marco), r=.006)
    v = [(-w / 2, .0015, -h / 2), (w / 2, .0015, -h / 2), (w / 2, .0015, h / 2), (-w / 2, .0015, h / 2)]
    o = pon('PANTALLA ' + nombre, _malla('p', v, [(3, 2, 1, 0)]), T(fondo), suave=False)
    # arriba a la izquierda, arriba a la derecha, abajo a la derecha, abajo a la izquierda, vistas de frente
    QUADS[nombre] = [PILA[-1] @ Vector(p) for p in ((w / 2, .002, h / 2), (-w / 2, .002, h / 2), (-w / 2, .002, -h / 2), (w / 2, .002, -h / 2))]
    PILA.pop()
    return o


def monitor(nombre, w=.62, h=.36, pos=(0, 0, 0), giro=0, incl=-4, z=.17):
    with lugar(pos[0], pos[1], pos[2], giro):
        torno('base', [(0, 0), (.105, 0), (.11, .005), (.105, .011), (0, .011)], T('acero'), (0, -.03, 0))
        tubo('cuello', [(0, -.045, .005), (0, -.05, z + h * .5)], .012, T('acero'), suave=False)
        pantalla(nombre, w, h, (0, 0, z + h / 2), giros(incl), marco=.008, grueso=.022)


def portatil(nombre, pos=(0, 0, 0), giro=0, abre=108, w=.33, d=.23):
    with lugar(pos[0], pos[1], pos[2], giro):
        placa('portatil', redondeado(w, d, .014), .012, T('acero'), r=.004)
        placa('teclas', redondeado(w * .86, d * .44, .006), .0015, T('negro'), (0, .035, .0115), r=.0004)
        placa('panel tactil', redondeado(w * .36, d * .28, .005), .001, material('tactil', '#a8a1a0', rug=.4, metal=.8), (0, -.068, .0115), r=.0003)
        inc = 90 - abre
        with lugar(0, d / 2 - .004, .012):
            PILA.append(PILA[-1] @ giros(inc))
            placa('tapa portatil', redondeado(w, d * .98, .014), .007, T('acero'), (0, .0, d * .49), giros(90), r=.003)
            PILA.pop()
            c, s = math.cos(math.radians(inc)), math.sin(math.radians(inc))
            # la pantalla del portátil mira a quien lo usa (-Y)
            pantalla(nombre, w * .93, d * .84, (0, -.0095 * c - d * .49 * s, d * .49 * c - .0095 * s), giros(-inc, 0, 180), marco=.004, grueso=.004)


def teclado(pos, giro=0):
    with lugar(pos[0], pos[1], pos[2], giro):
        placa('teclado', redondeado(.36, .125, .012), .012, T('marfil'), r=.004)
        for f in range(4):
            for c in range(13):
                caja('tecla', .0215, .0215, .006, material('tecla', '#e7d9d0' if (f * 13 + c) % 17 else '#7a2033', rug=.6), (-.156 + c * .026, -.04 + f * .0265, .011), r=.003, seg=1)
        placa('raton', redondeado(.056, .1, .027), .026, T('marfil'), (.27, 0, 0), r=.012)


def parlante(pos, giro=0, h=.34):
    with lugar(pos[0], pos[1], pos[2], giro):
        caja('parlante', .2, .22, h, T('nogalz'), r=.012)
        for z, r in ((h * .34, .075), (h * .76, .034)):
            torno('cono', [(0, -.008), (r * .3, -.004), (r * .85, .004), (r, .012), (r * 1.12, .01), (r * 1.12, 0)], T('negro'), (0, .1125, z), giros(-90))


def lampara_mesa(pos, giro=0, m='ceramicav', luz=True):
    with lugar(pos[0], pos[1], pos[2], giro):
        cil('base lampara', .08, .018, T('laton'))
        tubo('brazo', [(0, 0, .01), (0, 0, .3), (0, .06, .4), (0, .16, .42)], .007, T('laton'))
        torno('pantalla lampara', [(.018, .062), (.05, .055), (.088, .012), (.1, 0)], T(m), (0, .17, .355), grosor=.004, n=40)
        bola('bombillo', .024, material('bombillo', '#ffdcae', luz=6.), (0, .17, .385))
    LUCES.append((PILA[-1] @ Matrix.Translation(pos) @ Matrix.Rotation(math.radians(giro), 4, 'Z') @ Vector((0, .17, .345)), 'mesa'))


LUCES = []   # dónde alumbra cada lámpara cuando es de noche


def lampara_arco(pos, giro=0, alto=1.72, sale=.85):
    with lugar(pos[0], pos[1], pos[2], giro):
        cil('base arco', .15, .045, T('marmol'))
        tubo('arco', [(0, 0, .04), (0, 0, alto * .7), (0, sale * .3, alto * .98), (0, sale * .75, alto), (0, sale, alto - .13)], .0115, T('laton'))
        torno('campana', [(.02, .15), (.09, .125), (.15, .05), (.165, 0)], T('laton'), (0, sale, alto - .27), grosor=.004)
        bola('bombillo', .045, material('bombillo', '#ffdcae', luz=6.), (0, sale, alto - .21))
    LUCES.append((PILA[-1] @ Matrix.Translation(pos) @ Matrix.Rotation(math.radians(giro), 4, 'Z') @ Vector((0, sale, alto - .32)), 'arco'))


def lampara_pie(pos, alto=1.45):
    with lugar(*pos):
        cil('base pie', .13, .02, T('laton'))
        cil('tubo pie', .009, alto - .2, T('laton'), (0, 0, .02), n=16)
        torno('pantalla pie', [(.13, 0), (.19, 0)], T('tulipa'), (0, 0, alto - .24), n=8)
        torno('tela', [(.205, 0), (.15, .25)], material('pantalla tela', '#f1e2d2', rug=.9, luz=.35), (0, 0, alto - .25), grosor=.003, n=56)
    LUCES.append((PILA[-1] @ Vector((pos[0], pos[1], pos[2] + alto - .12)), 'pie'))


def tripode(pos, alto=1.3, m='negro', abre=.33):
    with lugar(*pos):
        for k in range(3):
            a = math.radians(120 * k + 30)
            tubo('pata', [(.02 * math.cos(a), .02 * math.sin(a), alto * .62), (abre * math.cos(a), abre * math.sin(a), .01)], .0105, T(m), suave=False)
        cil('mastil', .012, alto * .5, T('laton'), (0, 0, alto * .5), n=16)
        cil('cabeza', .025, .04, T(m), (0, 0, alto - .03), n=20)


def softbox(pos, hacia, alto=1.75, w=.62, h=.85):
    d = Vector((hacia[0] - pos[0], hacia[1] - pos[1], hacia[2] - alto))
    R = d.to_track_quat('Y', 'Z').to_matrix().to_4x4()
    tripode(pos, alto, abre=.36)
    PILA.append(PILA[-1] @ Matrix.Translation((pos[0], pos[1], alto)) @ R)
    v = [(-w / 2, .2, -h / 2), (w / 2, .2, -h / 2), (w / 2, .2, h / 2), (-w / 2, .2, h / 2), (-.07, -.03, -.07), (.07, -.03, -.07), (.07, -.03, .07), (-.07, -.03, .07)]
    pon('caja de luz', _malla('sb', v, [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (4, 7, 6, 5)]), T('negro'), suave=False, grosor=.008)
    pon('difusor', _malla('df', [(x * .97, .197, z * .97) for x, _, z in v[:4]], [(3, 2, 1, 0)]), material('difusor', '#fff3e4', rug=.9, luz=2.2), suave=False)
    cil('cuerpo luz', .06, .15, T('negro'), (0, -.03, 0), giros(90))
    PILA.pop()
    LUCES.append((PILA[-1] @ (Vector((pos[0], pos[1], alto)) + d.normalized() * .3), 'softbox', PILA[-1].to_3x3() @ d.normalized()))


def aro_luz(pos, giro=0, alto=1.32, r=.21):
    tripode((pos[0], pos[1], 0), alto - r - .02, abre=.34)
    with lugar(pos[0], pos[1], alto, giro):
        tubo('aro', [(r * math.cos(math.radians(a)), 0, r * math.sin(math.radians(a))) for a in range(0, 360, 20)], .021, material('aro luz', '#fff1e2', rug=.8, luz=2.6), cerrado=True)
        tubo('aro atras', [(r * math.cos(math.radians(a)), -.014, r * math.sin(math.radians(a))) for a in range(0, 360, 20)], .023, T('negro'), cerrado=True)
        celular('camara', (0, 0, -.08), giros(0), .082, .165)


def celular(nombre, pos, rot=None, w=.075, h=.155):
    PILA.append(PILA[-1] @ Matrix.Translation(pos) @ (rot if rot is not None else Matrix.Identity(4)))
    placa('celular', redondeado(w, h, .013), .008, T('negro'), (0, .004, h / 2), giros(90), r=.0025)
    v = [(-w / 2 + .003, .0048, .004), (w / 2 - .003, .0048, .004), (w / 2 - .003, .0048, h - .004), (-w / 2 + .003, .0048, h - .004)]
    pon('PANTALLA ' + nombre, _malla('c', v, [(3, 2, 1, 0)]), T('pantalla'), suave=False)
    QUADS[nombre] = [PILA[-1] @ Vector(q) for q in (v[2], v[3], v[0], v[1])]
    PILA.pop()


def microfono(pos, giro=0, alto=.42):
    """Micrófono de estudio con su brazo."""
    with lugar(pos[0], pos[1], pos[2], giro):
        cil('base mic', .055, .02, T('negro'))
        tubo('brazo mic', [(0, 0, .02), (0, -.06, alto * .7), (0, .16, alto)], .007, T('laton'))
        torno('mic', [(0, 0), (.024, 0), (.027, .01), (.027, .07), (.031, .078), (.031, .13), (.022, .155), (0, .16)], T('negro'), (0, .16, alto - .17), n=28)
        torno('rejilla', [(.0318, .08), (.0318, .128), (.0225, .1535)], T('laton'), (0, .16, alto - .17), n=28)


# ————— Plantas —————
def _hoja(nombre, largo, ancho, mat, curva=.35, n=7, punta=1.6, doblez=.18):
    v, c = [], []
    for i in range(n + 1):
        t = i / n
        a = ancho / 2 * math.sin(math.pi * min(1, t ** (1 / punta) * .98 + .02)) + .0006
        z = largo * (curva * math.sin(t * 1.9) - curva * .75 * t * t)
        for x in (-1, -.5, 0, .5, 1):
            v.append((a * x, largo * t, z + abs(x) * a * doblez))
    for i in range(n):
        c += [(i * 5 + k, i * 5 + k + 1, i * 5 + k + 6, i * 5 + k + 5) for k in range(4)]
    m = _malla(nombre, v, c)
    m.materials.append(mat)
    m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    return m


def hoja_mat(n, a, b):
    if n in MATS:
        return MATS[n]
    m, nt, p = _principal(n)
    o = nt.nodes.new('ShaderNodeObjectInfo')
    k = _nodo(nt, 'ShaderNodeValToRGB')
    k.color_ramp.elements[0].color, k.color_ramp.elements[1].color = hx(a), hx(b)
    nt.links.new(o.outputs['Random'], k.inputs[0]); nt.links.new(k.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .42
    p.inputs['Subsurface Weight'].default_value = .12
    p.inputs['Subsurface Scale'].default_value = .01
    MATS[n] = m
    return m


def _instancia(nombre, malla, M):
    o = D.objects.new(nombre, malla)
    bpy.context.scene.collection.objects.link(o)
    o.matrix_world = PILA[-1] @ M
    return o


def maceta(r=.17, h=.3, m='ceramica'):
    torno('maceta', [(r * .74, 0), (r * .8, .008), (r, h * .7), (r * .98, h - .01), (r * .93, h), (r * .88, h - .012), (r * .86, h - .05)], T(m), n=56)
    cil('tierra', r * .87, .012, T('tierra'), (0, 0, h - .055))


def ficus(pos, alto=1.5, semilla=1, m='ceramica', r=.18):
    """Ficus lyrata: hojas grandes en espiral."""
    a = random.Random(semilla)
    hm = _hoja(f'hoja ficus {semilla}', .27, .17, hoja_mat('hoja ficus', '#33492f', '#5d7348'), curva=.3, punta=1.25)
    with lugar(pos[0], pos[1], pos[2]):
        maceta(r, r * 1.7)
        for t in range(3):
            dx, dy, h = a.uniform(-.1, .1), a.uniform(-.1, .1), alto * a.uniform(.72, 1)
            pt = [(0, 0, r * 1.5), (dx * .4, dy * .4, h * .5), (dx * 1.6, dy * 1.6, h)]
            tubo('tallo', pt, .009, T('tronco'))
            n = 13
            for i in range(n):
                k = .34 + .66 * i / (n - 1)
                x, y, z = (2 * k * (1 - k) * pt[1][j] + k * k * pt[2][j] + (1 - k) ** 2 * pt[0][j] for j in range(3))
                g = i * 137.5 + a.uniform(-20, 20) + t * 50
                e = a.uniform(.7, 1.12) * (1 - .25 * abs(k - .7))
                _instancia('hoja', hm, Matrix.Translation((x, y, z)) @ giros(a.uniform(18, 48) + 30 * k, 0, g) @ Matrix.Scale(e, 4))


def olivo(pos, alto=1.7, semilla=2, m='terracota', r=.2, tono=('#5f6e4e', '#8f9b78')):
    a = random.Random(semilla)
    hm = _hoja(f'hoja olivo {semilla}', .075, .017, hoja_mat('hoja olivo', *tono), curva=.12, n=4)
    with lugar(pos[0], pos[1], pos[2]):
        maceta(r, r * 1.6, m)
        base = Vector((0, 0, r * 1.4))
        tubo('tronco', [base, (.02, -.015, alto * .3), (-.02, .02, alto * .5)], .02, T('tronco'))

        def rama(o, d, l, n):
            f = o + d * l
            tubo('rama', [o, (o + f) / 2 + Vector((a.uniform(-.02, .02), a.uniform(-.02, .02), .01)), f], .0035 * (n + 1), T('tronco'))
            for i in range(9 if n else 15):
                k = a.uniform(.15, 1.02)
                p = o + (f - o) * k
                q = Vector((a.gauss(0, 1), a.gauss(0, 1), a.gauss(.25, .8))).normalized()
                _instancia('hoja', hm, Matrix.Translation(p) @ (d * .8 + q).normalized().to_track_quat('Y', 'Z').to_matrix().to_4x4() @ Matrix.Scale(a.uniform(.8, 1.35), 4))
            if n:
                for _ in range(3):
                    v = (d + Vector((a.uniform(-.95, .95), a.uniform(-.95, .95), a.uniform(-.15, .6)))).normalized()
                    rama(o + (f - o) * a.uniform(.55, 1), v, l * a.uniform(.58, .8), n - 1)
        for k in range(5):
            g = math.radians(72 * k + a.uniform(-20, 20))
            rama(Vector((-.01, .01, alto * a.uniform(.42, .52))), Vector((math.cos(g) * .7, math.sin(g) * .7, .85)).normalized(), alto * .2, 2)


def sansevieria(pos, alto=.62, semilla=3, m='ceramicav', r=.13):
    a = random.Random(semilla)
    mt = hoja_mat('hoja sanse', '#4a5f45', '#7d8f63')
    with lugar(pos[0], pos[1], pos[2]):
        maceta(r, r * 1.7, m)
        for i in range(15):
            hm = _hoja('sanse', alto * a.uniform(.6, 1), .058, mt, curva=.06, n=8, punta=2.6, doblez=.35)
            g = a.uniform(0, 360)
            _instancia('sanse', hm, Matrix.Translation((a.uniform(-.05, .05), a.uniform(-.05, .05), r * 1.45)) @ giros(0, 0, g) @ giros(a.uniform(74, 88)))


def pampas(pos, alto=1.05, semilla=4, m='ceramicav', n=11, tono='#dfb9b0'):
    """Plumeros secos en un jarrón."""
    a = random.Random(semilla)
    pm = material(f'pampa {tono}', tono, rug=1., pelusa=.8, grano=1., fino=120)
    with lugar(pos[0], pos[1], pos[2]):
        torno('jarron pampas', [(.07, 0), (.105, .05), (.12, .14), (.085, .27), (.052, .34), (.062, .38), (.054, .375), (.045, .34)], T(m), n=56, sub=1)
        for i in range(n):
            g, s, h = math.radians(360 * i / n + a.uniform(-15, 15)), a.uniform(.08, .3), alto * a.uniform(.75, 1)
            p0, p1, p2 = Vector((0, 0, .3)), Vector((math.cos(g) * s * .35, math.sin(g) * s * .35, h * .66)), Vector((math.cos(g) * s, math.sin(g) * s, h))
            tubo('vara', [p0, p1, p2], .0028, material('vara', '#c4a27f', rug=.9))
            d = (p2 - p1).normalized()
            A, B = np.array(p1 + (p2 - p1) * .25), np.array(p2 + d * .09)
            blanda('pluma', lambda q: une(cono(q, A, (A + B) / 2, .008, .032), cono(q, (A + B) / 2, B, .032, .006), .02) + .008 * ruido(q, 60) + .004 * ruido(q, 130), np.minimum(A, B) - .05, np.maximum(A, B) + .05, .0085, pm)


def jarron(m, pos, e=1.):
    torno('jarron', [(.05 * e, 0), (.085 * e, .04 * e), (.095 * e, .12 * e), (.06 * e, .22 * e), (.034 * e, .27 * e), (.042 * e, .3 * e), (.034 * e, .295 * e)], T(m), pos, n=48, sub=1)


# ————— Cosas pequeñas —————
def taza(pos, m='ceramica', plato=True):
    with lugar(*pos):
        if plato:
            torno('plato', [(0, 0), (.045, 0), (.072, .009), (.07, .012), (.04, .005), (0, .005)], T(m), n=40)
        torno('taza', [(0, .006), (.026, .006), (.036, .02), (.041, .066), (.038, .067), (.034, .022), (0, .016)], T(m), n=40)
        cil('cafe', .0365, .002, T('cafe'), (0, 0, .053))
        tubo('asa', [(.038, 0, .055), (.062, 0, .05), (.06, 0, .026), (.035, 0, .022)], .004, T(m))


def pila_papel(pos, n=30, w=.21, h=.297, m='papel', semilla=1, giro=0):
    a = random.Random(semilla)
    with lugar(pos[0], pos[1], pos[2], giro):
        z = 0
        for i in range(n):
            g = a.uniform(.0022, .0045)
            caja('hoja', w, h, g, T(m), (a.uniform(-.004, .004), a.uniform(-.004, .004), z), giros(0, 0, a.uniform(-1.6, 1.6)), r=.0004, seg=1)
            z += g + .0002
    return z


def libros(pos, tonos, giro=0, semilla=5):
    a = random.Random(semilla)
    with lugar(pos[0], pos[1], pos[2], giro):
        z = 0
        for t in tonos:
            g, w, h = a.uniform(.022, .04), a.uniform(.15, .19), a.uniform(.21, .27)
            R = giros(0, 0, a.uniform(-9, 9))
            caja('tapa libro', w, h, g, color(f'libro {t}', t, rug=.65), (0, 0, z), R, r=.003, seg=1)
            caja('hojas libro', w - .004, h - .012, g - .008, T('papel'), (.004, 0, z + .004), R, r=.001, seg=1)
            z += g + .001
    return z


def cuaderno(pos, giro=0, t='#5c1628'):
    with lugar(pos[0], pos[1], pos[2], giro):
        for s in (-1, 1):
            caja('pasta', .152, .215, .004, color(f'libro {t}', t, rug=.65), (s * .077, 0, 0), r=.001, seg=1)
            v = [(s * x, y, .004 + .009 * math.sin(min(1, x / .148) * math.pi) ** .7 + .001) for y in (-.103, .103) for x in np.linspace(.001, .148, 9)]
            pon('pagina', _malla('pg', v, [(i, i + 1, i + 10, i + 9) for i in range(8)]), T('papel'))


def lapiz(pos, giro=0, c='#c39a5d'):
    with lugar(pos[0], pos[1], pos[2] + .004, giro):
        cil('lapiz', .0038, .15, color(f'lapiz {c}', c, rug=.4), (0, -.075, 0), giros(-90), n=6, canto=.0004)
        torno('mina', [(.0038, 0), (0, .016)], T('roblez'), (0, .075, 0), giros(-90), n=12)


def lapicero(pos, m='ceramicav'):
    a = random.Random(4)
    with lugar(*pos):
        torno('vaso', [(0, .004), (.034, .004), (.036, .01), (.038, .1), (.035, .1), (.033, .012), (0, .01)], T(m), n=36)
        for i in range(6):
            g = a.uniform(0, 6.28)
            c = ['#c39a5d', '#5c1628', '#2b2023', '#e3c3bf'][i % 4]
            cil('lapiz', .0036, .165, color(f'lapiz {c}', c, rug=.4), (.013 * math.cos(g), .013 * math.sin(g), .012), giros(a.uniform(-9, 9), a.uniform(-9, 9)), n=8, canto=.0004)


def alfombra(w, d, c, pos=(0, 0, 0), giro=0, redonda=False, r=.06, borde=None, semilla=1):
    mt = material(f'alfombra {c}', c, rug=1., pelusa=.4, grano=1., fino=95, mancha=.07, ancha=9, brillo=.05)
    with lugar(pos[0], pos[1], pos[2], giro):
        pts = [(w / 2 * math.cos(2 * math.pi * i / 90), w / 2 * math.sin(2 * math.pi * i / 90)) for i in range(90)] if redonda else redondeado(w, d, r)
        placa('alfombra', pts, .016, mt, r=.007, seg=3)
        if borde:
            bm_ = material(f'alfombra {borde}', borde, rug=1., pelusa=.4, grano=1., fino=95, brillo=.05)
            k = .1
            q = [(x * (1 - 2 * k / w), y * (1 - 2 * k / (w if redonda else d))) for x, y in pts]
            tubo('borde', [(x, y, .0155) for x, y in q], .0075, bm_, suave=False, cerrado=True)
