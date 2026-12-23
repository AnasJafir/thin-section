"""Style « bloc au soleil » : pose le décor de couleur et les mots géants DERRIÈRE la scène, puis les sous-titres devant.
Entrée : image du moteur (haut : scène, bas : part de décor visible). Une seule police, Bricolage Grotesque (OFL)."""
import json, os, re, subprocess, sys
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); W, HH = 1080, 1920; S = 2; L, R = 64, 1016
EDIT, TOTAL, FPS = 60.2917, 67.2917, 24
WHITE, INK = (255, 255, 255), (12, 26, 52)
# la couleur du mot est celle de la chose à l'écran
KEY = {'enamel': '#FFF1CF', '96% mineral': '#FFF1CF', 'rods': '#FFF1CF', 'plaque': '#FF9AD0', 'sugar': '#FFFFFF', 'acid': '#FFB13D', 'pH': '#FFE34D', 'Calcium': '#FFD93B', 'phosphate': '#6FF5EA', 'Saliva': '#BDF0FF', 'fluoride': '#B8FF5E', 'white spot': '#FFFFFF', 'dentin': '#FFCB7A', 'pulp': '#FFA3A8', 'cavity': '#FFE34D'}
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
clamp = lambda x, a=0., b=1.: min(b, max(a, x)); seg = lambda t, a, b: clamp((t - a) / (b - a)); ss = lambda u: u * u * (3 - 2 * u); eo = lambda u: 1 - (1 - u) ** 3
@lru_cache(None)
def font(size, wght=800, wdth=100):
    f = ImageFont.truetype(f'{H}/fonts/Bricolage-VF.ttf', int(round(size * S))); f.set_variation_by_axes([96 if size > 60 else max(12, size * .6), wght, wdth]); return f
def runs_w(runs, f, ls): return sum(f.getlength(c) + ls * S for x, _ in runs for c in [x]) / S + ls * sum(len(x) - 1 for x, _ in runs)
def draw(runs, f, ls, pad=30):      # runs : [(texte, couleur)] ; rend un calque et la position de sa ligne de base
    asc, desc = f.getmetrics(); w = 0; pos = []
    for x, col in runs:
        for i, c in enumerate(x): pos.append((w + f.getlength(x[:i + 1]) - f.getlength(c), c, col)); 
        w += f.getlength(x) + ls * S * len(x)
        for k in range(len(x)): pos[-len(x) + k] = (pos[-len(x) + k][0] + ls * S * k, *pos[-len(x) + k][1:])
    im = Image.new('RGBA', (int(w) + 2 * pad * S, asc + desc + 2 * pad * S), (255, 255, 255, 0)); d = ImageDraw.Draw(im)
    for x, c, col in pos: d.text((pad * S + x, pad * S + asc), c, font=f, fill=col + (255,), anchor='ls')
    im = im.resize((im.width // S, im.height // S), Image.LANCZOS); return im, pad, pad + asc / S
@lru_cache(None)
def fit(txt, col, maxsize, width=R - L):
    s = 400.; f = font(s); w = f.getlength(txt) / S; s = min(maxsize, s * width / (w * .965)); f = font(s); im, p, b = draw([(txt, col)], f, -.018 * s); bb = im.getbbox(); return im.crop(bb), b - bb[1], s
@lru_cache(None)
def small(txt, size, wght, col): im, p, b = draw([(txt, col)], font(size, wght), 0); return im, p, b
@lru_cache(None)
def cap(html):
    f = font(66, 760); runs = [((p[3:-4], rgb(KEY.get(p[3:-4], '#FFE34D'))) if p.startswith('<b>') else (p, WHITE)) for p in re.split(r'(<b>.*?</b>)', html) if p]
    im, p, b = draw(runs, f, -.6, 40); a = im.getchannel('A'); sh = Image.new('RGBA', im.size, INK + (0,)); m = np.asarray(a, np.float32); g = np.asarray(a.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(4)), np.float32) * .55 + np.asarray(a.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(16)), np.float32) * .65
    sh.putalpha(Image.fromarray(np.clip(g, 0, 235).astype(np.uint8))); return Image.alpha_composite(sh, im), b
# (début, fin, ligne d'appoint, [(mot, couleur, début)], taille maximale)
C = lambda h: rgb(h)
WORDS = [
 (5.45, 8.35, 'covers the crown', [('enamel', '#FFFFFF', 0)], 400),
 (8.95, 10.45, 'mineral, mostly hydroxyapatite', [('96%', '#FFFFFF', 0)], 420), (10.45, 12.95, 'packed side by side', [('rods', '#FFFFFF', 0)], 420),
 (14.5, 18.05, 'a sticky film of bacteria', [('plaque', '#FFFFFF', 0)], 400), (18.3, 20.65, 'feeds them too', [('sugar', '#FFFFFF', 0)], 400),
 (20.85, 22.75, 'made by Streptococcus mutans', [('acid', '#FFFFFF', 0)], 420), (23.0, 28.2, 'below this, enamel dissolves', [('pH 5.5', '#FFFFFF', 0)], 400),
 (28.4, 31.95, '', [('calcium', '#FFF3A6', 0), ('phosphate', '#D8FFFB', .75)], 260), (32.1, 35.3, '', [('saliva', '#FFFFFF', 0), ('+ fluoride', '#D6FF8A', .75)], 260),
 (35.6, 39.55, '', [('again', '#FFFFFF', 0), ('and again', '#FFFFFF', 1.45)], 270),
 (40.0, 41.75, 'minerals lost', [('white spot', '#FFFFFF', 0)], 300), (41.95, 43.65, "can't grow back", [('hole', '#FFFFFF', 0)], 420),
 (44.95, 49.35, 'softer than enamel', [('dentin', '#FFFFFF', 0)], 400), (49.6, 54.05, 'nerves and blood vessels', [('pulp', '#FFFFFF', 0)], 420),
 (54.9, 60.0, '', [('bacteria', '#FFFFFF', 0), ('acid', '#FFFFFF', .75), ('time', '#FFFFFF', 1.35)], 200)]
CAPS = json.load(open(f'{H}/caps.json')); yy = (np.arange(HH, dtype=np.float32) / (HH - 1))[:, None, None]; xx = np.linspace(-1, 1, W, dtype=np.float32)[None, :, None]
RNG = np.random.default_rng(4); GR = [(RNG.random((HH, W, 1), np.float32) + RNG.random((HH, W, 1), np.float32) - 1) * .7 for _ in range(6)]
def put(B, im, x, y, a=1.):      # pose un calque sur le tableau B (float)
    if a <= .004: return
    x, y = int(round(x)), int(round(y)); x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + im.width), min(HH, y + im.height)
    if x0 >= x1 or y0 >= y1: return
    q = np.asarray(im, np.float32)[y0 - y:y1 - y, x0 - x:x1 - x]; m = q[..., 3:] * (a / 255); B[y0:y1, x0:x1] += (q[..., :3] - B[y0:y1, x0:x1]) * m
def shift(t, f, a, b, dy=70):      # entrée en montant de derrière l'objet, sortie en fondu
    k = eo(seg(t, a, a + .42)); return ss(seg(t, a, a + .22)) * (1 - ss(seg(t, b - .25, b))), dy * (1 - k)
def behind(B, t):
    top = 212
    if t < EDIT:
        a, dy = 1 - ss(seg(t, 2.95, 3.3)), 0
        if a > 0:
            y = top
            for txt in ('How does sugar', 'put a hole', 'in a tooth?'): im, b, s = fit(txt, WHITE, 205); y += b if txt == 'How does sugar' else s * .92; put(B, im, L, y - b, a)
        for t0, t1, sub, words, ms in WORDS:
            if not t0 <= t < t1: continue
            y = top
            if sub: a, dy = shift(t, 0, t0 + .15, t1, 14); im, p, b = small(sub, 44, 640, WHITE); put(B, im, L - p + 2, y - b + 34 + dy, a); y += 74
            for i, (w, c, d) in enumerate(words): im, b, s = fit(w, rgb(c), ms); y += b if i == 0 else s * .80; a, dy = shift(t, 0, t0 + d, t1); put(B, im, L, y - b + dy, a)
    else:
        u = t - EDIT; im, b, s = fit('Thin Section', WHITE, 400); put(B, im, L, 268 + 60 * (1 - eo(seg(u, .25, .85))), ss(seg(u, .25, .6)))
def front(B, t):
    if t < EDIT:
        for c in CAPS:
            if c['t0'] <= t < c['t1']: im, b = cap(c['html']); a = ss(seg(t, c['t0'], c['t0'] + .1)) * (1 - ss(seg(t, c['t1'] - .1, c['t1']))); put(B, im, (W - im.width) / 2, 1478 - b, a)
    else:
        u = t - EDIT
        for i, (txt, s, w) in enumerate((('The natural world, cut open.', 48, 700), ('@thinsectionfilms  ·  sources in the caption', 32, 560))): im, p, b = small(txt, s, w, WHITE); put(B, im, (W - im.width) / 2, 1470 + 54 * i - b, ss(seg(u, 1.9 + .25 * i, 2.4 + .25 * i)))
def frame(P, M, t, sky):
    a, b = np.array(sky[:3], np.float32) * 255, np.array(sky[3:], np.float32) * 255; k = np.clip(yy * 1.15, 0, 1); B = a + (b - a) * k + (1 - np.clip(xx * xx + (yy - .5) ** 2 * 3, 0, 1)) * 9; behind(B, t)
    O = P + B * M; front(O, t); O += GR[int(round(t * FPS)) % 6]; return np.clip(O + .5, 0, 255).astype(np.uint8)
if __name__ == '__main__':
    SKY = json.load(open(sys.argv[2]))
    if sys.argv[1] == 'still':
        for f in sys.argv[3:]:
            t = float(re.search(r'f_([\d.]+)\.ppm', f)[1]); im = Image.open(f).convert('RGB'); w, h = im.size; A, M = im.crop((0, 0, w, h // 2)), im.crop((0, h // 2, w, h))
            if w != W: A, M = A.resize((W, HH), Image.BICUBIC), M.resize((W, HH), Image.BICUBIC)
            Image.fromarray(frame(np.asarray(A, np.float32), np.asarray(M, np.float32)[..., :1] / 255, t, SKY[min(len(SKY) - 1, round(t * FPS))])).save(f[:-4] + '.png')
    else:             # film <ciel> <image de début> : rgb brut 1080x3840 en entrée, 1080x1920 en sortie
        f = int(sys.argv[3]); n = W * HH * 6
        while True:
            b = sys.stdin.buffer.read(n)
            if len(b) < n: break
            q = np.frombuffer(b, np.uint8).reshape(2 * HH, W, 3); sys.stdout.buffer.write(frame(q[:HH].astype(np.float32), q[HH:, :, :1].astype(np.float32) / 255, f / FPS, SKY[f]).tobytes()); f += 1
