# El objeto de cada quien, para su retrato redondo.
#   blender -b --factory-startup -P objetos.py -- <carpeta> <lado> <muestras>
import os, sys, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from base import *
from muebles import *
from muebles import T
from piezas import *
import retratar as R

DE_FRENTE = -118
def simon(): telescopio()
def greta(): carrete(.18, .035, giros(82, 0, 0), (0, 0, .18))
def iris(): barras((0, 0, 0), 0, 1)
def abril(): calendario((0, 0, 0), 0, 1)
def olmo(): cuaderno((0, 0, 0), 180); lapiz((.2, .02, 0), 78)
def tomas(): maquina((0, 0, 0), 180)
def vera(): claqueta((0, 0, 0), None)
def luna(): aro_luz((0, 0, 0), 0, 1.32)
def julia(): megafono((0, 0, .12), giros(14, 0, 40), 1)
def pipe(): burbuja(.3, .19, 'lacado', (.03, 0, .1), None, 1); burbuja(.2, .13, 'buclerosa', (-.13, .09, .0), None, -1)
def tu(): butaca()
# de los muy altos solo interesa la parte de arriba: (cuánto mide el cuadro, a qué altura queda el centro)
ARRIBA = {'simon': (.95, 1.42), 'luna': (.6, 1.32)}

if __name__ == '__main__':
    car, lado, n = (sys.argv[sys.argv.index('--') + 1:] + [])[:3]
    reg = open(os.path.join(car, 'objetos.log'), 'w', encoding='utf8', buffering=1); sys.stdout = sys.stderr = reg
    try:
        for o in list(D.objects): D.objects.remove(o, do_unlink=True)
        e = bpy.context.scene; R.calidad(int(n)); R.ambiente(False, [])
        fijos = set(o.name for o in e.objects)
        for q in ('simon', 'greta', 'iris', 'abril', 'olmo', 'tomas', 'vera', 'luna', 'julia', 'pipe', 'tu'):
            try:
                t = time.time()
                with lugar(0, 0, 0, DE_FRENTE if q not in ('tomas', 'olmo') else DE_FRENTE + 0): globals()[q]()
                bpy.context.view_layer.update()
                suyos = [o for o in e.objects if o.name not in fijos]
                if q in ARRIBA:
                    m, z = ARRIBA[q]; c = Vector((0, 0, z)); cx, cy = c.dot(R.DER), c.dot(R.ARR)
                else:
                    lo, hi = R.limites([o for o in suyos if o.type in ('MESH', 'CURVE')]); m = max(hi[0] - lo[0], hi[1] - lo[1]) * 1.42; cx, cy = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2
                R.camara((cx - m / 2, cy - m / 2), (cx + m / 2, cy + m / 2), int(lado), (0, 0, 0, 0))
                e.render.resolution_y = int(lado); e.render.filepath = os.path.join(car, 'o-' + q + '.png'); bpy.ops.render.render(write_still=True)
                print(q, round(time.time() - t, 1), 's')
            except Exception: traceback.print_exc()
            for o in list(e.objects):
                if o.name not in fijos: D.objects.remove(o, do_unlink=True)
    except Exception: traceback.print_exc()
    print('FIN')
