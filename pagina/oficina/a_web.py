# Pasa los renders a la web: python a_web.py <carpeta de renders> <pagina/public/oficina>
import os, sys
import numpy as np
from PIL import Image
de, a = sys.argv[1:3]; os.makedirs(os.path.join(a, 'objetos'), exist_ok=True)
for n in ('dia', 'noche'):
    f = os.path.join(de, f'final-{n}.png')
    if not os.path.exists(f): print('falta', n); continue
    i = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32).copy(); h, w = i.shape[:2]
    # la sombra se desvanece antes del borde del cuadro
    x = np.minimum(np.arange(w), w - 1 - np.arange(w)) / (w * .035); y = np.minimum(np.arange(h), h - 1 - np.arange(h)) / (h * .035)
    borde = np.clip(x, 0, 1)[None, :] * np.clip(y, 0, 1)[:, None]; s = i[..., 3] < 250
    i[..., 3] = np.where(s, i[..., 3] * borde, i[..., 3]); im = Image.fromarray(i.astype(np.uint8))
    im.save(os.path.join(a, f'{n}-grande.webp'), quality=84, method=5, alpha_quality=80); im.resize((1920, round(1920 * h / w)), Image.LANCZOS).save(os.path.join(a, f'{n}.webp'), quality=84, method=5, alpha_quality=80)
m = np.asarray(Image.open(os.path.join(de, 'final-mascara.png')).convert('RGB'))[..., 0]
p = np.zeros((*m.shape, 4), np.uint8); p[..., :3] = 255; p[..., 3] = m
Image.fromarray(p).resize((1920, round(1920 * m.shape[0] / m.shape[1])), Image.LANCZOS).save(os.path.join(a, 'pantallas.webp'), quality=60, alpha_quality=90, method=5)
for q in 'simon greta iris abril olmo tomas vera luna julia pipe tu'.split():
    i = Image.open(os.path.join(de, f'o-{q}.png')); l = i.width; k = {'olmo': .74, 'simon': .92, 'luna': 1}.get(q, .86); b = l * (1 - k) / 2
    i.crop((round(b), round(b), round(l - b), round(l - b))).resize((256, 256), Image.LANCZOS).save(os.path.join(a, 'objetos', q + '.webp'), quality=86, method=5)
