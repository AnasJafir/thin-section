"""Prépare un film : film.json + voice/cues.json -> construit/ (film.json résolu, temps.h pour le C++, events.json pour le son, sous-titres .srt, étiquette de la lame).
usage : preparer.py <dossier du film>
Dans film.json, un instant est un nombre de secondes ou un repère de voix : "n05" (début de la phrase n05), "n05f" (sa fin), "n05+0.4", "fin-0.3" (fin du film, avant la carte de fin)."""
import json, math, os, re, subprocess, sys
F = os.path.abspath(sys.argv[1]); M = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = json.load(open(f'{F}/film.json', encoding='utf-8')); D = f'{F}/construit'; os.makedirs(D, exist_ok=True)
V = os.path.join(F, J.get('voix', 'voice')); FPS = 24; cues = json.load(open(f'{V}/cues.json', encoding='utf-8'))['cues']; FIN = float(J.get('carte_fin', 7))
EDIT = math.ceil((cues[-1]['t1'] + .7) * FPS) / FPS; TOTAL = EDIT + FIN
C = {c['id']: c for c in cues}
def sec(x):
    if not isinstance(x, str): return float(x)
    m = re.fullmatch(r'(fin|\w+?)(f?)\s*([+-]\s*[\d.]+)?', x.strip())
    if not m: raise SystemExit(f'instant illisible : {x!r}')
    n, f, d = m[1], m[2], float((m[3] or '0').replace(' ', ''))
    if n == 'fin' or n + f == 'fin': return EDIT + d
    if n not in C: raise SystemExit(f'phrase inconnue : {x!r}')
    return C[n]['t1' if f else 't0'] + d
def res(l, *k): return [{**q, **{i: round(sec(q[i]), 3) for i in k if i in q}} for q in l]
# sous-titres à l'écran : les morceaux d'une phrase se partagent son temps selon leur longueur
plain = lambda h: re.sub(r'<[^>]+>', ' ', h); caps = []
for c in cues:
    ch = J['legendes'].get(c['id'])
    if not ch: continue
    w = [len(plain(h)) for h in ch]; tot = sum(w); t = c['t0']
    for k, h in enumerate(ch):
        d = (c['t1'] - c['t0']) * w[k] / tot; caps.append(dict(t0=round(t - .06, 2), t1=round(t + d + (.18 if k == len(ch) - 1 else -.1), 2), html=h)); t += d
for a, b in zip(caps, caps[1:]):
    if a['t1'] > b['t0']: raise SystemExit(f'sous-titres qui se chevauchent : {a} / {b}')
fmt = J.get('format', '9:16'); px = {'9:16': [1080, 1920], '16:9': [1920, 1080]}[fmt]
R = {**J, 'EDIT': round(EDIT, 4), 'TOTAL': round(TOTAL, 4), 'fps': FPS, 'images': round(TOTAL * FPS), 'format': fmt, 'format_px': px, 'habillage': J.get('habillage', 'thin-section'), 'legendes': caps, 'hook_fin': sec(J.get('hook_fin', 'n01f+0.14')),
     'figs': res(J.get('figs', []), 'de', 'a'), 'etiquettes': res(J.get('etiquettes', []), 'de', 'a'), 'puces': res(J.get('puces', []), 'de', 'a'), 'chapitres': res(J.get('chapitres', []), 't'), 'sons': res(J.get('sons', []), 't', 't1'), 'controle': [dict(t=round(sec(q['t'] if isinstance(q, dict) else q), 3), **({'sujet': q['sujet']} if isinstance(q, dict) and 'sujet' in q else {})) for q in J.get('controle', [1.8])]}
json.dump(R, open(f'{D}/film.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
h = f'// Écrit par outils/preparer.py, ne pas modifier.\n#pragma once\nconst float EDIT = {EDIT:.4f}f, TOTAL = {TOTAL:.4f}f, FPS = {FPS};\nconst int FORMAT_L = {px[0]}, FORMAT_H = {px[1]};\nnamespace voix {{   // début et fin de chaque phrase\n' + ''.join(f"const float {c['id']} = {c['t0']:.3f}f, {c['id']}f = {c['t1']:.3f}f;\n" for c in cues) + '}\n'
if not os.path.exists(f'{D}/temps.h') or open(f'{D}/temps.h').read() != h: open(f'{D}/temps.h', 'w').write(h)
# les événements que lit le mixage : ceux du film, les phrases, les étiquettes
ev = R['sons'] + [dict(t=c['t0'], type='sub', t1=c['t1'], text=c['text']) for c in cues] + ([] if any(e['type'] == 'label' for e in R['sons']) else [dict(t=q['de'], type='label', id=q['repere']) for q in R['etiquettes']])
json.dump(dict(dur=round(EDIT, 4), ev=sorted(ev, key=lambda e: e['t'])), open(f'{D}/events.json', 'w'), ensure_ascii=False)
hms = lambda t: f'{int(t // 3600):02d}:{int(t // 60 % 60):02d}:{int(t % 60):02d},{round(t % 1 * 1000) % 1000:03d}'
open(f"{D}/{J['fichier_srt']}" if 'fichier_srt' in J else f"{D}/thin-section-{J['no']}.en.srt", 'w', encoding='utf-8').write('\n'.join(f"{i}\n{hms(c['t0'])} --> {hms(c['t1'])}\n{c['text']}\n" for i, c in enumerate(cues, 1)))
subprocess.run([sys.executable, f"{M}/habillage/{R['habillage']}/textes.py", 'lame', D], check=True)
print(f"film {EDIT:.2f} s + fin {FIN:g} s = {R['images']} images, {len(caps)} sous-titres, {len(ev)} événements sonores")
