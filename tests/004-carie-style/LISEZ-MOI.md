# Carie, style « un bloc au soleil » : essai, rien n'est publié

Même narration, même musique, même durée que la carie v2 (tests/004-carie-v2) ; seul le style change. Le moteur est celui de la v2, avec un sol, un ciel de couleur et une couverture (part de décor visible).

## Les règles du style (valables pour toutes les séries)
1. **Un bloc découpé dans le monde.** Le sujet est un morceau aux faces nettes, posé au soleil : gencive et dents, fagot de prismes, demain une carotte de roche, une tranche de fromage, un pan de peau.
2. **Un fond de couleur par série**, choisi à l'opposé des matières de la série (The body : bleu). Il change quand l'histoire bascule : ambre pendant l'attaque acide, corail pour la douleur. `skyAt` dans `film.h`.
3. **Un mot géant derrière l'objet**, qui passe devant lui. Un seul mot à la fois, en minuscules, Bricolage Grotesque (OFL). `WORDS` dans `text.py`.
4. **La partie nommée garde sa couleur**, tout le reste prend celle du fond (`ck` dans `jaw.h`). Pas de traits ni d'étiquettes.
5. **Le mot du sous-titre a la couleur de la chose** à l'écran (`KEY` dans `text.py`).
6. **Carte de fin :** une lame mince monte du bloc, derrière elle le nom de la page.

## Utilisation
- Image fixe : `./build.sh carie && ./carie sky > sky.json && ./carie still <dossier> 1080 16 <secondes…> && python3 text.py still sky.json <dossier>/*.ppm`.
- Film : modifier `render.json` et pousser (workflow « Carie, nouveau style »). `from_run` reprend des images déjà rendues et ne refait que textes, son et montage.
- `cote.py` : vidéo côte à côte avec la v2.
- À sourcer avant toute publication (absent de la fiche FACTS du No. 004) : la gencive, l'os, et l'émail creusé par le cœur des prismes.
