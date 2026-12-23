"""Contrôle de netteté avant le rendu complet (règle de Jafir). usage : nettete.py <construit> <sortie> f_XXX.ppm ...
Repères du 23 déc. (carie, 12 instants) : nette 0,29 à 0,42 ; la même floutée de 2 points 0,10 à 0,15.
Pour chaque image : un recadrage à 100 % (540 × 540) sur le sujet (repère d'étiquette donné par « sujet » dans film.json, sinon le centre), et une note = part du détail très fin dans le détail total. La note repère un sujet flou ou lisse ; c'est l'œil, sur le recadrage, qui décide."""
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
D, O = sys.argv[1:3]; J = json.load(open(f'{D}/film.json')); A = json.load(open(f'{D}/ancres.json')); os.makedirs(O, exist_ok=True); SEUIL = .22; C = 540; vus = []
def note(im):      # sur la luminance : bande fine (0,8 à 1,6 px) contre bande moyenne (1,6 à 6,4 px), au dixième le plus détaillé du recadrage
    g = im.convert('F'); b = [np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(s)), dtype=float) for s in (.8, 1.6, 6.4)]; del g
    f, m = (b[0] - b[1]) ** 2, (b[1] - b[2]) ** 2; k = 36; h, w = [v // k * k for v in f.shape]; bl = lambda x: x[:h, :w].reshape(h // k, k, w // k, k).mean((1, 3)).ravel()
    f, m = np.maximum(0, bl(f) - .02), bl(m); q = np.argsort(m)[-max(3, len(m) // 10):]; return float(np.sqrt(f[q].sum() / max(m[q].sum(), 1e-6)))
for p in sys.argv[3:]:
    t = float(re.search(r'f_([\d.]+)\.ppm', p)[1]); im = Image.open(p).convert('RGB'); W, H = im.size; k = W / J['format_px'][0]; suj = next((q.get('sujet') for q in J['controle'] if abs(q['t'] - t) < .03), None); a = A[str(round(t * J['fps']))]
    x, y = [v * k for v in a[suj]] if suj in a else (W / 2, H * .5); x, y = min(max(x, C / 2), W - C / 2), min(max(y, C / 2), H - C / 2); r = im.crop((int(x - C / 2), int(y - C / 2), int(x + C / 2), int(y + C / 2))); n = note(r); vus.append((t, suj or 'centre', n))
    ImageDraw.Draw(r).text((10, 10), f'{t:.2f} s  {suj or "centre"}  {n:.2f}', fill=(255, 255, 255)); r.save(f'{O}/net_{t:07.3f}.jpg', quality=92)
for t, s, n in vus: print(f'{t:7.2f} s  {s:12s}  {n:.2f}  {"à regarder de près" if n < SEUIL else "ok"}')
