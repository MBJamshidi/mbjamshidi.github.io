# Makes the 1200 x 630 share pictures in public/og.
# Usage: python art/og.py   (needs pillow and fonttools with brotli)
import glob
import io
import os

import yaml
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630


def face(size, weight):
    buf = io.BytesIO()
    font = TTFont(f"node_modules/@fontsource/carlito/files/carlito-latin-{weight}-normal.woff2")
    font.flavor = None
    font.save(buf)
    buf.seek(0)
    return ImageFont.truetype(buf, size)


def wrap(d, text, f, width):
    lines = [""]
    for w in text.split():
        t = (lines[-1] + " " + w).strip()
        if d.textlength(t, font=f) <= width:
            lines[-1] = t
        else:
            lines.append(w)
    return lines


def card(out, art, title, sub):
    im = Image.new("RGB", (W, H), "#FFFFFF")
    d = ImageDraw.Draw(im)
    hero = art == "hero"
    a = Image.open(f"public/art/{art}-light-{1800 if hero else 1280}.webp").convert("RGBA")
    w = 860 if hero else 700
    a = a.resize((w, round(w * a.height / a.width)), Image.LANCZOS)
    im.paste(a, (W - w + (40 if hero else 30), (H - a.height) // 2 + 10), a)
    f = face(68, 700)
    lines = wrap(d, title, f, 460 if not hero else 400)
    y = 300 - 34 * len(lines)
    for t in lines:
        d.text((60, y), t, font=f, fill="#111827")
        y += 66
    y += 14
    s = face(31, 400)
    for t in wrap(d, sub, s, 420 if not hero else 330):
        d.text((60, y), t, font=s, fill="#465067")
        y += 36
    im.save(f"public/og/{out}.jpg", quality=84, optimize=True)


os.makedirs("public/og", exist_ok=True)
NAME = "Mohammad (Behdad) Jamshidi"
card("home", "hero", NAME, "Digital twins that combine physics, data and human expertise")
card("twins", "arm", "Twins", NAME)
card("publications", "brain", "Publications", NAME)
card("code", "coax", "Code and data", NAME)
card("about", "hero", "About", NAME)
for p in glob.glob("src/content/twins/*.yaml"):
    t = yaml.safe_load(open(p, encoding="utf-8"))
    label = {"published": "Published twin", "related": "Concept scene, related papers", "concept": "Concept"}[t["status"]]
    card(os.path.basename(p)[:-5], t["art"], t["title"], f"{label}. {NAME}")
