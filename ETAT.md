# Thin Section : état du travail (passation)

Fiche tenue à jour à chaque étape. Elle permet à n'importe quelle conversation Claude de reprendre le travail : lis-la d'abord, puis `WORKFLOW.md`.
Dernière mise à jour : 12 déc. 2026, 03h40 (heure du Maroc).
Repo de travail : **AnasJafir/thin-section** (historique propre ; à passer en public par Jafir). L'ancien repo `thinsection-films` reste privé comme archive ; ne plus y travailler.

## Films
| Film | État | Où |
|---|---|---|
| No.001 huile d'olive | Publié le 9 déc. (à la main) | Drive `published/TS-001-olive-oil/`, sources `src/films/001-olive-oil/` |
| No.002 chocolat | Publié le 11 déc. à 17h (Metricool) | Drive `pending/TS-002-chocolate/` (à déplacer dans `published/` par Jafir), sources `src/films/002-chocolate/` |
| No.003 lait | En rendu sur GitHub (nuit du 12 déc.) ; à valider par Jafir, **rien publié ni programmé** | `src/films/003-milk/` ; livraison prévue dans Drive `pending/TS-003-milk/` |
| No.004 carie, 005 diamant, 006 géode | Sujets prévus, rien de produit | — |

## Ce qui tourne
- Rendu complet du No.003 : GitHub Actions, workflow « Film complet » (`.github/workflows/film.yml`), run 48926064650, lancé le 12 déc. à 03h36. 9 tâches en parallèle (8 tranches de 210 images + la carte de fin), puis une tâche d'assemblage (son, sous-titres, vidéo, couverture). Durée prévue : 1 à 3 h.
  Suivre : `gh api repos/AnasJafir/thin-section/actions/runs/48926064650 --jq .status,.conclusion`. Contrôles sur la branche `diag`, dossier `diag/film-1/`.

## No.003 (lait) : choix faits sans Jafir (à valider)
- Sujet « How does a cow turn grass into milk? », série Animals (couleur #35BFA9), 13 phrases, 68,75 s + carte de fin 7 s = 75,75 s ; voix George (Kokoro bm_george, vitesse 0,9).
- Parcours : herbe et verre de lait → maquette de l'estomac coupée (rumen, réseau, feuillet, caillette) → microbes du rumen → rumination → sang → mamelle coupée → alvéoles → trayon → retour au verre (la dernière phrase reprend la question).
- Chiffres à l'écran : ≈ 100 L (rumen), jusqu'à 70 % de l'énergie, 8–9 h de rumination par jour, 500 L de sang pour 1 L de lait, ocytocine. Sources : `src/films/003-milk/FACTS.md` (UMN Extension, WSU, FAO, Goff et al.).
- Musique en fa majeur, 27 mesures ; bruitages nouveaux : battement de cœur (sang), petits clics (acides, gouttes de lait), contraction (alvéoles). Son vérifié ici : −14 LUFS, aucun clic.
- Carte de fin : lame TS–003 « Udder · Bos taurus · MAMMARY GLAND, SECTION · ANIMALS », coupe de glande mammaire dessinée en code.
- Textes des 4 réseaux : `captions.json` (passés au humanizer ; Facebook 376 caractères avec hashtags). Mot-clé « how is milk made » : volume de recherche **non vérifié** (vidIQ pas consulté).
- Reconnaissance vocale de contrôle (Whisper base) : tout correspond, sauf deux homophones sans gravité (« chews » entendu « choose », « udder » entendu « other ») ; le texte est de toute façon affiché à l'écran.
- Images non contrôlées avant le rendu : 57 s, 60,5 s, 65 s (la capture test dépassait 30 s). À regarder sur la planche du rendu.

## Ce qui bloque ou attend
- Passage en public : Jafir a dit oui (12 déc.), mais la session Claude Duet ne peut pas changer les réglages d'un repo. Jafir le fait lui-même (Settings > General > Danger Zone > Change visibility > Public). Une fois public : minutes d'Actions gratuites sans limite sur les serveurs standards. Historique nettoyé (plus d'e-mail personnel). Pour les dépôts par le site GitHub, Jafir peut cocher « Keep my email addresses private » dans ses réglages e-mail GitHub.
- La vidéo finale ne peut pas aller dans Drive depuis la session Claude Duet (pas de vidéo dans git, artefacts GitHub non téléchargeables d'ici). Elle est dans l'artefact « film-N » du run (page du run sur GitHub > Artifacts, gardé 30 jours) : Jafir la télécharge et la dépose dans Drive `pending/TS-003-milk/`.
- La session Claude Duet ne peut pas installer Chromium ni télécharger les artefacts GitHub : tout rendu passe par GitHub Actions, et les contrôles se lisent sur la branche `diag`.

## Prochaine action
1. Attendre la fin du run 48926064650, lire `diag/film-1/` (planche, son, volume), puis ranger dans Drive `pending/TS-003-milk/` : couverture, .srt, sources.txt, STATUT.txt, 4 fichiers de textes.
2. Jafir : télécharger la vidéo (artefact du run), la regarder, valider ou demander des retouches. Ensuite seulement : programmation Metricool.
3. Une fois `thin-section` public, minutes d'Actions illimitées : le rendu complet ne coûte plus rien.

## Comment reprendre
- Film complet : GitHub > Actions > « Film complet » > Run workflow (`target`, `slug`, `frames` = durée × 24). En ligne de commande : `gh api -X POST repos/AnasJafir/thin-section/actions/workflows/film.yml/dispatches -f ref=main -f 'inputs[target]=src/films/003-milk' -f 'inputs[slug]=thin-section-003-milk' -f 'inputs[frames]=1650'`
- Images test d'un film : « Stills » (`target`, `times` en secondes) ; résultat dans `diag/stills-N/`.
- Extrait : GitHub > Actions > « Render film » > Run workflow, avec `target` = `src/films/002-chocolate`, `t0`/`t1` en secondes (ou `t1` = `fin` pour le film complet, encore limité par les 6 h).
  En ligne de commande : `gh api -X POST repos/AnasJafir/thin-section/actions/workflows/render.yml/dispatches -f ref=main -f 'inputs[target]=src/films/002-chocolate' -f 'inputs[t0]=30' -f 'inputs[t1]=33'`
- Lire le résultat sans télécharger la vidéo : branche `diag`, dossier `diag/run-N/` (planche d'images, spectre, volume, clics, durées).
- Rendu sur le PC de Jafir : voir `src/LISEZ-MOI-SOURCES.md` (lemo-opuscar commit `439b98a`, `LEMO_ANGLE=swiftshader`, `sh src/films/00X-sujet/build.sh`).
- Son seul, sans navigateur : `LIB=<lemo-opuscar> <lemo-opuscar>/.venv/bin/python src/films/002-chocolate/mix_002.py` (écrit `out/mix.wav`).

## Mesures et vérifications
- 12 déc. : extrait No.002 30–33 s rendu sur GitHub en qualité finale : 16 s par image (run 4), image nette.
- 12 déc. : son publié du No.002 comparé au mix refait depuis les sources : identiques (corrélation 1,0 ; −14,0 LUFS ; aucun clic ni coupure).
- 12 déc. : le son « saccadé » du premier essai (démo marker-paper) est le bruitage du feutre de la démo, pas un défaut.

## Règles à respecter
- Réponses en français ; aucun e-mail envoyé à la place de Jafir ; toute action risquée signalée avant.
- Pas de vidéos dans git (elles vont dans Drive `Thin Section/pending/` puis `published/`).
- Crédit Claude Duet : à 95 % des 500 $ de la semaine, s'arrêter, mettre cette fiche à jour et laisser la suite à la conversation Claude habituelle de Jafir.
- Textes publiés : passés au « humanizer » ; légende Facebook sous 500 caractères.
