"""Planches de contrôle : une image par sous-titre, prise au milieu de la ligne, avec tous les textes.
usage : soustitres.py <dossier du film> <dossier de sortie> [largeur du calcul=360] [passes=3]     (après preparer.py et compiler.sh)
À regarder : couleur du mot = couleur de la chose à l'image, lisible, rien de coupé, rien de caché par le sous-titre."""
import glob, json, os, shutil, subprocess, sys
from PIL import Image
F, O = map(os.path.abspath, sys.argv[1:3]); W, P = (sys.argv[3:] + ['360', '3'][len(sys.argv) - 3:])[:2]; D = f'{F}/construit'; M = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = json.load(open(f'{D}/film.json', encoding='utf-8'))
shutil.rmtree(O, ignore_errors=True); os.makedirs(O); T = [f"{(c['t0'] + c['t1']) / 2:.3f}" for c in J['legendes']]
with open(f'{D}/ancres.json', 'w') as a: subprocess.run(['./film', 'anchors'], cwd=D, stdout=a, stderr=subprocess.DEVNULL, check=True)
subprocess.run(['./film', 'still', O, W, P, *T], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
subprocess.run([sys.executable, f"{M}/habillage/{J['habillage']}/textes.py", 'still', D, *glob.glob(f'{O}/f_*.ppm')], stdout=subprocess.DEVNULL, check=True)
L = sorted(glob.glob(f'{O}/f_*.png')); h9 = J['format'] == '9:16'; c, r, w = (8, 2, 480) if h9 else (4, 5, 640)
for n in range(0, len(L), c * r):
    q = [Image.open(f).convert('RGB') for f in L[n:n + c * r]]; h = q[0].height * w // q[0].width; im = Image.new('RGB', (w * c, h * r))
    for k, i in enumerate(q): im.paste(i.resize((w, h), Image.LANCZOS), (k % c * w, k // c * h))
    im.save(f'{O}/planche-{n // (c * r) + 1}.jpg', quality=90)
for f in glob.glob(f'{O}/f_*'): os.remove(f)
print(len(L), 'sous-titres')
