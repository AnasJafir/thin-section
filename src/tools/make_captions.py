"""Thin Section: one captions.json per film -> four .txt files (YouTube, Instagram, TikTok, Facebook), text to paste plus the settings.
usage: python3 tools/make_captions.py films/<film>/captions.json <out-dir>
The English blocks come from captions.json (already humanised and checked against the film's sources); the settings are the same for every film."""
import json, sys, pathlib, re
spec = json.load(open(sys.argv[1], encoding='utf-8')); out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
SEP = '-' * 50; no, name, kw = spec['no'], spec['name'], spec['keyword']
HOUR = "17 h 00, heure de Casablanca (17 h à Londres, midi à New York). De mi-mars à début novembre, 16 h 00 pour rester à midi à New York."
DISC = "3D animation rendered in code. The narrator is a synthetic voice. Music: CC0 samples by Versilian Studios."
src_full = "Sources\n" + "\n".join(f"{i + 1}. {s['what']}: {s['ref']}, {s['url']}" if s.get('ref') else f"{i + 1}. {s['what']}: {s['url']}" for i, s in enumerate(spec['sources']))
src_short = "Sources: " + "; ".join(spec['sources_short']) + "."
tags = lambda k: ' '.join(spec['hashtags'][k])
blk = lambda label, text: f"{label}\n{SEP}\n{text}\n{SEP}\n"
head = lambda plat, extra='': f"THIN SECTION No. {no} · {name} · {plat}\nVidéo : {spec['video']}\n{extra}Mot-clé principal : {kw}\nMots-clés secondaires : {', '.join(spec['secondary'])}\n\n\n"
yt = head('YOUTUBE SHORTS', f"Sous-titres : {spec['srt']}\n")
yt += blk("1. TITRE  (limite 100 caractères ; le mot-clé est au début)", spec['title']) + "Variantes à tester plus tard, une seule à la fois :\n" + "".join(f"   {v}\n" for v in spec['title_alt']) + "\n\n"
yt += blk("2. DESCRIPTION  (limite 5 000 caractères ; copier tout le bloc, hashtags compris)", f"{spec['youtube']}\n\n{src_full}\n\n{DISC}\n\n{tags('youtube')}") + "\n\n"
yt += blk("3. TAGS  (champ « Tags » de YouTube Studio sur ordinateur ; rôle mineur)", ', '.join(spec['tags'])) + "\n\n"
yt += blk("4. COMMENTAIRE À ÉPINGLER  (facultatif ; à poster toi-même après la mise en ligne)", "What should we cut open next?") + "\n\n"
yt += f"""5. RÉGLAGES AU MOMENT DE PUBLIER
- Heure conseillée : {HOUR} C'est une hypothèse de départ, à corriger avec les statistiques de la chaîne après six vidéos.
- Audience : « Non, ce contenu n'est pas conçu pour les enfants ».
- Contenu modifié ou synthétique : répondre « Oui ». YouTube ne l'exige pas pour une animation, mais l'image est photoréaliste et la voix est synthétique. YouTube indique que cette déclaration ne réduit ni l'audience ni les revenus.
- Catégorie : Éducation. Langue de la vidéo : anglais.
- Sous-titres : importer {spec['srt']} en anglais.
- Playlist : {spec['series']}.
- Miniature : l'image à 2 secondes (la question à l'écran), ou {spec['cover']}.
"""
ig = head('INSTAGRAM REELS', f"Couverture : {spec['cover']}\n")
ig += blk("1. LÉGENDE  (limite 2 200 caractères ; les 125 premiers sont visibles sans cliquer ; copier tout le bloc)", f"{spec['instagram']}\n\nWhat should we cut open next?\n\n{src_short}\n\n{DISC}\n\n{tags('instagram')}") + "\n\n"
ig += f"""2. RÉGLAGES AU MOMENT DE PUBLIER
- Heure conseillée : {HOUR} Hypothèse de départ, à corriger avec les statistiques du compte après six vidéos.
- Hashtags : cinq au maximum. C'est la limite officielle d'Instagram depuis décembre 2025, dans la légende comme en commentaire. Le bloc ci-dessus en contient exactement cinq.
- Libellé IA : l'activer au moment du partage. Meta peut l'exiger dès qu'un contenu a une image photoréaliste ou une voix réaliste créée par IA, et un contenu réaliste non déclaré peut être pénalisé.
- Couverture : {spec['cover']}. La question reste lisible dans le recadrage 3:4 de la grille du profil.
- Sous-titres automatiques d'Instagram : les laisser désactivés, le texte est déjà dans l'image.
- Publier directement dans Instagram plutôt que par le partage automatique vers Facebook, pour que chaque plateforme garde sa propre légende.
- Compte : professionnel (Créateur) et public. C'est la condition pour que les Reels puissent aussi apparaître dans Google.
- Ne pas utiliser #thinsection : ce hashtag appartient aux photos de roches au microscope.
"""
tk = head('TIKTOK').replace(f"Mot-clé principal : {kw}\n", f"Mot-clé principal : {kw} (placé dans la première ligne, là où TikTok le lit pour sa recherche)\n")
tk += blk("1. LÉGENDE  (4 000 caractères dans l'application, 2 200 par un outil de planification ; ce bloc passe dans les deux cas)", f"{spec['tiktok']}\n\nWhat should we cut open next?\n\n{src_short}\n\n{DISC}\n\n{tags('tiktok')}") + "\n\n"
tk += f"""2. RÉGLAGES AU MOMENT DE PUBLIER
- Heure conseillée : {HOUR} Hypothèse de départ, à corriger avec les statistiques du compte après six vidéos.
- Hashtags : cinq, pas plus. Au-delà du cinquième, ils ne compteraient plus.
- Contenu généré par l'IA : activer ce réglage dans « Plus d'options » avant de publier. TikTok demande de signaler tout contenu IA dont l'image ou le son paraît réaliste.
- Couverture : choisir l'image à 2 secondes (la question à l'écran).
- Sous-titres automatiques : les laisser désactivés, le texte est déjà dans l'image.
- Son : garder le son d'origine de la vidéo, ne pas ajouter de musique TikTok par-dessus.
"""
fbk = head('FACEBOOK REELS', f"Couverture : {spec['cover']}\n")
fbk += blk("1. TEXTE DU REEL  (court : moins de 500 caractères ; copier tout le bloc, hashtags compris)", f"{spec['facebook']}\n\nWhat should we cut open next?\n\nSources in the first comment. 3D animation rendered in code. The narrator is a synthetic voice.\n\n{tags('facebook')}") + "\n\n"
fbk += blk("2. PREMIER COMMENTAIRE  (à poster toi-même sous le Reel : ce sont les sources annoncées dans le texte)", src_full) + "\n\n"
fbk += f"""3. RÉGLAGES AU MOMENT DE PUBLIER
- Texte court : Facebook signale lui-même qu'une légende longue dessert une vidéo. Les sources vont dans le premier commentaire, à poster juste après la mise en ligne.
- Heure conseillée : {HOUR} Hypothèse de départ, à corriger avec les statistiques de la Page après six vidéos.
- Publier comme Reel depuis la Page Thin Section, audience « Public ».
- Hashtags : trois, pas plus. Sur Facebook, en mettre beaucoup dessert la portée.
- Libellé IA : l'activer au moment du partage, pour la même raison que sur Instagram (image photoréaliste, voix synthétique réaliste).
- Couverture : {spec['cover']}.
- Mettre en ligne le fichier d'origine, pas une copie téléchargée depuis une autre plateforme : Facebook met en avant le contenu original.
"""
LIM = {'youtube': {'1.': 100, '2.': 5000, '3.': 500}, 'instagram': {'1.': 2200}, 'tiktok': {'1.': 2200}, 'facebook': {'1.': 500}}
MAXTAG = {'youtube': 3, 'instagram': 5, 'tiktok': 5, 'facebook': 3}
BAD = ['—', '–', 'delve', 'tapestry', 'testament', 'pivotal', 'crucial', 'robust', 'vibrant', 'meticulous', 'showcase', 'underscore', 'leverage', 'foster', 'seamless', 'elevate', 'not just', 'not only', 'serves as', 'boasts', 'in conclusion', 'ultimately', 'worth noting', 'did you know']
for k, txt in (('youtube', yt), ('instagram', ig), ('tiktok', tk), ('facebook', fbk)):
    (out / f'{k}.txt').write_text(txt, encoding='utf-8')
    parts = txt.split(SEP + '\n'); labels = [p.strip().split('\n')[-1] for p in parts[0::2]]
    for lab, body in zip(labels, parts[1::2]):
        key = lab[:2]; lim = LIM[k].get(key); n = len(body.rstrip('\n')); ht = len(re.findall(r'#\w+', body)); bad = [b for b in BAD if b in body.lower()]
        flag = ('TOO LONG ' if lim and n > lim else '') + ('TOO MANY TAGS ' if key in ('1.', '2.') and ht > MAXTAG[k] and k != 'youtube' or (k == 'youtube' and key == '2.' and ht > 3) else '') + (f'TELLS {bad}' if bad else '')
        print(f'{k:9s} {lab[:34]:34s} chars={n:5d} limit={lim} hashtags={ht} {flag or "ok"}')
