"""Commence un film à partir du modèle. usage : nouveau.py <numéro> <mot-clé> ["Série"]     ex. : nouveau.py 010 volcano "The Earth"
Crée src/films/<numéro>-<mot-clé>/ (ou src/longs/ pour un numéro qui commence par L, en 16:9)."""
import json, os, re, shutil, sys
no, mot = sys.argv[1:3]; serie = sys.argv[3] if len(sys.argv) > 3 else None; R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); M = f'{R}/moteur'
if not re.fullmatch(r'\d{3}|L\d{2}', no) or not re.fullmatch(r'[a-z0-9-]+', mot): raise SystemExit('numéro : 010 ou L03 ; mot-clé : minuscules, chiffres et tirets')
long = no[0] == 'L'; D = f"{R}/src/{'longs' if long else 'films'}/{no}-{mot}"
if os.path.exists(D): raise SystemExit(f'existe déjà : {D}')
shutil.copytree(f'{M}/modele', D, ignore=shutil.ignore_patterns('construit', '__pycache__')); p = f'{D}/film.json'; s = open(p, encoding='utf-8').read()
s = s.replace('"no": "000"', f'"no": "{no}"').replace('thin-section-000-model', f'thin-section-{no}-{mot}')
if long: s = s.replace('"format": "9:16"', '"format": "16:9"')
if serie:
    if serie not in json.load(open(f'{M}/habillage/thin-section/charte.json'))['series']: raise SystemExit(f'série inconnue : {serie}')
    s = s.replace('"serie": "The Earth"', f'"serie": "{serie}"')
json.loads(s); open(p, 'w', encoding='utf-8').write(s); print(os.path.relpath(D, R))
