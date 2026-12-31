# Saca las imágenes de oficina.blend.
#   blender -b oficina.blend -P retratar.py -- <carpeta> <qué> <ancho> <muestras> [noche] [x0,y0,x1,y1] [nombre]
#   qué: todo | mascara | datos | puesto:<id> | ver:<x>,<y>,<z>,<ancho en metros>
import json, math, os, sys, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Matrix, Vector
from bpy_extras.object_utils import world_to_camera_view
from base import hx, MATS

EL, AZ = math.radians(34.5), math.radians(-45)      # la cámara mira desde el frente derecho, como en una maqueta
HACIA = Vector((math.cos(EL) * math.cos(AZ), math.cos(EL) * math.sin(AZ), math.sin(EL)))
DER = Vector((-math.sin(AZ), math.cos(AZ), 0))
ARR = HACIA.cross(DER)
D = bpy.data


def ocultar(quedan):
    for c in D.collections:
        if c.name.startswith('s-'):
            for o in c.objects: o.hide_render = c.name[2:] not in quedan


def limites(objs):
    lo, hi = [1e9, 1e9], [-1e9, -1e9]
    for o in objs:
        if o.hide_render or o.name.startswith('suelo'): continue
        for v in o.bound_box:
            p = o.matrix_world @ Vector(v)
            for i, e in enumerate((DER, ARR)):
                k = p.dot(e); lo[i], hi[i] = min(lo[i], k), max(hi[i], k)
    return lo, hi


def camara(lo, hi, ancho, margen=(.02, .02, .02, .02)):
    """Una cámara sin fuga: lo que está lejos mide lo mismo. Así las pantallas se pueden pintar encima, exactas."""
    e = bpy.context.scene
    w, h = hi[0] - lo[0], hi[1] - lo[1]
    lo, hi = [lo[0] - margen[0] * w, lo[1] - margen[3] * w], [hi[0] + margen[2] * w, hi[1] + margen[1] * w]
    w, h = hi[0] - lo[0], hi[1] - lo[1]
    c = D.cameras.new('camara'); o = D.objects.new('camara', c); e.collection.objects.link(o); e.camera = o
    c.type, c.sensor_fit, c.ortho_scale, c.clip_end = 'ORTHO', 'HORIZONTAL', w, 200
    o.location = DER * (lo[0] + hi[0]) / 2 + ARR * (lo[1] + hi[1]) / 2 + HACIA * 60
    o.rotation_euler = Matrix((DER, ARR, HACIA)).transposed().to_euler()
    e.render.resolution_x = ancho; e.render.resolution_y = int(round(ancho * h / w / 2)) * 2; e.render.resolution_percentage = 100
    bpy.context.view_layer.update()
    return o


def luz(tipo, nombre, donde, energia, color='#ffffff', hacia=None, **k):
    l = D.lights.new(nombre, tipo); l.energy = energia; l.color = hx(color)[:3]
    for a, b in k.items(): setattr(l, a, b)
    o = D.objects.new(nombre, l); bpy.context.scene.collection.objects.link(o); o.location = donde
    if hacia is not None: o.rotation_euler = Vector(hacia).to_track_quat('-Z', 'Y').to_euler()
    return o


def ambiente(noche, luces, puestos=(), px=3.6, py=3.45):
    e = bpy.context.scene
    w = D.worlds.new('cielo'); e.world = w; w.use_nodes = True
    f = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    f.inputs[0].default_value = hx('#3a2036') if noche else hx('#fff5ee'); f.inputs[1].default_value = .55 if noche else .78
    if noche:
        luz('SUN', 'luna', (0, 0, 9), .8, '#c9a9c8', (.55, .5, -1.1), angle=math.radians(6))
    else:
        luz('SUN', 'sol', (0, 0, 9), 3.9, '#ffe9d2', (.66, .52, -1.02), angle=math.radians(5))
        luz('AREA', 'cielo claro', (5, -7, 14), 900, '#fff1ea', (.1, .15, -1), shape='DISK', size=12)
    if noche:                                     # una luz cálida sobre cada puesto
        for n, c, r in puestos:
            luz('AREA', 'l techo', (c * px + px / 2, -r * py - 1.45, 3.1), 46, '#ffcb94', (0, 0, -1), shape='DISK', size=.7, spread=math.radians(105))
    for p, tipo, d in luces:
        k = {'mesa': (6, .05), 'arco': (17, .09), 'pie': (15, .12), 'softbox': (30, .4)}[tipo]
        if tipo == 'softbox':
            luz('AREA', 'l softbox', p, 16 if noche else 9, '#fff0df', d, shape='SQUARE', size=.6)
        else:
            luz('POINT', 'l ' + tipo, p, k[0] * (3.2 if noche else .55), '#ffc98a', shadow_soft_size=k[1])
    for m in D.materials:                         # de noche se encienden los bombillos y las pantallas
        if noche and m.name == 'cielo ventana':
            next(n for n in m.node_tree.nodes if n.type == 'EMISSION').inputs[1].default_value = .035
        b = next((n for n in (m.node_tree.nodes if m.node_tree else []) if n.type == 'BSDF_PRINCIPLED'), None)
        if b and noche:
            s = b.inputs['Emission Strength']
            if m.name.startswith('pantalla tela'): s.default_value = 2.2
            elif m.name == 'corte': b.inputs['Emission Color'].default_value = hx('#7a2239'); s.default_value = .12
            elif m.name == 'pantalla': b.inputs['Emission Color'].default_value = hx('#3a2a2c'); s.default_value = .25


def calidad(n, veloz=False):
    e = bpy.context.scene; e.render.engine = 'CYCLES'; c = e.cycles
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = 'GPU', n, True, .02
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    try: c.denoising_use_gpu = True
    except Exception: pass
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 7, 4, 3, 4, 8
    c.sample_clamp_indirect = 6; c.film_transparent_glass = True if hasattr(c, 'film_transparent_glass') else False
    e.render.film_transparent = True; e.render.use_persistent_data = False
    e.view_settings.view_transform = 'AgX'; e.view_settings.look = 'AgX - Medium High Contrast'; e.view_settings.exposure = 0
    e.render.image_settings.file_format = 'PNG'; e.render.image_settings.color_mode = 'RGBA'; e.render.image_settings.compression = 15


def recortes():
    """Rojo donde se ve una pantalla y verde donde se ve la línea del piso; lo demás, negro. Sirve para pintar encima sin tapar a nadie."""
    def plano(n, color):
        m = D.materials.new(n); m.use_nodes = True; m.node_tree.nodes.clear()
        a, b = m.node_tree.nodes.new('ShaderNodeEmission'), m.node_tree.nodes.new('ShaderNodeOutputMaterial')
        a.inputs[0].default_value = color; m.node_tree.links.new(a.outputs[0], b.inputs[0]); return m
    negro, rojo, verde = plano('r negro', (0, 0, 0, 1)), plano('r rojo', (1, 0, 0, 1)), plano('r verde', (0, 1, 0, 1))
    hechas = {}
    for o in D.objects:
        if o.type not in ('MESH', 'CURVE') or not o.data: continue
        m = rojo if o.name.startswith(('PANTALLA', 'vidrio radar')) else verde if o.name.startswith(('linea', 'punta linea')) else negro
        if hechas.get(o.data.name) is None:
            hechas[o.data.name] = m; o.data.materials.clear(); o.data.materials.append(m)
            if o.type == 'MESH': o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
    e = bpy.context.scene; e.view_settings.view_transform = 'Raw'; e.view_settings.look = 'None'; e.cycles.use_denoising = False; e.cycles.max_bounces = 0; e.cycles.use_adaptive_sampling = False
    w = D.worlds.new('nada'); e.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = 0


def sombra():
    m = D.meshes.new('suelo'); s = 60
    m.from_pydata([(-s, -s, -.236), (s, -s, -.236), (s, s, -.236), (-s, s, -.236)], [], [(0, 1, 2, 3)])
    o = D.objects.new('suelo', m); bpy.context.scene.collection.objects.link(o); o.is_shadow_catcher = True
    mt = D.materials.new('suelo'); mt.use_nodes = True; m.materials.append(mt)


def datos(cam, dj, salida):
    """Dónde queda todo en la imagen, en partes de 0 a 1 desde arriba a la izquierda."""
    e = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get()
    P = lambda p: (lambda q: [round(q.x, 5), round(1 - q.y, 5)])(world_to_camera_view(e, cam, Vector(p)))
    def se_ve(p):
        d = Vector(p) + HACIA * .02
        ok, q, *_ = e.ray_cast(dg, d, HACIA, distance=80)
        return not ok
    linea, c = [], [Vector((*p, .01)) for p in dj['camino']]
    for a, b in zip(c, c[1:]):
        n = max(1, int((b - a).length / .16)); linea += [a.lerp(b, i / n) for i in range(n)]
    linea.append(c[-1])
    px, py = dj['px'], dj['py']
    s = dict(proporcion=round(e.render.resolution_x / e.render.resolution_y, 5), metro=round(1 / cam.data.ortho_scale, 5),
             pantallas={k: [P(p) for p in v] for k, v in dj['quads'].items()},
             linea=[P(p) + [int(se_ve(p) and se_ve(p + Vector((0, 0, .25))))] for p in linea],
             puestos={n: dict(centro=P((c * px + px / 2, -f * py - 1.3, .7)), frente=P((c * px + px / 2, -f * py - 2.93, 0)), letrero=P((c * px + 2.55, -f * py - 2.5, 0)),
                              suelo=[P((c * px + a * px, -f * py - b * py, 0)) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]) for n, c, f in dj['puestos']})
    json.dump(s, open(salida, 'w'), separators=(',', ':'))


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    car, que, ancho, n = a[0], a[1], int(a[2]), int(a[3]); resto = a[4:]
    noche = 'noche' in resto; borde = next((x for x in resto if x.count(',') == 3), None)
    nombre = next((x for x in resto if x != 'noche' and ',' not in x), que.replace(':', '-').split(',')[0] + ('-noche' if noche else ''))
    reg = open(os.path.join(car, nombre + '.log'), 'w', encoding='utf8', buffering=1); sys.stdout = sys.stderr = reg
    try:
        t0 = time.time(); e = bpy.context.scene; dj = json.load(open(os.path.join(car, 'oficina.json'))); calidad(n); sombra()
        luces = dj['luces']
        if que.startswith('ver:'):
            x, y, z, w = map(float, que[4:].split(',')); q = Vector((x, y, z)); u, v = q.dot(DER), q.dot(ARR)
            cam = camara((u - w / 2, v - w * .36), (u + w / 2, v + w * .36), ancho, (0, 0, 0, 0))
        else:
            cam = camara(*limites([o for o in e.objects if o.type in ('MESH', 'CURVE')]), ancho, (.012, .012, .03, .03))
        if que == 'mascara':
            D.objects['suelo'].hide_render = True; recortes()
        else: ambiente(noche, luces, dj['puestos'], dj['px'], dj['py'])
        if borde:
            x0, y0, x1, y1 = map(float, borde.split(',')); r = e.render; r.use_border = r.use_crop_to_border = True
            r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, 1 - y1, 1 - y0
        if que in ('todo', 'datos') and not borde: datos(cam, dj, os.path.join(car, 'coordenadas.json'))
        if que != 'datos':
            e.render.filepath = os.path.join(car, nombre + '.png'); bpy.ops.render.render(write_still=True)
        print(nombre, e.render.resolution_x, 'x', e.render.resolution_y, 'en', round(time.time() - t0, 1), 's')
    except Exception:
        traceback.print_exc()
    print('FIN'); reg.close()
