# La gente de la maqueta: proporciones de verdad, ropa y pelo aparte, y una postura distinta para cada oficio.
# Mira hacia +Y; su derecha es +X. Las medidas son metros de una persona de 1,70.
import math
import numpy as np
from mathutils import Matrix
from base import V, bloque, blanda, cil, cono, giro, huevo, lugar, material, quita, ruido, tubo, une, PILA, bola


def _u(v):
    return v / (np.linalg.norm(v) + 1e-9)


def dobla(a, t, l1, l2, polo):
    """Codo o rodilla: dónde se dobla para que la mano o el pie lleguen a t."""
    d = t - a
    L = min(np.linalg.norm(d), (l1 + l2) * .9985)
    n = _u(d)
    x = (l1 * l1 - l2 * l2 + L * L) / (2 * L)
    q = _u(polo - (polo @ n) * n)
    return a + n * x + q * math.sqrt(max(l1 * l1 - x * x, 0)), a + n * L


def tela(color, grano=.3, pelusa=.3):
    return material(f'tela {color}', color, rug=.86, pelusa=pelusa, grano=grano, fino=520, brillo=.25)


def persona(nombre, cadera, inclina=6, torso=0, manos=None, pies=None, mirada=(0, -14, 0), palmas=None, sexo='f', piel='#d9a27e', pelo=('bob', '#2a1a16'),
            arriba=('sueter', '#6b1630'), abajo='#2b2024', zapatos='#efe6dd', dentro='#f3ece4', extra=(), talla=1., rodillas=None, codos=None):
    m = sexo == 'm'
    hom, cad, pecho = (.17, .08, 0) if m else (.15, .086, 1)
    C = V(*cadera)
    Rt = giro('z', torso) @ giro('x', -inclina)          # columnas: derecha, frente, arriba del torso
    der, fre, arr = Rt[:, 0], Rt[:, 1], Rt[:, 2]
    largo = .535 if m else .5
    base = C + arr * largo
    H = [base - arr * .06 + der * hom * s for s in (1, -1)]
    K = [C + V(cad * s, 0, 0) for s in (1, -1)]
    Rh = giro('z', torso + mirada[0]) @ giro('x', mirada[1]) @ giro('y', mirada[2])
    cab = base + arr * .055 + Rh[:, 2] * .115 + Rh[:, 1] * .012
    mano, codo, pie, rod = [], [], [], []
    for i, s in enumerate((1, -1)):
        t = V(*(manos[i] if manos else (.2 * s, .1, .8)))
        e, t = dobla(H[i], t, .285, .25, V(*(codos[i] if codos else (.75 * s, -.55, -.7))))
        codo.append(e); mano.append(t)
        t = V(*(pies[i] if pies else (.1 * s, .02, .075)))
        r, t = dobla(K[i], t, .43, .415, V(*(rodillas[i] if rodillas else (.12 * s, 1, .25))))
        rod.append(r); pie.append(t)

    PILA.append(PILA[-1] @ Matrix.Scale(talla, 4))
    pm = material(f'piel {piel}', piel, rug=.5, piel=.16, brillo=.35)

    def tronco(p, g, falda=0.):
        d = une(huevo(p, C + arr * (.34 if m else .325) - fre * .004, V(.152 if m else .131, .108 if m else .094, .19) + g, Rt), huevo(p, C + arr * .165, V(.132 if m else .112, .094 if m else .082, .15) + g, Rt), .07)
        d = une(d, huevo(p, C + arr * (.03 - falda), V(.152 if m else .163, .112, .115) + g, Rt), .07)
        d = une(d, cono(p, H[0], H[1], .044 + g, .044 + g), .07)
        for s in (0, 1):
            d = une(d, cono(p, base + arr * .02, H[s], .046 + g * .7, .044 + g), .045)
            if pecho:
                d = une(d, huevo(p, C + arr * .315 + fre * .07 + der * .062 * (1, -1)[s], V(.058, .05, .056) + g, Rt), .035)
        return d

    def brazo(p, i, g, punta=1.):
        fin = codo[i] + (mano[i] - codo[i]) * punta
        return une(cono(p, H[i], codo[i], (.046 if m else .039) + g, (.038 if m else .033) + g), cono(p, codo[i], fin, (.04 if m else .035) + g, (.029 if m else .025) + g * (1 if punta > .9 else .8)), .018)

    def pierna(p, i, g, bota=0.):
        return une(cono(p, K[i], rod[i], (.088 if m else .09) + g, .057 + g), cono(p, rod[i], pie[i] + V(0, 0, .012), .056 + g, .037 + g + bota), .03)

    def limites(ptos, r):
        a = np.array(ptos)
        return a.min(0) - r, a.max(0) + r

    # — piel: cara, cuello y manos —
    def cabeza(p):
        q = (p - cab) @ Rh
        d = une(huevo(q, V(0, -.012, .03), V(.073, .092, .08)), huevo(q, V(0, .024, -.034), V(.056, .064, .08)), .035)
        d = une(d, huevo(q, V(0, .05, -.094), V(.03, .027, .023)), .035)
        for s in (1, -1):
            d = une(d, huevo(q, V(.034 * s, .058, -.026), V(.026, .024, .022)), .022)
            d = quita(d, huevo(q, V(.029 * s, .097, .008), V(.018, .017, .011)), .014)
            d = une(d, huevo(q, V(.029 * s, .0725, .004), V(.0135, .0135, .012)), .005)
            d = une(d, huevo(q, V(.075 * s, -.006, -.006), V(.0085, .019, .03)), .006)
        d = une(d, cono(q, V(0, .083, .012), V(0, .1005, -.028), .0065, .0115), .014)
        d = une(d, huevo(q, V(0, .087, -.06), V(.02, .0095, .0095)), .012)
        return une(d, cono(p, base - arr * .03, cab - Rh[:, 2] * .035 - Rh[:, 1] * .018, .056 if m else .047, .053 if m else .044), .02)
    lo, hi = limites([cab, base], .135)
    blanda(nombre + ' cabeza', cabeza, lo, hi, .0045, pm, afina=2)
    q = Matrix([[*Rh[0], cab[0]], [*Rh[1], cab[1]], [*Rh[2], cab[2]], [0, 0, 0, 1]])
    PILA.append(PILA[-1] @ q)
    ojo, ceja, boca = material('ojos', '#20120f', rug=.2), material(f'ceja {pelo[1]}', pelo[1], rug=.8), material(f'boca {piel}', '#a5544c' if piel > '#a' else '#6d332c', rug=.45)
    for s in (1, -1):
        bola(nombre + ' ojo', .0105, ojo, (.029 * s, .0775, .0025), (1.05, .85, .52), n=16)
        tubo(nombre + ' ceja', [(.013 * s, .0885, .0215), (.029 * s, .0865, .0265), (.045 * s, .0745, .0215)], .0024, ceja)
    tubo(nombre + ' boca', [(-.018, .088, -.0605), (0, .0955, -.0595), (.018, .088, -.0605)], .0038, boca)
    PILA.pop()

    for i, s in enumerate((1, -1)):
        d0 = _u(mano[i] - codo[i])
        nor, dedo = palmas[i] if palmas else ((0, 0, -1), None)
        nor = V(*nor)
        dd = _u(V(*dedo)) if dedo else _u(d0 - (d0 @ nor) * nor * .8)
        nor = _u(nor - (nor @ dd) * dd)
        lado = np.cross(dd, nor)
        W, Rm = mano[i], np.stack([lado, dd, nor], 1)

        def manita(p, W=W, dd=dd, nor=nor, lado=lado, Rm=Rm, s=s, i=i, d0=d0):
            d = une(cono(p, codo[i] + (W - codo[i]) * .6, W, .028, .0225 if m else .02), huevo(p, W + dd * .048, V(.038, .05, .0155), Rm), .016)
            for k, x in enumerate((-.027, -.009, .009, .026)):
                a = W + dd * .084 + lado * x
                b = a + _u(dd + nor * .35) * .034
                c = b + _u(dd + nor * 1.1) * (.032 - abs(k - 1.6) * .004)
                d = une(d, une(cono(p, a, b, .0088, .008), cono(p, b, c, .008, .0066), .003), .0045)
            t = W + dd * .03 - lado * .034 * s * (1 if (nor[2] <= 0) else -1)
            return une(d, cono(p, t, t + _u(dd * .8 - lado * .55 * s * (1 if (nor[2] <= 0) else -1) + nor * .5) * .05, .0115, .0078), .012)
        lo, hi = limites([W, W + dd * .1, W + (codo[i] - W) * .4], .06)
        blanda(nombre + ' mano', manita, lo, hi, .004, pm, afina=1)

    # — ropa —
    tipo, color = arriba[0], arriba[1]
    pliegue = lambda p, a=.0045: a * ruido(p * V(1, 1, 1.7), 11) + a * .5 * ruido(p, 27)
    tl = tela(color)
    corta = .52 if tipo == 'camiseta' else .97
    g = {'sueter': .017, 'camiseta': .013, 'camisa': .013, 'saco': .021}[tipo]

    def superior(p):
        d = tronco(p, g, .035)
        for i in (0, 1):
            d = une(d, brazo(p, i, g + (.004 if tipo in ('sueter', 'camiseta') else 0), corta if tipo != 'camiseta' else .02), .03)
        q = (p - C) @ Rt
        d = np.maximum(d, -(q[:, 2] + (.085 if tipo != 'saco' else .13)))                       # el ruedo
        d = quita(d, cono(p, base + arr * .02 + fre * .012, base + arr * .2 + fre * .02, .062 if tipo != 'sueter' else .056, .075), .006)  # el cuello
        if tipo in ('saco', 'camisa'):
            v = (q[:, 2] - (.2 if tipo == 'saco' else .36)) * (.24 if tipo == 'saco' else .3)
            d = np.maximum(d, -np.maximum(np.abs(q[:, 0]) - v, .02 - q[:, 1]))
        return d + pliegue(p)
    pts = [C - arr * .13, base, *H, *codo, *mano]
    lo, hi = limites(pts, .13)
    blanda(nombre + ' ' + tipo, superior, lo, hi, .0075, tl, afina=3)
    if tipo in ('saco', 'camisa'):
        blanda(nombre + ' por dentro', lambda p: np.maximum(quita(tronco(p, .007), cono(p, base + arr * .02 + fre * .012, base + arr * .2 + fre * .02, .056, .072), .006), (.14 if tipo == 'saco' else .3) - ((p - C) @ Rt)[:, 2]), *limites([C, base, *H], .13), .0085, tela(dentro) if tipo == 'saco' else pm, afina=2)
    if tipo == 'saco':  # solapas
        for s in (1, -1):
            pa, pb = C + arr * .2 + fre * .122 + der * .012 * s, base - arr * .0 + fre * .028 + der * .066 * s
            mm = (pa + pb) / 2 + fre * .03 + der * .02 * s
            blanda(nombre + ' solapa', lambda p: une(cono(p, pa, mm, .008, .022), cono(p, mm, pb, .022, .02), .02), *limites([pa, pb, mm], .04), .005, tl, afina=1)
    if tipo == 'sueter':  # cuello tejido
        blanda(nombre + ' cuello', lambda p: np.abs(cono(p, base - arr * .012 + fre * .006, base + arr * .03 + fre * .012, .063 if m else .055, .058 if m else .05)) - .007, *limites([base], .1), .005, tl, afina=1)
        o = None

    ancho = .008

    def inferior(p):
        d = huevo(p, C + arr * .0, V(.158 if m else .17, .118, .118), Rt)
        for i in (0, 1):
            d = une(d, pierna(p, i, .013, ancho), .035)
        q = (p - C) @ Rt
        d = np.maximum(d, q[:, 2] - .1)
        for i in (0, 1):
            d = np.maximum(d, -((p - pie[i]) @ _u(rod[i] - pie[i]) + .012)) if False else d
        return d + .9 * pliegue(p)
    lo, hi = limites([C, *rod, *pie, *K], .15)
    blanda(nombre + ' pantalon', inferior, lo, hi, .0085, tela(abajo), afina=3)

    zm, sm = material(f'zapato {zapatos}', zapatos, rug=.45, barniz=.2), material('suela', '#f4efe9', rug=.6)
    for i, s in enumerate((1, -1)):
        f = _u(V(rod[i][0] - C[0] - cad * s, rod[i][1] - C[1], 0) * .3 + V(.12 * s, 1, 0))
        l = V(f[1], -f[0], 0)
        o0 = V(pie[i][0], pie[i][1], pie[i][2] - .072)
        Rz = np.stack([l, f, V(0, 0, 1)], 1)
        blanda(nombre + ' zapato', lambda p: np.maximum(une(une(huevo(p, o0 + f * .1 + V(0, 0, .034), V(.045, .1, .04), Rz), huevo(p, o0 - f * .012 + V(0, 0, .045), V(.04, .06, .058), Rz), .04), cono(p, o0 + V(0, 0, .05), o0 + V(0, 0, .1), .043, .041), .03), -(p[:, 2] - o0[2] - .012)), *limites([o0, o0 + f * .2, o0 + V(0, 0, .11)], .06), .006, zm, afina=2)
        blanda(nombre + ' suela', lambda p: np.maximum(huevo(p, o0 + f * .055 + V(0, 0, .01), V(.049, .15, .05), Rz), np.abs(p[:, 2] - o0[2] - .01) - .01), *limites([o0 - f * .09, o0 + f * .21], .05), .006, sm, afina=1)

    # — pelo —
    est, pc = pelo
    if est != 'calvo':
        hm = material(f'pelo {pc}', pc, rug=.46, grano=.25, fino=240, brillo=.55, pelusa=.15)
        r = np.random.RandomState(abs(hash(est)) % 999 if False else 11)
        motas = [(_u(V(*r.normal(size=3)) + V(0, -.35, .55)), r.uniform(.024, .034)) for _ in range(120)]

        def cabello(p):
            q = (p - cab) @ Rh
            x, y, z = q.T
            gr = {'corto': .0085, 'bob': .019, 'largo': .017, 'mono': .0095, 'cola': .0095, 'rizos': .012, 'medio': .018}[est]
            d = huevo(q, V(0, -.014, .033), V(.073, .092, .08) + gr)
            if est == 'corto':
                d = une(d, huevo(q, V(0, .006, .088), V(.056, .074, .032)), .03) + .0035 * ruido(q, 70)
            if est == 'bob':
                d = une(d, huevo(q, V(0, -.022, -.03), V(.099, .094, .105)), .04)
            if est == 'medio':
                d = une(d, une(huevo(q, V(0, -.03, -.045), V(.097, .088, .115)), huevo(q, V(0, -.05, -.12), V(.09, .062, .075)), .04), .04)
            if est == 'largo':
                e = une(cono(q, V(0, -.045, .0), V(0, -.075, -.14), .088, .08), cono(q, V(0, -.075, -.14), V(0, -.105, -.31), .08, .05), .04)
                d = une(d, np.maximum(e, np.abs(y + .07 + (-z) * .1) - .052), .035)
            if est == 'rizos':
                for c, rr in motas:
                    if c[2] > -.25 and not (c[1] > .55 and c[2] < .45):
                        d = une(d, np.sqrt(((q - V(0, -.014, .036) - c * V(.082, .1, .094)) ** 2).sum(1)) - rr, .007)
            corte = {'corto': -.05, 'bob': -.108, 'medio': -.185, 'largo': -.36, 'mono': -.07, 'cola': -.07, 'rizos': -.06}[est]
            d = np.maximum(d, corte - z)
            cara = huevo(q, V(0, .1, -.052), V(.063 if est in ('bob', 'largo', 'medio') else .074, .07, .112))
            if est in ('corto', 'mono', 'cola', 'rizos'):
                cara = np.minimum(cara, huevo(q, V(0, .045, -.075), V(.1, .06, .072)))      # deja libres las orejas
            d = quita(d, cara, .012)
            if est in ('bob', 'largo', 'medio'):
                d = quita(d, huevo(q, V(0, .07, -.12), V(.052, .07, .1)), .01)
                d = quita(d, np.abs(x - .018) - .0002 + np.maximum(.075 - z, 0) + np.maximum(-y - .05, 0), .006)   # la raya
            if est == 'mono':
                d = une(d, huevo(q, V(0, -.062, .122), V(.043, .043, .038)), .01)
            if est == 'cola':
                d = une(d, une(cono(q, V(0, -.098, .052), V(0, -.142, .02), .02, .032), cono(q, V(0, -.142, .02), V(0, -.128, -.16), .032, .01), .02), .008)
            ang = np.arctan2(x, -y - .01)
            onda = np.sin(46 * ang + 5 * ruido(q, 13)) if est in ('bob', 'largo', 'medio', 'corto') else np.sin(260 * x + 6 * ruido(q, 14))
            return d + (.0016 * onda if est != 'rizos' else 0) + .002 * ruido(q, 30)
        lo, hi = limites([cab, cab - Rh[:, 2] * (.36 if est == 'largo' else .17 if est == 'medio' else .06) - Rh[:, 1] * (.05 if est == 'largo' else 0)], .165)
        blanda(nombre + ' pelo', cabello, lo, hi, .0045, hm, afina=1)

    PILA.append(PILA[-1] @ q)
    for x in extra:
        if x[0] == 'barba':
            pass
        if x[0] == 'gafas':
            gm = material(f'gafas {x[1]}', x[1], rug=.25, barniz=.4)
            for s in (1, -1):
                tubo(nombre + ' gafas', [(.0295 * s + .0185 * math.cos(a), .0985 - abs(.0295 * s + .0185 * math.cos(a)) * .12, .004 + .0165 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 13)[:-1]], .0021, gm, cerrado=True)
                tubo(nombre + ' pata', [(.047 * s, .093, .006), (.0745 * s, .05, .008), (.0785 * s, -.005, .006)], .0016, gm)
            tubo(nombre + ' puente', [(-.011, .097, .008), (0, .1, .01), (.011, .097, .008)], .0018, gm)
        if x[0] == 'audifonos':
            am, cm = material(f'audifono {x[1]}', x[1], rug=.35, barniz=.3), material('almohadilla', '#2a1a1e', rug=.8)
            tubo(nombre + ' diadema', [(.099 * math.sin(a), -.012, .02 + .112 * math.cos(a)) for a in np.linspace(-1.55, 1.55, 11)], .0085, am)
            for s in (1, -1):
                cil(nombre + ' copa', .036, .024, am, (.088 * s, -.01, -.004), Matrix.Rotation(math.radians(90 * s), 4, 'Y'), canto=.008)
                cil(nombre + ' cojin', .034, .016, cm, (.077 * s, -.01, -.004), Matrix.Rotation(math.radians(90 * s), 4, 'Y'), canto=.007)
    PILA.pop()
    barba = next((x for x in extra if x[0] == 'barba'), None)
    if barba:
        bm = material(f'barba {barba[1]}', barba[1], rug=.6, grano=.4, fino=260)

        def pelos(p):
            q = (p - cab) @ Rh
            d = une(huevo(q, V(0, .038, -.082), V(.056, .058, .052)), huevo(q, V(0, .012, -.05), V(.069, .05, .045)), .02)
            d = quita(d, huevo(q, V(0, .1, -.05), V(.028, .03, .013)), .006)
            d = quita(d, huevo(q, V(0, .1, .02), V(.075, .07, .062)), .01)
            return np.maximum(d, q[:, 2] + .012) + .002 * ruido(q, 40)
        blanda(nombre + ' barba', pelos, *limites([cab - Rh[:, 2] * .07 + Rh[:, 1] * .03], .09), .004, bm, afina=1)
    PILA.pop()
    return dict(cabeza=cab, manos=mano)
