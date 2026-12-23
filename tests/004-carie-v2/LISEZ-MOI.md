# Carie v2 : essai, rien n'est publié

Le Short No. 004 refait par le modèle seul : même narration, même musique, même durée ; image, moteur et objets écrits de zéro (C++ sans bibliothèque, textes avec Pillow).

- `engine.h` moteur (lancer de chemins, débruitage) ; `jaw.h` molaire, gencive, os, carie ; `micro.h` émail grossi, bactéries, acide, ions ; `slide.h` carte de fin ; `film.h` plans, caméras, lumières, étalonnage ; `text.py` textes à l'écran ; `cote.py` vidéo côte à côte.
- Image fixe : `./build.sh carie && ./carie still <dossier> 1080 16 <secondes…>`.
- Film : modifier `render.json` et pousser (workflow « Carie v2 »). `from_run` reprend les images de runs précédents et ne refait que textes, son et montage.
- Images du rendu retenu : runs 51242547987 et 51246441822 ; montage : run 51266624104.
- À savoir : la gencive, l'os et le creusement des prismes par le cœur ne sont pas dans la fiche FACTS du No. 004 ; à sourcer avant toute publication.
