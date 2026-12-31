# Lo básico para construir la oficina en Blender: colores, materiales y formas.
# Todo se hace aquí con código: no se descarga ningún modelo de nadie.
import math, random
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector

D = bpy.data
azar = random.Random(7)


def hx(h, a=1.0):
    h = h.lstrip('#')
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (a,)


# ————— Dónde se pone cada cosa: "with lugar(x, y)" mueve todo lo que se cree adentro —————
PILA = [Matrix.Identity(4)]


class lugar:
    def __init__(self, x=0, y=0, z=0, giro=0, esc=1):
        self.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(giro), 4, 'Z') @ Matrix.Scale(esc, 4)

    def __enter__(self):
        PILA.append(PILA[-1] @ self.m)
        return PILA[-1]

    def __exit__(self, *_):
        PILA.pop()


def giros(rx=0, ry=0, rz=0):
    return Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rx), 4, 'X')


# ————— Materiales —————
MATS = {}


def _nodo(nt, tipo, **v):
    n = nt.nodes.new(tipo)
    for k, x in v.items():
        n.inputs[k].default_value = x
    return n


def _principal(nombre):
    m = D.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    return m, nt, next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')


def material(nombre, color='#ffffff', rug=.55, metal=0., barniz=0., pelusa=0., luz=0., trans=0., ior=1.45, piel=0., grano=0., fino=60., mancha=0., ancha=3., brillo=.5, alfa=1.):
    if nombre in MATS:
        return MATS[nombre]
    m, nt, b = _principal(nombre)
    i = b.inputs
    i['Base Color'].default_value = hx(color)
    i['Roughness'].default_value = rug
    i['Metallic'].default_value = metal
    i['IOR'].default_value = ior
    i['Specular IOR Level'].default_value = brillo
    i['Coat Weight'].default_value = barniz
    i['Coat Roughness'].default_value = .12
    i['Transmission Weight'].default_value = trans
    i['Alpha'].default_value = alfa
    if pelusa:
        i['Sheen Weight'].default_value = pelusa
        i['Sheen Roughness'].default_value = .4
        c = hx(color)
        i['Sheen Tint'].default_value = tuple(min(1, x * .5 + .5) for x in c[:3]) + (1,)
    if piel:
        i['Subsurface Weight'].default_value = piel
        i['Subsurface Radius'].default_value = (1, .35, .2)
        i['Subsurface Scale'].default_value = .012
    if luz:
        i['Emission Color'].default_value = hx(color)
        i['Emission Strength'].default_value = luz
    if mancha or grano:
        co = _nodo(nt, 'ShaderNodeTexCoord')
    if mancha:
        r = _nodo(nt, 'ShaderNodeTexNoise', Scale=ancha, Detail=4., Roughness=.6)
        nt.links.new(co.outputs['Object'], r.inputs['Vector'])
        h = _nodo(nt, 'ShaderNodeHueSaturation', Color=hx(color))
        k = _nodo(nt, 'ShaderNodeMapRange')
        k.inputs['From Min'].default_value = .3
        k.inputs['From Max'].default_value = .7
        k.inputs['To Min'].default_value = 1 - mancha
        k.inputs['To Max'].default_value = 1 + mancha
        nt.links.new(r.outputs[0], k.inputs['Value'])
        nt.links.new(k.outputs[0], h.inputs['Value'])
        nt.links.new(h.outputs[0], i['Base Color'])
    if grano:
        r = _nodo(nt, 'ShaderNodeTexNoise', Scale=fino, Detail=3., Roughness=.7)
        nt.links.new(co.outputs['Object'], r.inputs['Vector'])
        u = _nodo(nt, 'ShaderNodeBump', Strength=grano, Distance=.004)
        nt.links.new(r.outputs[0], u.inputs['Height'])
        nt.links.new(u.outputs[0], i['Normal'])
    MATS[nombre] = m
    return m


def madera(nombre, claro, oscuro, eje='X', rug=.42, barniz=.1, veta=1., uv=False, tono=False):
    if nombre in MATS:
        return MATS[nombre]
    m, nt, b = _principal(nombre)
    co = _nodo(nt, 'ShaderNodeTexCoord')
    mp = _nodo(nt, 'ShaderNodeMapping')
    largo, ancho = .8 * veta, 11 * veta
    mp.inputs['Scale'].default_value = {'X': (largo, ancho, ancho), 'Y': (ancho, largo, ancho), 'Z': (ancho, ancho, largo)}[eje]
    nt.links.new(co.outputs['UV' if uv else 'Object'], mp.inputs['Vector'])
    r = _nodo(nt, 'ShaderNodeTexNoise', Scale=1.6, Detail=7., Roughness=.62, Distortion=1.1)
    nt.links.new(mp.outputs[0], r.inputs['Vector'])
    k = _nodo(nt, 'ShaderNodeValToRGB')
    k.color_ramp.elements[0].position, k.color_ramp.elements[1].position = .3, .72
    k.color_ramp.elements[0].color, k.color_ramp.elements[1].color = hx(oscuro), hx(claro)
    nt.links.new(r.outputs[0], k.inputs[0])
    sale = k.outputs[0]
    if tono:  # cada tabla del piso tiene su propio tono
        at = _nodo(nt, 'ShaderNodeAttribute')
        at.attribute_name = 'tono'
        h = _nodo(nt, 'ShaderNodeHueSaturation')
        nt.links.new(at.outputs['Fac'], h.inputs['Value'])
        nt.links.new(sale, h.inputs['Color'])
        sale = h.outputs[0]
    nt.links.new(sale, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rug
    b.inputs['Coat Weight'].default_value = barniz
    b.inputs['Coat Roughness'].default_value = .25
    u = _nodo(nt, 'ShaderNodeBump', Strength=.12, Distance=.003)
    nt.links.new(r.outputs[0], u.inputs['Height'])
    nt.links.new(u.outputs[0], b.inputs['Normal'])
    MATS[nombre] = m
    return m


# ————— Formas —————
def pon(nombre, malla, mats=None, pos=(0, 0, 0), rot=None, suave=True, bisel=0., seg=3, sub=0, grosor=0.):
    o = D.objects.new(nombre, malla)
    bpy.context.scene.collection.objects.link(o)
    o.matrix_world = PILA[-1] @ Matrix.Translation(pos) @ (rot if rot is not None else Matrix.Identity(4))
    for m in (mats if isinstance(mats, (list, tuple)) else [mats] if mats else []):
        if hasattr(malla, 'materials'):
            malla.materials.append(m)
    if suave and hasattr(malla, 'polygons') and len(malla.polygons):
        malla.polygons.foreach_set('use_smooth', [True] * len(malla.polygons))
    if grosor:
        g = o.modifiers.new('grosor', 'SOLIDIFY')
        g.thickness = grosor
        g.offset = 0
    if bisel:
        b = o.modifiers.new('bisel', 'BEVEL')
        b.width, b.segments, b.limit_method, b.angle_limit = bisel, seg, 'ANGLE', math.radians(35)
        b.harden_normals = True
    if sub:
        s = o.modifiers.new('sub', 'SUBSURF')
        s.levels = s.render_levels = sub
    return o


def _malla(nombre, v, c):
    m = D.meshes.new(nombre)
    m.from_pydata([tuple(x) for x in v], [], c)
    m.validate()
    m.update()
    return m


def caja(nombre, dx, dy, dz, mat, pos=(0, 0, 0), rot=None, r=.008, seg=3):
    """Caja apoyada en z = pos.z, con los bordes redondeados."""
    x, y = dx / 2, dy / 2
    v = [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (-x, -y, dz), (x, -y, dz), (x, y, dz), (-x, y, dz)]
    c = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return pon(nombre, _malla(nombre, v, c), mat, pos, rot, bisel=min(r, min(dx, dy, dz) * .49), seg=seg)


def placa(nombre, puntos, alto, mat, pos=(0, 0, 0), rot=None, r=.006, seg=2):
    """Una silueta (lista de x, y en sentido antihorario) levantada hasta 'alto'."""
    n = len(puntos)
    v = [(x, y, 0) for x, y in puntos] + [(x, y, alto) for x, y in puntos]
    c = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return pon(nombre, _malla(nombre, v, c), mat, pos, rot, bisel=r, seg=seg)


def redondeado(dx, dy, r, n=8):
    p = []
    for cx, cy, a0 in ((dx / 2 - r, dy / 2 - r, 0), (-dx / 2 + r, dy / 2 - r, 90), (-dx / 2 + r, -dy / 2 + r, 180), (dx / 2 - r, -dy / 2 + r, 270)):
        p += [(cx + r * math.cos(math.radians(a0 + 90 * i / n)), cy + r * math.sin(math.radians(a0 + 90 * i / n))) for i in range(n + 1)]
    return p


def torno(nombre, perfil, mat, pos=(0, 0, 0), rot=None, n=48, sub=0, grosor=0., lazo=False):
    """Gira un perfil de (radio, altura): macetas, lámparas, tazas, bases."""
    v, c = [], []
    for r, z in perfil:
        v += [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for i in range(n)]
    for k in range(len(perfil) - 1):
        c += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    if lazo:      # un aro: el final del perfil se une con el principio
        k = len(perfil) - 1
        c += [(k * n + i, k * n + (i + 1) % n, (i + 1) % n, i) for i in range(n)]
    elif not grosor:
        if perfil[0][0] > 1e-4:
            c.append(tuple(range(n - 1, -1, -1)))
        if perfil[-1][0] > 1e-4:
            c.append(tuple(range((len(perfil) - 1) * n, len(perfil) * n)))
    o = pon(nombre, _malla(nombre, v, c), mat, pos, rot, sub=sub, grosor=grosor)
    o.data.set_sharp_from_angle(angle=math.radians(38))
    return o


def cil(nombre, r, alto, mat, pos=(0, 0, 0), rot=None, n=40, canto=.004):
    canto = min(canto, r * .4, alto * .4)
    return torno(nombre, [(0, 0), (r - canto, 0), (r, canto), (r, alto - canto), (r - canto, alto), (0, alto)], mat, pos, rot, n)


def bola(nombre, r, mat, pos=(0, 0, 0), esc=(1, 1, 1), rot=None, n=32):
    m = D.meshes.new(nombre)
    b = bmesh.new()
    bmesh.ops.create_uvsphere(b, u_segments=n, v_segments=n // 2, radius=r)
    b.to_mesh(m)
    b.free()
    return pon(nombre, m, mat, pos, (rot or Matrix.Identity(4)) @ Matrix.Diagonal((*esc, 1)))


def tubo(nombre, puntos, r, mat, suave=True, cerrado=False, res=10, pos=(0, 0, 0), rot=None):
    c = D.curves.new(nombre, 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.resolution_u, c.use_fill_caps = '3D', r, 4, res, True
    if suave:
        s = c.splines.new('BEZIER')
        s.bezier_points.add(len(puntos) - 1)
        for q, p in zip(s.bezier_points, puntos):
            q.co, q.handle_left_type, q.handle_right_type = p, 'AUTO', 'AUTO'
    else:
        s = c.splines.new('POLY')
        s.points.add(len(puntos) - 1)
        for q, p in zip(s.points, puntos):
            q.co = (*p, 1)
    s.use_cyclic_u = cerrado
    c.materials.append(mat)
    return pon(nombre, c, None, pos, rot)


def copia(o, pos=(0, 0, 0), rot=None):
    """Otra igual, sin gastar memoria: comparte la malla."""
    n = o.copy()
    bpy.context.scene.collection.objects.link(n)
    n.matrix_world = PILA[-1] @ Matrix.Translation(pos) @ (rot if rot is not None else Matrix.Identity(4))
    return n


# ————— Formas blandas: cuerpos, ropa y cojines se describen con distancias y se funden entre sí —————
def V(*p):
    return np.array(p, float)


def cono(p, a, b, r1, r2):
    ba = b - a
    l2 = ba @ ba
    rr = r1 - r2
    a2 = l2 - rr * rr
    pa = p - a
    y = pa @ ba
    z = y - l2
    x = pa * l2 - np.outer(y, ba)
    x2, y2, z2 = (x * x).sum(1), y * y * l2, z * z * l2
    k = np.sign(rr) * rr * rr * x2
    return np.where(np.sign(z) * a2 * z2 > k, np.sqrt(x2 + z2) / l2 - r2,
                    np.where(np.sign(y) * a2 * y2 < k, np.sqrt(x2 + y2) / l2 - r1, (np.sqrt(np.maximum(x2 * a2 / l2, 0)) + y * rr) / l2 - r1))


def huevo(p, c, r, R=None):
    q = p - c
    if R is not None:
        q = q @ R
    k0 = np.sqrt(((q / r) ** 2).sum(1)) + 1e-9
    k1 = np.sqrt(((q / (r * r)) ** 2).sum(1)) + 1e-9
    return k0 * (k0 - 1) / k1


def bloque(p, c, m, r, R=None):
    q = p - c
    if R is not None:
        q = q @ R
    d = np.abs(q) - (m - r)
    return np.sqrt((np.maximum(d, 0) ** 2).sum(1)) + np.minimum(d.max(1), 0) - r


def une(a, b, k=.02):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def quita(a, b, k=.01):
    return -une(-a, b, k)


def giro(eje, g):
    c, s = math.cos(math.radians(g)), math.sin(math.radians(g))
    return {'x': np.array([[1, 0, 0], [0, c, -s], [0, s, c]]), 'y': np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]), 'z': np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])}[eje]


_P = np.random.RandomState(3).permutation(256)
_G = np.random.RandomState(5).normal(size=(256, 3))
_G /= np.linalg.norm(_G, axis=1)[:, None]


def ruido(p, e=1.):
    p = p * e
    i = np.floor(p).astype(int)
    f = p - i
    u = f * f * f * (f * (f * 6 - 15) + 10)
    sal = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = _P[(_P[(_P[(i[:, 0] + dx) & 255] + i[:, 1] + dy) & 255] + i[:, 2] + dz) & 255]
                g = (_G[h] * (f - V(dx, dy, dz))).sum(1)
                w = (u[:, 0] if dx else 1 - u[:, 0]) * (u[:, 1] if dy else 1 - u[:, 1]) * (u[:, 2] if dz else 1 - u[:, 2])
                sal = sal + g * w
    return sal


def blanda(nombre, f, lo, hi, paso, mat, pos=(0, 0, 0), rot=None, afina=0):
    """Convierte una distancia f(puntos) en una malla."""
    import openvdb as vdb
    lo, hi = np.array(lo, float) - 3 * paso, np.array(hi, float) + 3 * paso
    n = np.ceil((hi - lo) / paso).astype(int) + 1
    a = np.empty(n, np.float32)
    ys, zs = lo[1] + np.arange(n[1]) * paso, lo[2] + np.arange(n[2]) * paso
    Y, Z = np.meshgrid(ys, zs, indexing='ij')
    q = np.empty((n[1] * n[2], 3))
    q[:, 1], q[:, 2] = Y.ravel(), Z.ravel()
    por = max(1, int(400000 // (n[1] * n[2])))
    for k in range(0, n[0], por):
        xs = lo[0] + np.arange(k, min(n[0], k + por)) * paso
        pp = np.tile(q, (len(xs), 1))
        pp[:, 0] = np.repeat(xs, len(q))
        a[k:k + len(xs)] = f(pp).reshape(len(xs), n[1], n[2])
    a[[0, -1]] = a[:, [0, -1]] = a[:, :, [0, -1]] = paso * 3
    g = vdb.FloatGrid(paso * 3)
    g.copyFromArray(np.clip(a, -paso * 3, paso * 3))
    v, c = g.convertToQuads(isovalue=0.)
    v = v * paso + lo
    m = D.meshes.new(nombre)
    m.vertices.add(len(v))
    m.vertices.foreach_set('co', v.astype(np.float32).ravel())
    m.loops.add(len(c) * 4)
    m.polygons.add(len(c))
    m.loops.foreach_set('vertex_index', c.astype(np.int32).ravel())
    m.polygons.foreach_set('loop_start', np.arange(0, len(c) * 4, 4, dtype=np.int32))
    m.update(calc_edges=True)
    b = bmesh.new()
    b.from_mesh(m)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(m)
    b.free()
    o = pon(nombre, m, mat, pos, rot)
    if afina:
        s = o.modifiers.new('afina', 'SMOOTH')
        s.factor, s.iterations = .5, afina
    return o
