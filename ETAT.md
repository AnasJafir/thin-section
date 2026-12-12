# Thin Section : état du travail (passation)

Fiche tenue à jour à chaque étape. Elle permet à n'importe quelle conversation Claude de reprendre le travail : lis-la d'abord, puis `WORKFLOW.md`.
Dernière mise à jour : 12 déc. 2026, 03h20 (heure du Maroc).
Repo de travail : **AnasJafir/thin-section** (historique propre ; à passer en public par Jafir). L'ancien repo `thinsection-films` reste privé comme archive ; ne plus y travailler.

## Films
| Film | État | Où |
|---|---|---|
| No.001 huile d'olive | Publié le 9 déc. (à la main) | Drive `published/TS-001-olive-oil/`, sources `src/films/001-olive-oil/` |
| No.002 chocolat | Publié le 11 déc. à 17h (Metricool) | Drive `pending/TS-002-chocolate/` (à déplacer dans `published/` par Jafir), sources `src/films/002-chocolate/` |
| No.003 lait, 004 carie, 005 diamant, 006 géode | Sujets prévus, rien de produit | — |

## Ce qui tourne
- Rien en ce moment.

## Ce qui bloque ou attend
- Passage en public : Jafir a dit oui (12 déc.), mais la session Claude Duet ne peut pas changer les réglages d'un repo. Jafir le fait lui-même (Settings > General > Danger Zone > Change visibility > Public). Une fois public : minutes d'Actions gratuites sans limite sur les serveurs standards. Historique nettoyé (plus d'e-mail personnel). Pour les dépôts par le site GitHub, Jafir peut cocher « Keep my email addresses private » dans ses réglages e-mail GitHub.
- Rendu complet pas encore automatisé : un film = environ 7 h 45 de calcul sur 2 processeurs, au-delà de la limite de 6 h par tâche GitHub. Il faut découper le rendu en plusieurs tâches parallèles, puis une tâche d'assemblage.
- La session Claude Duet ne peut pas installer Chromium ni télécharger les artefacts GitHub : tout rendu passe par GitHub Actions, et les contrôles se lisent sur la branche `diag`.

## Prochaine action
1. Une fois `thin-section` public, relancer un extrait pour mesurer la vitesse des serveurs publics (4 processeurs annoncés).
2. Écrire le rendu complet découpé (`render.yml` : une matrice de tâches avec `pipeline/render_range.mjs --start`, puis l'assemblage avec `assemble.sh`).
3. Produire le No.003 (lait) en partant d'une copie de `src/films/002-chocolate/`.

## Comment reprendre
- Lancer un rendu : GitHub > Actions > « Render film » > Run workflow, avec `target` = `src/films/002-chocolate`, `t0`/`t1` en secondes (ou `t1` = `fin` pour le film complet, encore limité par les 6 h).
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
