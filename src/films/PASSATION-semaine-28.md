# Passation : films de la semaine du 28 déc. (23 déc. 15h20)

Repris par une session Opus 5.6. Cette session (Opus 5.5) ne touche plus à ces 4 films.

## État
- 010-popcorn, 011-chameleon, 012-hiccups, longs/L03-volcano : film.json, scenes.h, voix (voice/), FACTS.md, captions.json faits et vérifiés sur images fixes (540 px). Textes YT/FB dans Drive pending/TS-010, TS-011, TS-012, TS-L03.
- Son sur GitHub (workflow « Moteur », mode son, poussé via moteur/rendre.json) : runs Moteur #6 (010, id 51363620445), #7 (011, 51363642934), #8 (012, 51363667344), #9 (L03, 51363690618), tous EN FILE derrière l'essai de style (branche claude/project-thread-9qhera). Résultats attendus dans diag/moteur-6 … moteur-9. Ne pas les annuler.
- Habillage : choix de style de Jafir encore ouvert.

## Hoquet (012)
- Jafir a choisi la silhouette humaine (« celui du bas ») et la veut plus proche de la réalité.
- scenes-silhouette-humaine.h = variante validée en principe (épaules, bras, menton), PAS encore copiée sur scenes.h. Ouverture recadrée dans les deux fichiers (le titre ne passe plus sur la tête).
- À faire (demande du coordinateur) : vrai corps humain (proportions, nez, lèvres, menton, oreille, yeux clos, cou, clavicules, bras complets ou coupés proprement par le cadre, peau crédible) ; plus de moignons ni de bras entaillé à la coupe (~4,2 s) ; intérieur plus anatomique (poumon, diaphragme, trachée, larynx, cavité nasale, bouche) vérifié à une source, sans contredire narration ni étiquettes ; licence notée si modèle 3D externe (le moteur est SDF pur, pas de maillage). Surveiller le temps par image. Planche d'images fixes (ouverture, coupe, respiration, fermeture des cordes) dans /mnt/project-files/thin-section/ avant tout rendu complet.
- Aucune ébauche du nouveau corps n'a été écrite par cette session.

## Pièges connus
- Pousser moteur/rendre.json sur une branche claude/** lance un run « Moteur ».
- Ne jamais committer construit/ ni de vidéo.
- Test local : python3 moteur/outils/preparer.py <dir> && moteur/outils/compiler.sh <dir> ; dans construit : ./film anchors > ancres.json ; ./film still . 540 8 <t…> ; python3 ../../../../moteur/habillage/thin-section/textes.py still . f_*.ppm
- Dans tissu(), cav() et lung() doivent utiliser torso() (tronc seul), sinon les bras sont creusés.
- Le titre d'ouverture occupe le tiers haut de l'image jusqu'à ~3 s : garder la tête en dessous.
- Release : Jafir lance release.yml lui-même (create), artifact moteur-N (pas film-N). Rien de publié ni programmé sans son oui.
- Upload Drive par référence : fichiers sous /home/user, pas /tmp.
- Plan de samedi 26 : netteté en 1080, puis rendus complets volcan d'abord (≈ 8 h), puis popcorn, caméléon, hoquet (≈ 2 h 30 chacun).
