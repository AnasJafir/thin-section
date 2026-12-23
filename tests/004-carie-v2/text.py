"""Textes à l'écran de Carie v2 : charte Thin Section (Newsreader, IBM Plex), dessinés avec Pillow. Même narration, même minutage que le No. 004."""
import json, os, re, subprocess, sys
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
H = os.path.dirname(os.path.abspath(__file__)); W, HH = 1080, 1920; S = 3
GLASS, STAIN, STAGE = (241, 239, 233), (238, 108, 138), (11, 12, 14)
@lru_cache(None)
def font(fam, size, wght=None, opsz=None):
    f = ImageFont.truetype(f"{H}/fonts/" + dict(serif='Newsreader-VF.ttf', ital='Newsreader-Italic-VF.ttf', sans='IBMPlexSans-VF.ttf', mono='IBMPlexMono-Medium.ttf')[fam], int(round(size * S)))
    if fam in ('serif', 'ital'): f.set_variation_by_axes([wght, opsz or min(72, max(6, size))])
    if fam == 'sans': f.set_variation_by_axes([wght, 96])
    return f
def width(txt, f, ls): return sum(f.getlength(txt[:i + 1]) - f.getlength(txt[:i]) for i in range(len(txt))) + ls * S * len(txt)
class T:            # un calque de texte, dessiné trois fois plus grand puis réduit
    def __init__(s, w, h): s.w, s.h = int(w), int(h); s.im = Image.new('RGBA', (s.w * S, s.h * S), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def text(s, x, base, runs):      # runs : (texte, police, espacement, couleur, alpha) ; base = ligne de base
        x *= S
        for txt, f, ls, col, a in runs:
            for i, c in enumerate(txt):
                s.d.text((x + f.getlength(txt[:i + 1]) - f.getlength(c), base * S), c, font=f, fill=col + (int(255 * a),), anchor='ls')
                x += ls * S
            x += f.getlength(txt)
        return x / S
    def rr(s, box, r, fill=None, outline=None, w=0): s.d.rounded_rectangle([v * S for v in box], r * S, fill=fill, outline=outline, width=int(w * S))
    def done(s): return s.im.resize((s.w, s.h), Image.LANCZOS)
def rw(runs): return sum(width(t, f, ls) for t, f, ls, _, _ in runs) / S
clamp = lambda x, a=0., b=1.: min(b, max(a, x)); seg = lambda t, a, b: clamp((t - a) / (b - a)); ss = lambda u: u * u * (3 - 2 * u); eo = lambda u: 1 - (1 - u) ** 3
EDIT, TOTAL, FPS = 60.2917, 67.2917, 24

@lru_cache(None)
def brand():
    t = T(480, 60); t.rr((1, 12, 65, 34), 1.6, fill=(241, 239, 233, 20), outline=GLASS + (255,), w=1.8); d = t.d
    d.ellipse([v * S for v in (15.8, 16.8, 34.2, 29.2)], fill=STAIN); d.ellipse([v * S for v in (21, 20.9, 29, 25.1)], fill=(28, 29, 31)); d.rectangle([v * S for v in (47, 13, 64.2, 33)], fill=GLASS); d.rectangle([v * S for v in (47, 13, 49.8, 33)], fill=STAIN)
    x = t.text(82, 33, [('Thin', font('serif', 34, 280, 36), -.4, GLASS, 1)]); x = t.text(x + 7, 33, [('Section', font('serif', 34, 640, 36), -.4, GLASS, 1)]); t.text(x + 22, 33, [('No. 004', font('mono', 19), 1.9, STAIN, 1)]); return t.done()
@lru_cache(None)
def fig(n, txt):
    t = T(900, 40); f = font('mono', 20); x = t.text(0, 26, [(f'FIG. {n}', f, 2.4, STAIN, 1)]); t.text(x + 22, 26, [(txt.upper(), f, 2.4, GLASS, .62)]); return t.done()
@lru_cache(None)
def hook():
    t = T(1000, 380); f = font('serif', 108, 600, 72); y = 92
    for runs in ([('How does sugar', f, -2.4, GLASS, 1)], [('put a hole', f, -2.4, GLASS, 1)], [('in a ', f, -2.4, GLASS, 1), ('tooth?', font('ital', 108, 500, 72), -2.4, STAIN, 1)]): t.text(4, y, runs); y += 106
    im = t.done(); sh = Image.new('RGBA', im.size, (0, 0, 0, 255)); sh.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * .75))); return Image.alpha_composite(sh, im)
@lru_cache(None)
def cap(html):
    f = font('sans', 48, 600); runs = [(p[3:-4], f, -.2, STAIN, 1) if p.startswith('<b>') else (p, f, -.2, GLASS, 1) for p in re.split(r'(<b>.*?</b>)', html) if p]; w = rw(runs); t = T(w + 44, 74); t.rr((0, 0, w + 42, 71), 10, fill=STAGE + (200,)); t.text(21, 51, runs); return t.done()
@lru_cache(None)
def chip(html):
    f = font('mono', 30); runs = [(p[3:-4], f, .6, STAIN, 1) if p.startswith('<b>') else (p, f, .6, GLASS, 1) for p in re.split(r'(<b>.*?</b>)', html) if p]; w = rw(runs); t = T(w + 44, 62); t.rr((1, 1, w + 41, 58), 8, fill=STAGE + (190,), outline=GLASS + (135,), w=1.6); t.text(20, 40, runs); return t.done()
@lru_cache(None)
def lab(i, name, sub, it=False):
    n = [(name, font('ital' if it else 'serif', 54 if not it else 46, 580 if not it else 500, 60), -.6, GLASS, 1)]; s = [(sub, font('mono', 23), 0, GLASS, .74)]; w = max(rw(n), rw(s) if sub else 0) + 40; h = 130 if sub else 102
    t = T(w, h); t.rr((0, 0, w - 1, h - 1), 10, fill=STAGE + (172,)); t.text(20, 28, [(i, font('mono', 19), 1.9, STAIN, 1)]); t.text(19, 81, n)
    if sub: t.text(20, 114, s)
    return t.done()
@lru_cache(None)
def endt():
    t = T(1080, 260); a = [('Thin', font('serif', 128, 230, 72), -2.8, GLASS, 1)]; b = [('Section', font('serif', 128, 640, 72), -2.8, GLASS, 1)]; g = 28; w = rw(a) + g + rw(b); x = t.text((1080 - w) / 2, 104, a); t.text(x + g, 104, b)
    c = [('The natural world, cut open.', font('sans', 36, 450), 0, GLASS, .74)]; t.text((1080 - rw(c)) / 2, 166, c); c = [('@thinsectionfilms', font('mono', 28), .8, GLASS, 1)]; t.text((1080 - rw(c)) / 2, 216, c); return t.done()
@lru_cache(None)
def srct():
    t = T(1080, 40); f = font('mono', 22); r = [('NO. 004', f, 3, STAIN, 1), ('  ·  SOURCES IN THE CAPTION', f, 3, GLASS, .62)]; t.text((1080 - rw(r)) / 2, 27, r); return t.done()
def label_img():      # l'étiquette de la lame
    w, h = 820, 575; global S; k = S; S = 1; font.cache_clear(); im = Image.new('RGB', (w, h), (236, 230, 216)); t = T(w, h); INK = (23, 24, 26)
    t.d.rectangle([0, 0, w, 26], fill=STAIN); f = font('mono', 38); t.text(44, 104, [('TS-004', f, 3, INK, 1)]); r = [('L.S.', f, 3, INK, 1)]; t.text(w - 44 - rw(r), 104, r); t.text(40, 256, [('Molar', font('serif', 160, 640, 72), -3, INK, 1)]); t.text(44, 336, [('Homo sapiens', font('ital', 72, 480, 60), 0, INK, 1)]); f = font('mono', 34); t.text(44, 448, [('TOOTH, GROUND SECTION', f, 2, INK, .8)]); t.text(44, 502, [('THE BODY', f, 2, INK, .8)])
    im.paste(t.im, (0, 0), t.im); im.save(f'{H}/label.ppm'); S = k; font.cache_clear()

FIGS = [(3.5, 8.45, '01', 'A molar in the jaw · model'), (8.75, 12.9, '02', 'Enamel · highly magnified'), (13.2, 22.6, '03', 'Plaque on the enamel'), (22.9, 35.3, '04', 'An acid attack'), (35.6, 39.6, '05', 'Again and again'), (39.95, 43.7, '06', 'The fissure, from above'), (44.0, 54.1, '07', 'Decay, cut open')]
# (repère, indice, nom, donnée, début, fin, place de l'étiquette, ancrage gauche/droite)
LABS = [('enamel', '01', 'Enamel', 'covers the crown', 5.6, 8.0, (64, 388), 'l'), ('rods', '01', 'Enamel rods', 'hydroxyapatite crystals', 9.6, 12.4, (1010, 388), 'r'), ('plaque', '01', 'Plaque', 'a film of bacteria', 14.4, 17.6, (64, 388), 'l'),
  ('smutans', '02', 'Streptococcus mutans', 'turns sugar into lactic acid', 18.6, 22.2, (1010, 388), 'r'), ('ca', '01', 'Calcium', '', 29.2, 31.7, (64, 388), 'l'), ('po', '02', 'Phosphate', '', 29.6, 31.7, (1010, 388), 'r'), ('white', '01', 'White spot', 'minerals lost', 40.6, 41.75, (1010, 388), 'r'), ('cavity', '02', 'Cavity', 'permanent damage', 42.2, 43.5, (1010, 388), 'r'),
  ('dentin', '01', 'Dentin', 'softer than enamel', 45.0, 48.7, (1010, 388), 'r'), ('pulp', '02', 'Pulp', 'nerves, blood vessels', 50.4, 53.8, (1010, 388), 'r')]
CHIPS = [('<b>96%</b> mineral', 9.0, 12.4), ('below <b>pH 5.5</b>', 23.6, 28.0), ('saliva + <b>fluoride</b>', 32.4, 35.0), ('each <b>sugary snack</b>', 36.0, 39.3)]
CAPS = json.load(open(f'{H}/caps.json')); ANCH = None
def put(im, layer, x, y, a=1.):
    if a <= .003: return
    if a < .999: layer = layer.copy(); layer.putalpha(layer.getchannel('A').point(lambda v: int(v * a)))
    im.paste(layer, (int(round(x)), int(round(y))), layer)
@lru_cache(None)
def grad(h, a0, mid):
    g = Image.new('L', (1, h)); [g.putpixel((0, y), int(255 * (a0 if y < h * mid else a0 * (1 - ss((y / h - mid) / (1 - mid)))))) for y in range(h)]; g = g.resize((W, h)); l = Image.new('RGBA', (W, h), STAGE + (0,)); l.putalpha(g); return l
def overlay(im, t, anch):
    if t < EDIT:
        dip = 1 - ss(seg(t, EDIT - .32, EDIT - .04)); put(im, grad(440, .62, .45), 0, 0, dip); hk = 1 - ss(seg(t, 2.85, 3.2)); put(im, grad(860, .40, .55), 0, 0, hk * dip); put(im, brand(), 64, 222, dip); put(im, hook(), 60, 322, hk)
        for a, b, n, x in FIGS: put(im, fig(n, x), 64, 278, ss(seg(t, a, a + .4)) * (1 - ss(seg(t, b - .4, b))))
        for i, (k, ix, name, sub, on, out, (px, py), side) in enumerate(LABS):
            if not (on <= t < out + .3) or k not in anch: continue
            ax, ay = anch[k]; L = lab(ix, name, sub, k == 'smutans'); g = eo(seg(t, on, on + .38)); tx = ss(seg(t, on + .12, on + .42)); gone = 1 - ss(seg(t, out, out + .3)); x = px if side == 'l' else px - L.width; y = py + 10 * (1 - tx)
            ex, ey = clamp(ax, x + 24, x + L.width - 24), (y + L.height if ay > y else y); bx = [min(ax, ex) - 16, min(ay, ey) - 16, max(ax, ex) + 16, max(ay, ey) + 16]; bx = [int(v) for v in bx]; q = Image.new('RGBA', ((bx[2] - bx[0]) * 2, (bx[3] - bx[1]) * 2), GLASS + (0,)); d = ImageDraw.Draw(q); P = lambda u, v: ((u - bx[0]) * 2, (v - bx[1]) * 2)
            d.line([P(ax, ay), P(ax + (ex - ax) * g, ay + (ey - ay) * g)], fill=GLASS + (225,), width=4); r = 5 + 7 * g; c = P(ax, ay); d.ellipse([c[0] - 2 * r, c[1] - 2 * r, c[0] + 2 * r, c[1] + 2 * r], outline=STAIN + (255,), width=5); d.ellipse([c[0] - 10, c[1] - 10, c[0] + 10, c[1] + 10], fill=GLASS + (255,)); put(im, q.resize((q.width // 2, q.height // 2), Image.LANCZOS), bx[0], bx[1], gone); put(im, L, x, y, tx * gone)
        for h, a, b in CHIPS: c = chip(h); put(im, c, 1010 - c.width, 214, ss(seg(t, a, a + .3)) * (1 - ss(seg(t, b, b + .3))))
        for c in CAPS:
            if c['t0'] <= t < c['t1']: l = cap(c['html']); put(im, l, (W - l.width) / 2, HH - 430 - 72, ss(seg(t, c['t0'], c['t0'] + .1)) * (1 - ss(seg(t, c['t1'] - .1, c['t1']))))
    else: u = t - EDIT; put(im, srct(), 0, 1462, ss(seg(u, 1.3, 1.9))); put(im, endt(), 0, 226, ss(seg(u, 5.75, 6.2)))
    return im
if __name__ == '__main__':
    if sys.argv[1] == 'label': label_img(); sys.exit()
    A = json.load(open(sys.argv[2]))
    if sys.argv[1] == 'still':
        for f in sys.argv[3:]: t = float(re.search(r'f_([\d.]+)\.ppm', f)[1]); im = Image.open(f).convert('RGB'); s = im.size; im = im.resize((W, HH), Image.LANCZOS) if s[0] != W else im; overlay(im, t, A[str(round(t * FPS))]).save(f[:-4] + '.png')
    else:             # film <ancres> <image de début> : rgb brut en entrée et en sortie
        f = int(sys.argv[3]); n = W * HH * 3
        while True:
            b = sys.stdin.buffer.read(n)
            if len(b) < n: break
            sys.stdout.buffer.write(overlay(Image.frombytes('RGB', (W, HH), b), f / FPS, A[str(f)]).tobytes()); f += 1
