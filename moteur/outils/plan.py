"""Prépare le calcul des images sur GitHub. usage : plan.py <dossier du film> <rendre.json> [runs.json]
- mesure le coût de chaque moment du film (une image par seconde, en petit) et découpe en tranches de durée égale ;
- runs.json = [{"run": id, "tranches": [[f0, f1], ...]}] : images déjà faites par les runs de « images_de » ; seules les images manquantes (et celles de « refaire », en secondes) sont recalculées.
Écrit sur la sortie : la liste des tranches [{"a", "b"}], vide si tout est déjà là. Le détail va sur l'erreur."""
import json, math, os, subprocess, sys
F, R = os.path.abspath(sys.argv[1]), json.load(open(sys.argv[2])); J = json.load(open(f'{F}/construit/film.json')); N, FPS = J['images'], J['fps']; log = lambda *a: print(*a, file=sys.stderr)
fait = set()
if len(sys.argv) > 3:
    for r in json.load(open(sys.argv[3])):
        for a, b in r['tranches']: fait.update(range(a, b))
for a, b in R.get('refaire', []): fait.difference_update(range(max(0, math.floor(a * FPS)), min(N, math.ceil(b * FPS))))
if R.get('jusqu_a'): N = min(N, int(R['jusqu_a'] * FPS))      # essai court
todo = [f for f in range(N) if f not in fait]; log(f'{N} images, {len(todo)} à calculer')
if not todo: print('[]'); sys.exit()
W, SPP, w, pas = R.get('largeur', J['format_px'][0]), R.get('spp', 16), 216, 24
C = json.loads(subprocess.run([f'{F}/construit/film', 'cout', str(w), str(SPP), str(pas)], cwd=f'{F}/construit', capture_output=True, text=True, check=True).stdout); k = (W / w) ** 2
def cout(f):
    i = min(f // pas, len(C) - 1); c = C[i][1]; return (c + (C[i + 1][1] - c) * (f % pas) / pas if i + 1 < len(C) else c) * k
c = {f: cout(f) for f in todo}; tot = sum(c.values()); n = max(1, min(R.get('tranches', 20), len(todo)), math.ceil(tot / 9000)); log(f'environ {tot / 3600:.1f} h de calcul sur une machine GitHub, {n} tranches de {tot / n / 60:.0f} min')
out, s, a, prev = [], 0., todo[0], todo[0] - 1; cible = tot / n
for f in todo:
    if f != prev + 1 or s >= cible: out.append(dict(a=a, b=prev + 1)); a, s = f, 0.
    s += c[f]; prev = f
out.append(dict(a=a, b=prev + 1)); out = [o for o in out if o['b'] > o['a']]
if len(out) > 250: raise SystemExit('trop de tranches')
print(json.dumps(out))
