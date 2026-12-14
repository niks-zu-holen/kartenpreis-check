# Symbole der Chrome-Erweiterung (16/32/48/128 px): dunkles Quadrat, weiße Karte, grünes €-Abzeichen.
# Aufruf: python tools/baue_icons.py  (einmalig, Ergebnis liegt im Repo)
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ZIEL = Path(__file__).resolve().parent.parent / 'chrome-erweiterung' / 'icons'
ZIEL.mkdir(parents=True, exist_ok=True)
S = 512
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle([0, 0, S - 1, S - 1], radius=112, fill=(29, 29, 31, 255))
d.rounded_rectangle([92, 64, 318, 380], radius=30, fill=(255, 255, 255, 255))
d.rounded_rectangle([122, 96, 288, 250], radius=14, fill=(206, 212, 222, 255))
for y in (282, 322):
    d.rounded_rectangle([122, y, 288, y + 18], radius=9, fill=(206, 212, 222, 255))
d.ellipse([236, 236, 476, 476], fill=(31, 163, 74, 255), outline=(29, 29, 31, 255), width=18)
font = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 168)
d.text((356, 352), '€', font=font, fill=(255, 255, 255, 255), anchor='mm')
for n in (16, 32, 48, 128):
    img.resize((n, n), Image.LANCZOS).save(ZIEL / f'{n}.png')
print('Symbole gebaut:', ', '.join(f'{n}.png' for n in (16, 32, 48, 128)))
