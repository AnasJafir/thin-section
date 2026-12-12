# Thin Section : sources de production

Archive du 9 décembre 2026. Elle contient tout ce qu'il faut pour refaire ou corriger les films No. 001 et No. 002 et pour produire les suivants dans une nouvelle session de travail.

## Contenu

- `films/001-olive-oil/`, `films/002-chocolate/` : le code de chaque film (`film.js`), la narration (`voice/`, `narration.js`), le mixage (`mix_*.py`), la lame de fin (`endcard/`), les scripts `build.sh`, `render.sh`, `assemble.sh`, les faits (`FACTS.md`), les captions (`captions.json`).
- `tools/render_resumable.mjs` : rendu par morceaux de 30 images, qui reprend après une coupure.
- `tools/make_captions.py` : écrit les quatre fichiers de captions et fait les contrôles.
- `identity/` : logo, lockup, bannières, carte d'introduction (`logo.js`), feuille de style `brand.css`, polices.
- `ds/` : fichiers du design system.
- `olive-clean/` : la version d'essai de l'huile d'olive.

Les rendus (`out/`) et les vidéos finies ne sont pas dans l'archive : les vidéos sont dans `pending` et `published`.

## Remettre en route dans une nouvelle session

1. Cloner la bibliothèque : `git clone https://github.com/lemomo-ai/lemo-opuscar` (version utilisée : commit `439b98a`, sans modification locale).
2. Suivre son README pour l'installation : `npm install`, navigateur Chromium de Playwright, environnement Python `.venv` avec les fichiers `requirements*.txt` (voix et musique compris).
3. Décompresser cette archive à côté, par exemple dans `~/thin-section/`.
4. Rendu sans carte graphique : `export LEMO_ANGLE=swiftshader`.
5. Un film complet : `LIB=<chemin de lemo-opuscar> sh films/00X-sujet/build.sh`.
6. Images de test : `node core/render/still.mjs <dossier du film> <temps…> --size 1080x1920 --q 'pr=1&ss=1'` (qualité finale : `pr=1.25&ss=1.25`).

## Pour un nouveau film

Copier `films/002-chocolate/` comme point de départ : la boîte à outils de coupe (début de `film.js`), `voice_build.py`, `make_narration.py`, `render.sh`, `assemble.sh` et `endcard/` se réutilisent tels quels. La marche à suivre complète est dans le document de workflow.
