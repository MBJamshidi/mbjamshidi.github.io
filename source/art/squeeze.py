"""Makes the scene pictures lighter without a visible change. Run once on each new picture:

    python art/squeeze.py public/art/tumour-light-1280.webp ...

Rendered shadows carry faint noise in the transparent layer, and WebP stores that layer without loss, so
it can be most of the file. This rounds transparency to steps of 4 in 255. A file is replaced only if it
gets at least 15% smaller and, on the page colour, differs by less than 1 level in 255 on average.
"""
import io
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image


def on_page(picture, dark):
    page = Image.new('RGBA', picture.size, (10, 15, 26, 255) if dark else (255, 255, 255, 255))
    return np.asarray(Image.alpha_composite(page, picture).convert('RGB'), int)


def squeeze(name):
    before = Image.open(name).convert('RGBA')
    px = np.asarray(before).copy()
    a = np.clip(np.round(px[..., 3] / 4.0) * 4, 0, 255)
    a[a > 251] = 255
    px[..., 3] = a
    out = io.BytesIO()
    Image.fromarray(px).save(out, 'webp', quality=92, method=6)
    dark = '-dark-' in name
    change = np.abs(on_page(before, dark) - on_page(Image.open(out).convert('RGBA'), dark)).mean()
    old, new = os.path.getsize(name), len(out.getvalue())
    good = new < 0.85 * old and change < 1
    if good:
        with open(name, 'wb') as f:
            f.write(out.getvalue())
    return f'{os.path.basename(name)}: {old // 1024} -> {new // 1024} KB, difference {change:.2f}{"" if good else ", kept as it was"}', old, new if good else old


if __name__ == '__main__':
    with ProcessPoolExecutor(4) as pool:
        rows = list(pool.map(squeeze, sys.argv[1:]))
    print('\n'.join(r[0] for r in rows))
    print(f'Total: {sum(r[1] for r in rows) // 1024} -> {sum(r[2] for r in rows) // 1024} KB')
