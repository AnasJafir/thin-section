"""Charte « Thin Section », textes à l'écran : dessinés avec Pillow à partir de charte.json (couleurs, polices, places) et de construit/film.json (ce que dit le film).
Rien ici ne dépend d'un film. usage :
  textes.py lame  <construit>                         l'étiquette imprimée de la carte de fin (label.ppm)
  textes.py still <construit> <f_XXX.ppm ...>         pose les textes sur des images fixes (.png à côté)
  textes.py film  <construit> <première image>        rgb brut en entrée et en sortie"""
import json, os, re, sys
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); CH = json.load(open(f'{H}/charte.json', encoding='utf-8')); S = 3
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
GLASS, STAGE, INK, PAPER = rgb(CH['clair']), rgb(CH['scene']), rgb(CH['encre']), rgb(CH['papier'])
clamp = lambda x, a=0., b=1.: min(b, max(a, x)); seg = lambda t, a, b: clamp((t - a) / (b - a)); ss = lambda u: u * u * (3 - 2 * u); eo = lambda u: 1 - (1 - u) ** 3

@lru_cache(None)
def font(fam, size, wght=None, opsz=None):
    f = ImageFont.truetype(f"{H}/fonts/{CH['polices'][fam]}", int(round(size * S)))
    if fam in ('serif', 'ital'): f.set_variation_by_axes([wght, opsz or min(72, max(6, size))])
    if fam == 'sans': f.set_variation_by_axes([wght, 96])
    return f
def width(txt, f, ls): return sum(f.getlength(txt[:i + 1]) - f.getlength(txt[:i]) for i in range(len(txt))) + ls * S * len(txt)
def rw(runs): return sum(width(t, f, ls) for t, f, ls, _, _ in runs) / S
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
def put(im, layer, x, y, a=1.):
    if a <= .003: return
    if a < .999: layer = layer.copy(); layer.putalpha(layer.getchannel('A').point(lambda v: int(v * a)))
    im.paste(layer, (int(round(x)), int(round(y))), layer)

class Habillage:
    """Les textes d'un film. film = construit/film.json, déjà résolu par outils/preparer.py (tous les instants sont en secondes)."""
    def __init__(s, film):
        s.f = film; s.W, s.H = film['format_px']; s.p = CH['mise_en_page'][film['format']]; s.teinte = rgb(film.get('teinte') or CH['series'][film['serie']]); s.EDIT = film['EDIT']; s.TOTAL = film['TOTAL']; s.k = s.p['etiquette']
        for n in ('marque', 'fig', 'hook', 'cap', 'puce', 'etiquette', 'nom_fin', 'sources', 'voile', 'chapitre'): setattr(s, '_' + n, lru_cache(None)(getattr(s, 'dessine_' + n)))
    def runs(s, html, f, ls, bal='b', f2=None):      # <b>…</b> ou <em>…</em> : le mot teinté
        return [(q[len(bal) + 2:-len(bal) - 3], f2 or f, ls, s.teinte, 1) if q.startswith('<' + bal) else (q, f, ls, GLASS, 1) for q in re.split(rf'(<{bal}>.*?</{bal}>)', html) if q]
    def couleur_repere(s, q): return s.teinte                                                            # anneau du point montré par une étiquette
    def haut_cap(s, l): return s.H - s.p['legende_bas'] - 72 * s.p['legende_taille'] / 48                  # haut du calque d'un sous-titre
    # ── les pièces
    def dessine_marque(s):
        t = T(560, 60); t.rr((1, 12, 65, 34), 1.6, fill=GLASS + (20,), outline=GLASS + (255,), w=1.8); d = t.d; q = s.teinte
        d.ellipse([v * S for v in (15.8, 16.8, 34.2, 29.2)], fill=q); d.ellipse([v * S for v in (21, 20.9, 29, 25.1)], fill=(28, 29, 31)); d.rectangle([v * S for v in (47, 13, 64.2, 33)], fill=GLASS); d.rectangle([v * S for v in (47, 13, 49.8, 33)], fill=q)
        x = t.text(82, 33, [(CH['nom'][0], font('serif', 34, 280, 36), -.4, GLASS, 1)]); x = t.text(x + 7, 33, [(CH['nom'][1], font('serif', 34, 640, 36), -.4, GLASS, 1)]); t.text(x + 22, 33, [(f"No. {s.f['no']}", font('mono', 19), 1.9, q, 1)]); return t.done()
    def dessine_fig(s, n, txt):
        t = T(900, 40); f = font('mono', 20); x = t.text(0, 26, [(f'FIG. {n}', f, 2.4, s.teinte, 1)]); t.text(x + 22, 26, [(txt.upper(), f, 2.4, GLASS, .62)]); return t.done()
    def dessine_hook(s):
        z = s.p['hook_taille']; pas = z * 106 / 108; L = s.f['hook']; t = T(1000, int(62 + pas * len(L))); f = font('serif', z, 600, 72); y = 92 * z / 108
        for l in L: t.text(4, y, s.runs(l, f, -2.4, 'em', font('ital', z, 500, 72))); y += pas
        im = t.done(); sh = Image.new('RGBA', im.size, (0, 0, 0, 255)); sh.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * .75))); return Image.alpha_composite(sh, im)
    def dessine_cap(s, html):
        z = s.p['legende_taille']; k = z / 48; r = s.runs(html, font('sans', z, 600), -.2); w = rw(r); t = T(w + 44 * k, 74 * k); t.rr((0, 0, w + 42 * k, 71 * k), 10 * k, fill=STAGE + (200,)); t.text(21 * k, 51 * k, r); return t.done()
    def dessine_puce(s, html):
        r = s.runs(html, font('mono', 30), .6); w = rw(r); t = T(w + 44, 62); t.rr((1, 1, w + 41, 58), 8, fill=STAGE + (190,), outline=GLASS + (135,), w=1.6); t.text(20, 40, r); return t.done()
    def dessine_etiquette(s, i, name, sub, it=False):
        k = s.k; n = [(name, font('ital' if it else 'serif', (46 if it else 54) * k, 500 if it else 580, 60), -.6, GLASS, 1)]; u = [(sub, font('mono', 23 * k), 0, GLASS, .74)]; w = max(rw(n), rw(u) if sub else 0) + 40 * k; h = (130 if sub else 102) * k
        t = T(w, h); t.rr((0, 0, w - 1, h - 1), 10 * k, fill=STAGE + (172,)); t.text(20 * k, 28 * k, [(i, font('mono', 19 * k), 1.9, s.teinte, 1)]); t.text(19 * k, 81 * k, n)
        if sub: t.text(20 * k, 114 * k, u)
        return t.done()
    def dessine_nom_fin(s):
        cx = s.p['fin'] == 'centre'; W = 1080; t = T(W, 260); a = [(CH['nom'][0], font('serif', 128, 230, 72), -2.8, GLASS, 1)]; b = [(CH['nom'][1], font('serif', 128, 640, 72), -2.8, GLASS, 1)]; g = 28; w = rw(a) + g + rw(b); X = lambda v: (W - v) / 2 if cx else 0
        x = t.text(X(w), 104, a); t.text(x + g, 104, b); c = [(CH['devise'], font('sans', 36, 450), 0, GLASS, .74)]; t.text(X(rw(c)), 166, c); c = [(CH['compte'], font('mono', 28), .8, GLASS, 1)]; t.text(X(rw(c)), 216, c); return t.done()
    def dessine_sources(s):
        t = T(1080, 40); f = font('mono', 22); r = [(f"NO. {s.f['no']}", f, 3, s.teinte, 1), (f"  ·  {CH['sources']}", f, 3, GLASS, .62)]; t.text((1080 - rw(r)) / 2 if s.p['fin'] == 'centre' else 0, 27, r); return t.done()
    def dessine_chapitre(s, n, titre):
        t = T(1000, 190); t.text(2, 26, [(f'PART {n}', font('mono', 22), 3, s.teinte, 1)]); t.text(0, 130, [(titre, font('serif', 92, 600, 72), -2, GLASS, 1)]); im = t.done(); sh = Image.new('RGBA', im.size, (0, 0, 0, 255)); sh.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * .75))); return Image.alpha_composite(sh, im)
    def dessine_voile(s, h, a0, mid):
        g = Image.new('L', (1, h)); [g.putpixel((0, y), int(255 * (a0 if y < h * mid else a0 * (1 - ss((y / h - mid) / (1 - mid)))))) for y in range(h)]; g = g.resize((s.W, h)); l = Image.new('RGBA', (s.W, h), STAGE + (0,)); l.putalpha(g); return l
    # ── une image
    def pose(s, im, t, ancres):
        f, p, EDIT = s.f, s.p, s.EDIT
        if t >= EDIT and s.TOTAL > EDIT:
            u = t - EDIT
            if p['fin'] == 'centre': put(im, s._sources(), 0, s.H - 458, ss(seg(u, 1.3, 1.9))); put(im, s._nom_fin(), 0, 226, ss(seg(u, 5.75, 6.2)))
            else: put(im, s._sources(), 96, s.H - 98, ss(seg(u, 1.3, 1.9))); put(im, s._nom_fin(), 96, 380, ss(seg(u, 5.75, 6.2)))
            return im
        dip = 1 - ss(seg(t, EDIT - .32, EDIT - .04)); hf = f['hook_fin']; hk = 1 - ss(seg(t, hf - .35, hf)); v0, v1 = p['voile']; put(im, s._voile(v0, .62, .45), 0, 0, dip)
        if v1: put(im, s._voile(v1, .40, .55), 0, 0, hk * dip)
        put(im, s._marque(), *p['marque'], dip); put(im, s._hook(), *p['hook'], hk)
        for q in f['figs']: put(im, s._fig(q['n'], q['texte']), *p['fig'], ss(seg(t, q['de'], q['de'] + .4)) * (1 - ss(seg(t, q['a'] - .4, q['a']))))
        for n, q in enumerate(f['chapitres'], 1): put(im, s._chapitre(n, q['titre']), p['hook'][0], p['hook'][1], ss(seg(t, q['t'], q['t'] + .4)) * (1 - ss(seg(t, q['t'] + 2.8, q['t'] + 3.2))))
        for q in f['etiquettes']:
            on, out = q['de'], q['a']
            if not (on <= t < out + .3) or q['repere'] not in ancres: continue
            ax, ay = ancres[q['repere']]; L = s._etiquette(q['indice'], q['nom'], q.get('detail', ''), q.get('italique', False)); px, py = q.get('place') or p['gauche' if q['cote'] == 'gauche' else 'droite']; g = eo(seg(t, on, on + .38)); tx = ss(seg(t, on + .12, on + .42)); gone = 1 - ss(seg(t, out, out + .3)); x = px if q['cote'] == 'gauche' else px - L.width; y = py + 10 * (1 - tx)
            ex, ey = clamp(ax, x + 24, x + L.width - 24), (y + L.height if ay > y else y); bx = [int(v) for v in (min(ax, ex) - 16, min(ay, ey) - 16, max(ax, ex) + 16, max(ay, ey) + 16)]; qi = Image.new('RGBA', ((bx[2] - bx[0]) * 2, (bx[3] - bx[1]) * 2), GLASS + (0,)); d = ImageDraw.Draw(qi); P = lambda u, v: ((u - bx[0]) * 2, (v - bx[1]) * 2)
            d.line([P(ax, ay), P(ax + (ex - ax) * g, ay + (ey - ay) * g)], fill=GLASS + (225,), width=4); r = 5 + 7 * g; c = P(ax, ay); d.ellipse([c[0] - 2 * r, c[1] - 2 * r, c[0] + 2 * r, c[1] + 2 * r], outline=s.couleur_repere(q) + (255,), width=5); d.ellipse([c[0] - 10, c[1] - 10, c[0] + 10, c[1] + 10], fill=GLASS + (255,)); put(im, qi.resize((qi.width // 2, qi.height // 2), Image.LANCZOS), bx[0], bx[1], gone); put(im, L, x, y, tx * gone)
        for q in f['puces']: c = s._puce(q['texte']); put(im, c, p['puce'][0] - c.width, p['puce'][1], ss(seg(t, q['de'], q['de'] + .3)) * (1 - ss(seg(t, q['a'], q['a'] + .3))))
        for c in f['legendes']:
            if c['t0'] <= t < c['t1']: l = s._cap(c['html']); put(im, l, (s.W - l.width) / 2, s.haut_cap(l), ss(seg(t, c['t0'], c['t0'] + .1)) * (1 - ss(seg(t, c['t1'] - .1, c['t1']))))
        return im
    def lame(s, out):      # l'étiquette imprimée de la lame
        global S; q = s.f['lame']; w, h = 820, 575; k = S; S = 1; font.cache_clear(); im = Image.new('RGB', (w, h), PAPER); t = T(w, h)
        def tient(txt, fam, z, wg, op, ls): 
            while rw([(txt, font(fam, z, wg, op), ls, INK, 1)]) > w - 84: z -= 2
            return font(fam, z, wg, op)
        t.d.rectangle([0, 0, w, 26], fill=s.teinte); f = font('mono', 38); t.text(44, 104, [(f"TS-{s.f['no']}", f, 3, INK, 1)]); r = [(q.get('coupe', 'L.S.'), f, 3, INK, 1)]; t.text(w - 44 - rw(r), 104, r)
        t.text(40, 256, [(q['nom'], tient(q['nom'], 'serif', 160, 640, 72, -3), -3, INK, 1)]); t.text(44, 336, [(q['latin'], tient(q['latin'], 'ital' if q.get('italique', True) else 'serif', 72, 480, 60, 0), 0, INK, 1)]); t.text(44, 448, [(q['piece'].upper(), tient(q['piece'].upper(), 'mono', 34, None, None, 2), 2, INK, .8)]); t.text(44, 502, [(s.f['serie'].upper(), font('mono', 34), 2, INK, .8)])
        im.paste(t.im, (0, 0), t.im); im.save(out); S = k; font.cache_clear()

def principal(Classe):
    mode, D = sys.argv[1:3]; h = Classe(json.load(open(f'{D}/film.json', encoding='utf-8')))
    if mode == 'lame': h.lame(f'{D}/label.ppm'); sys.exit()
    A = json.load(open(f'{D}/ancres.json')); FPS = h.f['fps']
    if mode == 'still':
        for f in sys.argv[3:]:
            t = float(re.search(r'f_([\d.]+)\.ppm', f)[1]); im = Image.open(f).convert('RGB'); im = im if im.size[0] == h.W else im.resize((h.W, h.H), Image.LANCZOS); h.pose(im, t, A[str(round(t * FPS))]).save(f[:-4] + '.png')
    else:
        f = int(sys.argv[3]); n = h.W * h.H * 3
        while True:
            b = sys.stdin.buffer.read(n)
            if len(b) < n: break
            sys.stdout.buffer.write(h.pose(Image.frombytes('RGB', (h.W, h.H), b), f / FPS, A[str(f)]).tobytes()); f += 1
if __name__ == '__main__': principal(Habillage)
