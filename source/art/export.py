# Turns the rendered scenes into the WebP files the site uses.
# Usage: python art/export.py <folder with {name}-{theme}.png>
import os
import sys

from PIL import Image

SRC, OUT = sys.argv[1], "public/art"
NAMES = "hero brain cell tumour reactor grid offshore microrobot arm humanoid motor coax bridge heart".split()
os.makedirs(OUT, exist_ok=True)
for name in NAMES:
    hero = name == "hero"
    for theme in ("dark", "light"):
        im = Image.open(f"{SRC}/{name}-{theme}.png").convert("RGBA")
        for w in (1000, 1800) if hero else (720, 1280):
            size = (w, round(w * (0.65 if hero else 0.8125)))
            im.resize(size, Image.LANCZOS).save(f"{OUT}/{name}-{theme}-{w}.webp", quality=80, alpha_quality=88, method=5)

# Method scenes are rendered through blender/method_diagrams.py.
for name in ('pai', 'pinn', 'hinn', 'iot', 'iiot', 'iobnt', 'network'):
    for theme in ('light', 'dark'):
        path = f'{SRC}/method-{name}-{theme}.png'
        if os.path.exists(path):
            Image.open(path).convert('RGBA').save(f'{OUT}/method-{name}-{theme}.webp', quality=85, alpha_quality=94, method=5)
