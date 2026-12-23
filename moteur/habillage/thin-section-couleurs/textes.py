"""Charte « Thin Section », variante « couleurs » : la même, avec deux règles de Jafir (23 déc. 2026).
1. Le sous-titre du bas suit la voix en grand (Bricolage Grotesque), sans encadré ; une ombre douce le tient lisible sur fond clair comme sur fond sombre.
2. Un mot qui nomme une chose visible prend la couleur de cette chose, partout : sous-titres, étiquettes (nom et anneau), puces.
Les couleurs se donnent dans film.json : "couleurs": {"calcium": "#FFE07A", "plaque|bacteria": "#4FD3B4"}. Avec « couleurs », les <b> ne colorent plus rien. Sans « couleurs », le <b> garde la teinte de la série.
Tout le reste (marque, FIG., titre, carte de fin) vient de habillage/thin-section. Même usage que lui."""
import importlib.util, os, re
from functools import lru_cache
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
ICI = os.path.dirname(os.path.abspath(__file__)); sp = importlib.util.spec_from_file_location('charte_base', f'{ICI}/../thin-section/textes.py'); B = importlib.util.module_from_spec(sp); sp.loader.exec_module(B)
TAILLE, LIGNE, MARGE = 66, 1478 / 1920, 44      # sous-titre en 1080x1920 : corps, ligne de base (part de la hauteur), marge de côté
@lru_cache(None)
def gras(px, w=760): f = ImageFont.truetype(f'{ICI}/fonts/Bricolage-VF.ttf', px); f.set_variation_by_axes([96, w, 100]); return f

class Couleurs(B.Habillage):
    def __init__(s, film):
        s.mots = {m.strip().lower(): B.rgb(c) for k, c in film.get('couleurs', {}).items() for m in k.split('|')}
        s.re = re.compile(r'(?<![\w%])(' + '|'.join(re.escape(m) for m in sorted(s.mots, key=len, reverse=True)) + r')(?![\w%])', re.I) if s.mots else None; super().__init__(film)
    def teintes(s, html):      # [(texte, couleur ou None)]
        if not s.re: return [(q[3:-4], s.teinte) if q.startswith('<b>') else (q, None) for q in re.split(r'(<b>.*?</b>)', html) if q]
        return [(q, s.mots.get(q.lower())) for q in s.re.split(re.sub(r'</?b>', '', html)) if q]
    def runs(s, html, f, ls, bal='b', f2=None):
        return super().runs(html, f, ls, bal, f2) if bal != 'b' else [(q, f, ls, c or B.GLASS, 1) for q, c in s.teintes(html)]
    def couleur_repere(s, q): return s.mots.get(q['nom'].lower(), s.teinte)
    def dessine_etiquette(s, i, name, sub, it=False):      # l'étiquette de base, son nom repeint dans la couleur de la chose
        im = super().dessine_etiquette(i, name, sub, it); c = s.mots.get(name.lower())
        if not c: return im
        k = s.k; y0, y1 = int(34 * k), int((94 if sub else 101) * k); z = im.crop((0, y0, im.width, y1)); a = z.getchannel('A'); v = z.convert('L'); m = v.point(lambda x: max(0, min(255, int((x - 14) * 255 / 224)))); p = Image.new('RGBA', z.size, B.STAGE + (172,)); p.putalpha(a); q = Image.new('RGBA', z.size, c + (255,)); q.putalpha(a); im.paste(Image.composite(q, p, m), (0, y0)); return im
    def dessine_cap(s, html):
        S = 3; r = s.teintes(html); z = TAILLE * (1 if s.f['format'] == '9:16' else s.p['legende_taille'] / 48); txt = ''.join(q for q, _ in r); f = gras(round(z * S)); w = f.getlength(txt) / S
        if w > s.W - 2 * MARGE: z *= (s.W - 2 * MARGE) / w; f = gras(round(z * S)); w = f.getlength(txt) / S
        P = 48; asc, desc = f.getmetrics(); im = Image.new('RGBA', (int(w + 2 * P) * S, asc + desc + 2 * P * S), (255, 255, 255, 0)); d = ImageDraw.Draw(im); n = 0
        for q, c in r: d.text((P * S + f.getlength(txt[:n + len(q)]) - f.getlength(q), P * S + asc), q, font=f, fill=(c or B.GLASS) + (255,), anchor='ls'); n += len(q)
        im = im.resize((im.width // S, im.height // S), Image.LANCZOS); a = im.getchannel('A'); k = z / 66
        flou = lambda t, g, x: a.filter(ImageFilter.MaxFilter(t)).filter(ImageFilter.GaussianBlur(g * k)).point(lambda v: min(255, int(v * x)))
        o = Image.new('RGBA', im.size, B.STAGE + (0,)); o.putalpha(ImageChops.add(flou(5, 3, .72), flou(9, 15, .62)).point(lambda v: min(v, 236))); im = Image.alpha_composite(o, im); im.info['base'] = P + asc / S; return im
    def haut_cap(s, l): return (LIGNE * s.H if s.f['format'] == '9:16' else s.H - s.p['legende_bas'] - 21) - l.info['base']
if __name__ == '__main__': B.principal(Couleurs)
