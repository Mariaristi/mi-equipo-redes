# Quién es quién, con qué ropa y en qué postura. Se hacen una vez y se guardan en gente.blend.
#   blender -b -P personas.py -- <salida.blend> [ids…]
import os, sys, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from base import *
from gente import persona

V1, V2, MARF, CAM, CARB, ROSA = '#541226', '#651a30', '#efe6dc', '#b98a5e', '#2b2024', '#c98f97'
TECLAS = dict(manos=((.1, .42, .778), (-.1, .42, .778)))
GENTE = {
    # de pie, con el ojo en el telescopio
    'simon': lambda: persona('simon', (0, 0, .9), 13, manos=((.075, .4, 1.53), (-.06, .56, 1.6)), pies=((.12, -.04, .075), (-.1, .16, .075)), mirada=(0, 4, 0), sexo='m', piel='#c98f6a', pelo=('corto', '#2a1a16'), arriba=('camisa', MARF), abajo='#4a3a38', zapatos='#5a3524', codos=((.9, -.1, -.6), (-.9, -.1, -.7)), palmas=(((-.2, 0, -1), (-.4, .9, .1)), ((0, 0, 1), (.2, .95, .2)))),
    # en la butaca, con la libreta en las piernas
    'greta': lambda: persona('greta', (0, .02, .53), -13, manos=((.12, .33, .7), (-.11, .37, .67)), pies=((.12, .56, .075), (-.1, .47, .075)), mirada=(6, 8, 0), piel='#e0b08f', pelo=('largo', '#5a2a1c'), arriba=('sueter', CARB), abajo=CAM, zapatos=MARF),
    # de pie, señala la gráfica
    'iris': lambda: persona('iris', (0, 0, .905), 0, torso=6, manos=((.15, .27, 1.1), (-.56, .06, 1.5)), pies=((.11, .03, .075), (-.1, -.04, .075)), mirada=(22, -2, 0), piel='#8d5a3b', pelo=('rizos', '#1d1310'), arriba=('saco', V1), abajo=MARF, zapatos=CARB, codos=((.8, -.5, -.6), (-.4, -.2, -.9)), palmas=(((-.5, -.2, .8), (-.6, .8, .1)), ((0, .9, -.3), (-.95, .1, .35)))),
    'abril': lambda: persona('abril', (0, 0, .545), 9, manos=((.15, .4, .772), (-.14, .38, .772)), pies=((.1, .36, .075), (-.13, .28, .075)), mirada=(-10, -15, 0), piel='#d9a27e', pelo=('mono', '#2a1a16'), arriba=('camisa', '#dfb8b4'), abajo=CARB, zapatos=V1, extra=[('gafas', '#8c5a2b')]),
    'olmo': lambda: persona('olmo', (0, 0, .55), 13, manos=((.1, .42, .778), (-.15, .37, .772)), pies=((.13, .38, .075), (-.13, .28, .075)), mirada=(-4, -24, 0), sexo='m', piel='#e2b596', pelo=('corto', '#a29791'), arriba=('sueter', CAM), abajo=CARB, zapatos='#5a3524', extra=[('barba', '#a29791'), ('gafas', '#3a2a22')]),
    'tomas': lambda: persona('tomas', (0, 0, .55), 7, manos=((.085, .4, .862), (-.085, .4, .862)), pies=((.13, .4, .075), (-.12, .3, .075)), mirada=(0, -17, 0), sexo='m', piel='#a86f4b', pelo=('rizos', '#20130f'), arriba=('sueter', V2), abajo='#4a3a38', zapatos=MARF),
    # tú, en el set
    'tu': lambda: persona('tu', (0, 0, .755), 1, manos=((.2, .33, 1.17), (-.13, .3, .93)), pies=((.1, .27, .3), (-.13, .33, .27)), mirada=(-3, 1, 3), piel='#d9a27e', pelo=('largo', '#2c1711'), arriba=('saco', V1), abajo='#d9c6b4', zapatos=MARF, palmas=(((-.4, .1, .9), (-.1, .8, .6)), ((.2, 0, -1), (.5, .85, 0))), codos=((.6, -.6, -.8), (-.7, -.5, -.7))),
    'vera': lambda: persona('vera', (0, 0, .555), 6, manos=((.27, .43, .782), (-.07, .43, .775)), pies=((.12, .42, .075), (-.12, .34, .075)), mirada=(4, -6, 0), piel='#c18a66', pelo=('cola', '#3a211a'), arriba=('sueter', ROSA), abajo=MARF, zapatos=V1, extra=[('audifonos', MARF)]),
    # en el pouf, con el celular
    'luna': lambda: persona('luna', (0, 0, .515), 10, manos=((.075, .3, .96), (-.075, .3, .96)), pies=((.17, .42, .075), (-.13, .48, .075)), mirada=(0, -17, 0), piel='#e6bb9c', pelo=('largo', '#8a5a36'), arriba=('camiseta', MARF), abajo=V1, zapatos=MARF, codos=((.7, -.3, -.9), (-.7, -.3, -.9)), palmas=(((-.75, .1, .6), (-.35, .5, .8)), ((.75, .1, .6), (.35, .5, .8)))),
    'julia': lambda: persona('julia', (0, 0, .555), 7, pies=((.11, .38, .075), (-.13, .3, .075)), mirada=(5, -13, 0), piel='#7d4c32', pelo=('mono', '#1a100d'), arriba=('saco', MARF), dentro=V1, abajo=CARB, zapatos=CAM, **TECLAS),
    # en el sofá, con el computador en las piernas
    'pipe': lambda: persona('pipe', (0, 0, .59), -9, manos=((.1, .37, .74), (-.1, .37, .74)), pies=((.14, .52, .075), (-.15, .44, .075)), mirada=(0, -13, 0), sexo='m', piel='#dca882', pelo=('corto', '#4a2c1c'), arriba=('camisa', '#8a5a44'), abajo=MARF, zapatos=CARB, extra=[('barba', '#4a2c1c')]),
}

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    reg = open(a[0] + '.log', 'w', encoding='utf8', buffering=1); sys.stdout = sys.stderr = reg
    try:
        for o in list(D.objects): D.objects.remove(o, do_unlink=True)
        cols = set()
        for k in a[1:] or GENTE:
            t = time.time(); antes = set(o.name for o in D.objects); GENTE[k]()
            c = D.collections.new('p-' + k); cols.add(c)
            for o in D.objects:
                if o.name not in antes: c.objects.link(o)
            print(k, round(time.time() - t, 1), 's', sum(len(o.data.polygons) for o in c.objects if o.type == 'MESH'), 'caras')
        bpy.data.libraries.write(a[0], cols, fake_user=True)
    except Exception:
        traceback.print_exc()
    print('FIN'); reg.close()
