# Le nouveau moteur (depuis le 23 déc. 2026)

Tous les films commencés après cette date se font ici. L'image est calculée par notre propre programme (C++ sans aucune bibliothèque) : pas de lemo-opuscar, pas de navigateur, pas de modèle 3D téléchargé. L'ancienne chaîne (`film.yml`, `stills.yml`, `src/films/001` à `009`) reste en place comme secours.

## Ce qui est réutilisable, ce qui est propre à un film

| Dossier | Contenu | On y touche pour un film ? |
|---|---|---|
| `coeur/` | `engine.h` lumière, matières, formes, bruit, caméra ; `film.h` plans, fondus, débruitage, image finale ; `scene_sdf.h` scène de départ (volume, plan de coupe, petits objets) | non, sauf pour améliorer le moteur |
| `habillage/<nom>/` | la charte : `charte.json` couleurs, polices, places ; `textes.py` textes à l'écran ; `look.h` fond, étalonnage, halo, grain ; `fin.h` carte de fin | non ; un nouveau style = un nouveau dossier |
| `son/` | `voix.py` pose les phrases sur l'horloge ; `mix.py` musique et bruitages | non |
| `outils/` | préparer, compiler, découper, monter, contrôler | non |
| `modele/` | le plus petit film complet (un galet) : c'est lui qu'on copie | non |
| `exemples/carie/` | la carie v2, exemple riche : dent, gencive, émail grossi, bactéries, ions | à lire pour s'inspirer |
| `src/films/NNN-sujet/` | **le film** : `film.json` (textes, instants, sons), `scenes.h` (objets, caméras, lumières), `voice/`, `FACTS.md`, `captions.json` | oui, uniquement ça |

Changer de style : copier `habillage/thin-section` sous un autre nom, modifier la copie, et mettre `"habillage": "<nom>"` dans le `film.json`. Les scènes ne changent pas. Ce que `fin.h` et `look.h` doivent fournir est écrit en tête de `coeur/film.h`.

### Le style de tous les films : `thin-section-couleurs` (validé par Jafir le 23 déc. à 17h17)

C'est l'habillage par défaut : rien à écrire dans `film.json`, sauf la liste `couleurs`. L'ancien (`"habillage": "thin-section"`) ne sert plus que de base et pour la carie v2 d'origine.

Même image, mêmes étiquettes, même carte de fin que `thin-section` ; deux règles en plus, demandées par Jafir le 23 déc. :

1. **Le sous-titre du bas** suit la voix en grand : Bricolage Grotesque gras, corps 66 en 1080×1920, ligne de base à y = 1478, sans encadré. Une ombre douce presque noire le tient lisible sur fond clair comme sur fond sombre. Une ligne trop longue se réduit toute seule. Chaque ligne arrive sur la pause de la voix (`"caler": false` pour l'ancien calcul, estimé à la longueur du texte).
2. **Un mot qui nomme une chose visible prend la couleur de cette chose**, partout où il apparaît : sous-titre, nom de l'étiquette, puce. L'anneau de l'étiquette garde la teinte de la série (de la couleur de l'objet, il s'y perdrait). Une chose = une couleur pour tout le film ; ses autres noms (plaque, bacteria) partagent la sienne.

Dans `film.json` :

```json
"couleurs": {"calcium": "#FFE07A", "phosphate": "#FF9A8C", "plaque|bacteria|Streptococcus mutans": "#4FD3B4"}
```

- Relever la couleur sur l'image rendue, puis l'éclaircir jusqu'à ce qu'elle se lise sur fond noir et sur fond clair (regarder les deux à 100 %).
- Deux choses citées ensemble doivent se distinguer d'un coup d'œil. Sinon, changer la couleur de l'objet dans la scène, pas celle du mot seul.
- Ne pas colorer un mot dont la chose n'apparaît jamais à l'image, ni un mot trop général (« tooth »). Une chose blanche (sucre) garde un mot blanc.
- Écrire chaque forme utilisée (« rods », « enamel rods »). Avec `couleurs`, les `<b>` ne colorent plus rien. La question du début garde la teinte de la série.
- Contrôle obligatoire avant le rendu : `python3 moteur/outils/soustitres.py src/films/NNN-sujet /tmp/planches` fait une image par sous-titre. Tout regarder : couleur juste, lisible, étiquette posée sur la bonne chose, en-tête (marque et FIG.) dégagé.
- Exemples complets : `exemples/carie-sous-titres/film.json`, et les No.010, 011, 012 et L03.

## Faire un film

1. `python3 moteur/outils/nouveau.py 010 volcano "The Earth"` crée `src/films/010-volcano/` (numéro `L03` : film long 16:9 dans `src/longs/`).
2. **Faits d'abord** : `FACTS.md`. Chaque phrase, chaque chiffre **et chaque chose montrée** a sa source. Le moteur montre plus de choses qu'avant (tissus voisins, couches, mouvements) : ce qui n'a pas de source ne se dessine pas, ou se signale.
3. Texte de la voix dans `voice/lines.json` (`dit` au lieu de `text` seulement pour la prononciation). Voix : commande `voix` ci-dessous. Elle dépose `narration.wav` et `cues.json` sur la branche, et la vérification par reconnaissance vocale dans `diag/`.
4. `film.json` et `scenes.h`. Un instant s'écrit en secondes ou d'après la voix : `"n05"` (début de la phrase n05), `"n05f"` (sa fin), `"n05+0.4"`, `"fin-0.3"` ; en C++ : `voix::n05`, `voix::n05f`, `EDIT`.
5. Regarder vite et souvent, ici, en petit : voir « Sur place ».
6. **Netteté, obligatoire avant le rendu complet** (règle de Jafir) : commande `images` en 1080, avec dans `controle` la couverture (1,8 s), l'ouverture, un instant par scène, la dernière image. Regarder chaque recadrage `net_*.jpg` à 100 %. La note (`nettete.txt`) signale un sujet flou ou très lisse ; c'est l'œil qui décide.
7. Commande `film`. À la fin : `montage.txt`, `volume.txt`, `son.txt`, `grain.txt`, `planche-longue.jpg` et `couverture.jpg` dans `diag/moteur-<n>/`.
8. Release par Jafir, comme avant : `create`, `ts-NNN`, `run_id` = le run, `artifact` = **`moteur-<n>`** (et non plus `film-<n>`).

## Lancer un calcul sur GitHub

Écrire la commande dans `moteur/rendre.json`, la pousser sur la branche de travail (`claude/…`) : le workflow « Moteur » part tout seul. (Le bouton « Run workflow » n'existe qu'une fois `moteur.yml` dans `main`.)

```json
{"film": "src/films/010-volcano", "mode": "voix"}
{"film": "src/films/010-volcano", "mode": "images"}
{"film": "src/films/010-volcano", "mode": "images", "instants": [1.8, 12.5], "spp": 16}
{"film": "src/films/010-volcano", "mode": "son"}
{"film": "src/films/010-volcano", "mode": "film"}
{"film": "src/films/010-volcano", "mode": "film", "images_de": "51242547987"}
{"film": "src/films/010-volcano", "mode": "film", "images_de": "51242547987", "refaire": [[18.6, 22.4]]}
```

- `images_de` reprend les images d'un ou plusieurs runs (gardées 30 jours) et ne calcule que celles qui manquent : à utiliser après une panne, ou pour ne refaire que les textes, le son et le montage.
- `refaire` recalcule en plus ces passages (secondes), par exemple un plan corrigé.
- Options : `largeur` (1080), `spp` (échantillons par point, 16), `tranches` (20), `jusqu_a` (secondes, pour un essai court).

## Sur place, dans la session

```
python3 moteur/outils/preparer.py src/films/010-volcano && moteur/outils/compiler.sh src/films/010-volcano
cd src/films/010-volcano/construit && ./film anchors > ancres.json && ./film still . 270 8 1.8 6 12
python3 ../../../../moteur/habillage/thin-section-couleurs/textes.py still . f_*.ppm
```

Il faut `g++`, Python et Pillow. En 270 de large, quelques secondes par image ; en 1080, une à deux minutes. Pas de film complet ici.

## Outils de réalisme (ajoutés le 23 déc.)

- `coeur/maillage.h` : un maillage libre de droits devient un volume qu'on peut couper (corps du No.012) ; `Plat` : formes dessinées à plat pour les faces coupées.
- `coeur/nuee.h` : cendres, fumée, mousse. Des bouffées boursouflées versées dans une grille à chaque image, éclairées de l'intérieur (L03, plan 3).
- `coeur/relief.h` : terrain raviné par des gouttes d'eau, forêt en option (L03).
- `Mat::ras` adoucit les reflets rasants ; un voile ou un nuage laisse voir le fond à travers lui (`Px::vu`).
- Prononciation : le module `kokoro_onnx.tokenizer` donne les phonèmes d'un mot sans le modèle de voix. Corriger avec `dit` (« pummice », « guaneen »).

## Temps de calcul

- Un Short (67 s, 1 615 images, 1080×1920, 16 échantillons) : 31 h de machine, soit environ 2 h 20 avec 20 machines GitHub à la fois. L'ancienne chaîne : 45 h de machine pour le même film.
- Un film long (4 min 40, 6 800 images) : compter environ 130 h de machine, donc 7 h ou plus d'attente. **Le lancer la veille**, jamais le jour de la sortie, et pas en même temps qu'un Short (les 20 machines sont partagées).
- Le découpage mesure lui-même le coût de chaque plan et annonce une estimation dans le journal du run (étape « Découpage »).

## Défauts connus et réglages

- **Grain qui bouge** dans les plans très agrandis (bactéries, ions) : `l.spp = 2` dans le plan double ses échantillons ; `"grain": "fort"` dans `film.json` adoucit davantage. Mesure : `outils/grain.py`.
- **Trous ou hachures** sur une forme : baisser `pas` (0,88) de la scène, ou borner la distance (`min(d, .7f)`) quand la formule n'est pas une vraie distance.
- **Scène où une unité est minuscule à l'image** : `l.eps = 1.6e-3f`, sinon des points noirs.
- **Forme lente** (beaucoup de bruit dans la formule) : la calculer une fois dans une `Grid` (voir `JawData` dans l'exemple).
- Un `NaN` dans une couleur donne des carrés noirs : protéger les divisions et les `powf` de nombres négatifs.
- Étiquette qui ne s'affiche pas : son repère n'est pas donné par `l.an` dans ce plan à cet instant.

## Ce qui vient encore d'ailleurs

La voix (Kokoro, « George ») et les instruments de la musique se lisent avec deux fichiers de lemo-opuscar, à la version figée de `pipeline/LEMO_VERSION` : c'est le même son que les films précédents. Rien de lemo-opuscar ne sert à l'image.

## Vérifications faites le 23 déc.

- La carie recalculée avec ce moteur séparé : 18 instants comparés à l'original, 16 identiques au bit près, 2 avec au plus 6 points sur 129 600 qui diffèrent d'un niveau. Textes identiques sur 17 instants, repères identiques sur les 1 615 images.
- Mini-film neuf du dossier `modele/`, de bout en bout sur GitHub : voix (run 51351278397), film de 17 s en 6 tranches (run 51351804793), contrôle de netteté (run 51353911863), reprise d'images avec deux passages refaits (run 51353986156).
- Son de la carie refait par `son/mix.py` (run 51353945592) : même son que le No. 004 publié (corrélation 0,998, écart dû à la compression).
- Format 16:9 : vérifié sur des images fixes seulement, pas encore sur un film entier.
