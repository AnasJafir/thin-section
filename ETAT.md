# Thin Section : état du travail (passation)

Fiche tenue à jour à chaque étape. Elle permet à n'importe quelle conversation Claude de reprendre le travail : lis-la d'abord, puis `WORKFLOW.md`, puis `moteur/LISEZ-MOI.md`.
Dernière mise à jour : 1er janv. 2027, 17h (heure du Maroc), sur la branche `claude/films-semaine-4-janvier-ene0md`, qui contient le moteur, le style validé et tous les films jusqu'au L04. **Partir de cette branche pour le prochain film** tant qu'elle n'est pas dans `main` (la fusion attend le oui de Jafir).
Repo de travail : **AnasJafir/thin-section** (historique propre ; **public** depuis le 12 déc., donc minutes d'Actions gratuites). L'ancien repo `thinsection-films` reste privé comme archive ; ne plus y travailler.

## Nouveau moteur : adopté le 23 déc. (décision de Jafir, 13h50)
- Après comparaison de la carie refaite (`thin-section/carie-cote-a-cote.mp4` dans les fichiers du projet), Jafir adopte notre propre moteur pour **tous les films à venir** ; lemo-opuscar est mis de côté et ne sert plus que de secours. Le No.009 (25 déc.) et le L02 (27 déc.), déjà rendus, ne changent pas.
- Tout est dans `moteur/` : mode d'emploi `moteur/LISEZ-MOI.md`. Un film = `film.json` + `scenes.h` dans `src/films/NNN-sujet/` ; calcul par le workflow « Moteur » (pousser `moteur/rendre.json`). La charte est à part (`moteur/habillage/`).
- **Style de tous les prochains films : la carie v2 avec les sous-titres en couleur, validé par Jafir le 23 déc. à 17h17** (« tu l'appliques partout »). C'est l'habillage par défaut du moteur, `thin-section-couleurs` : sous-titre en grand, sans encadré, calé sur la voix ; chaque mot qui nomme une chose visible prend la couleur de cette chose (liste `couleurs` de `film.json`). Règles et contrôle : `moteur/LISEZ-MOI.md`.
- Vérifié : la carie recalculée avec le moteur séparé redonne l'original (18 instants comparés : 16 identiques, 2 avec au plus 6 points à peine différents ; textes et repères identiques) ; un mini-film neuf (17 s, `moteur/modele`) est sorti de bout en bout sur GitHub (voix, 6 tranches, son, montage : run 51351804793), la reprise d'images après panne marche (run 51353986156), et le son refait pour la carie est le même que celui du No.004 publié (corrélation 0,998). Pas encore fait : un film complet neuf en pleine définition ; ce sera le Short d'après le miel.
- La voix George et les instruments passent encore par deux fichiers de lemo-opuscar (son seulement), pour garder exactement le même son.
- À sourcer avant de publier la carie v2 : la gencive, l'os et la façon dont l'émail se creuse ne sont pas dans la fiche FACTS du No.004.
- `tests/004-carie-v2/` : l'essai d'origine, gardé comme archive.
- Fusion dans `main` : pas faite, à décider par Jafir. Choisir « Squash and merge » : l'historique de cette branche contient deux grosses vidéos d'essai, qu'une fusion simple ferait entrer dans `main`.

## Semaine du 4 au 10 janvier : les quatre vidéos sont finies (1er janv.)
- Validé par Jafir le 31 déc. : storyboard du fromage (17h39), trois Shorts (18h09, « Oui, lance les trois »). Publication à la main par lui, YouTube et Facebook, 17h.
| Film | Sortie | Playlist | Sources | État |
|---|---|---|---|---|
| No.013 soie d'araignée | lun. 4 janv. | Animals `PLO5hOz7CFI2Q` | `src/films/013-spider-silk/` | **vidéo finie et vérifiée** le 31 déc. à 22h (Moteur, run 53019378763, artefact **`moteur-31`** ; `diag/moteur-31/` : 83,46 s, 1080×1920, 24 i/s, −14,0 LUFS, crête −1,7 dBFS, 0 clic, couverture nette). Release `ts-013` créée par Jafir le 1er janv. à 16h40, 3 fichiers vérifiés |
| No.014 grêlons | mer. 6 janv. | The Earth `PLE2cRXKp0Lkc` | `src/films/014-hail/` | **vidéo finie et vérifiée** le 1er janv. (Moteur, run 53122958452, artefact **`moteur-39`**, images du run 53022383346 ; 83,46 s, 1080×1920, −14,0 LUFS, crête −1,7 dBFS, 0 clic). Ne pas prendre `moteur-34` : titre à moitié effacé sur la couverture. Release `ts-014` créée par Jafir le 1er janv. à 16h40, 3 fichiers vérifiés |
| No.015 doigts qui craquent | ven. 8 janv. | The body `PLV9mtwfmqDY0` | `src/films/015-knuckles/` | **vidéo finie et vérifiée** le 1er janv. (run 53041647534, artefact **`moteur-37`** ; 76,79 s, 1080×1920, −14,0 LUFS, crête −1,7 dBFS, 0 clic). Release `ts-015` créée par Jafir le 1er janv. à 16h40, 3 fichiers vérifiés |
| L04 lait vers fromage, 16:9 | dim. 10 janv. | Field to table `PLYYFGfSeIW2A` | `src/longs/L04-cheese/` | **vidéo finie et vérifiée** le 1er janv. (run 53041664114, artefact **`moteur-38`** ; 288,33 s, 1920×1080, −14,0 LUFS, crête −1,5 dBFS, 0 clic, 6 chapitres). Release `ts-L04` créée par Jafir le 1er janv. à 16h40, 3 fichiers vérifiés |
- Ouvertures : dans les 2 premières secondes l'action est déjà en cours à la première image (les Shorts avec le plus de vues engagées ont fait le plus de vues). 013 : l'araignée descend au bout de son fil et arrive sur sa toile ; 014 : un gros grêlon tombe en tournant au milieu de la pluie ; 015 : la main craque deux doigts, à 0,06 s et à 1,22 s.
- Releases créées et vérifiées (vidéos décodées en entier, aucune erreur, image figée ni silence). Reste à Jafir : regarder les vidéos, programmer YouTube et Facebook. Textes : Drive `pending/TS-013-spider-silk/`, `TS-014-hail/`, `TS-015-knuckles/`, `TS-L04-cheese/` (`legendes.txt`). Artefacts gardés 30 jours.
- Couverture d'un Short dont la question est courte : mettre `"hook_fin": "n01f+0.55"` dans `film.json`, sinon le titre s'efface déjà à 1,8 s.
- Moteur corrigé le 31 déc. (`engine.h`) : la profondeur transmise au débruiteur compte maintenant le chemin à travers le verre ; avant, tout liquide derrière une vitre gardait du grain.

## Films
| Film | État | Où |
|---|---|---|
| No.001 huile d'olive | Publié le 9 déc. (à la main) | Drive `published/TS-001-olive-oil/`, sources `src/films/001-olive-oil/` |
| No.002 chocolat | Publié le 11 déc. à 17h (Metricool) | Drive `pending/TS-002-chocolate/` (à déplacer dans `published/` par Jafir), sources `src/films/002-chocolate/` |
| No.003 lait | **Publié le 13 déc. à 17h00** sur les 4 réseaux (Metricool) ; flou du verre accepté par Jafir | Drive `pending/TS-003-milk/` (vidéo déposée par Jafir, textes, .srt) ; release `ts-003` du repo (vidéo remise par Jafir le 13 déc. à 19h32, restore vérifié : vidéo, .srt, couverture) ; sources `src/films/003-milk/` |
| No.004 carie (The body) | **Programmé puis sorti le 15 déc. à 17h00** sur les 4 réseaux (ids 466899413 YT, 466899422 IG, 466899432 TT, 466899442 FB ; YouTube sans playlist, id The body inconnu ; Facebook sans étiquette IA). Rendu : run 49182519024, artefact `film-3`, 67,29 s, −14,0 LUFS. Release `ts-004` créée par Jafir le 14 déc. à 00h16 ; la vidéo y reste (règle du 14 déc. 16h49) | Drive `pending/TS-004-tooth-decay/` ; sources `src/films/004-tooth-decay/` (branche `claude/project-thread-9b8h44`) |
| No.005 diamant (The Earth) | **Programmé** pour jeu. 17 déc. à 17h00 sur les 4 réseaux (Metricool, sur l'accord de Jafir le 14 déc. 22h59). Release `ts-005` créée par Jafir (run release n°8). Rendu : run 49368829312, `film-4`, 73,4 s, −14 LUFS | sources `src/films/005-diamond/` |
| No.006 géode (The Earth) | **Vidéo finie** (15 déc. 20h18 ; run 49633693733, artefact `film-6` ; contrôles `diag/film-6/` : 79,5 s, 1080×1920, 24 i/s, −14,0 LUFS, crête −1,7 dBFS, 0 clic). Attend la release `create` de Jafir (tag `ts-006`), puis 4 brouillons Metricool pour sam. 19 déc. 17h00 | Drive `pending/TS-006-geode/` (STATUT, FACTS.md, captions/) ; sources `src/films/006-geode/` (branche `claude/project-thread-vsk8dn`) |
| L01 « Field to table » (film long 16:9, YouTube + Facebook) | **Vidéo finie** le 17 déc. à 02h31 (run 49955214393, artefact **`film-10`**, 22 tranches reprises du run 49940344312). Contrôles `diag/film-10/` : 277,9 s, 1920×1080, 24 i/s, −14,0 LUFS, crête −1,7 dBFS, 0 clic, chapitres OK. Release `ts-L01` créée par Jafir le 17 déc. à 02h47 (3 fichiers vérifiés). **Programmé** pour dim. 20 déc. à 17h00 sur l'accord de Jafir (17 déc. 02h53) : YouTube id 472188247 (vidéo longue, Éducation, chapitres, 16 sources), Facebook id 472188267 (post vidéo, sources en 1er commentaire). Playlist Field to table `PLYYFGfSeIW2A` à cocher par Jafir sur le post YouTube ; ne plus toucher ce post | sources et légendes `src/longs/L01-field-to-table/` (branche `claude/project-thread-008hv9`) |
| No.007 sensibilité au froid (The body) | **Vidéo finie** le 19 déc. à 14h41 (film.yml run 50489006754, artefact **`film-11`** ; contrôles `diag/film-11/` : 64,58 s, 1080×1920, 24 i/s, −14,0 LUFS, crête −1,7 dBFS, 0 clic). Release `ts-007` en place ; publié à la main par Jafir le 21 déc. | sources `src/films/007-tooth-sensitivity/` (branche `claude/project-thread-2su9rd`) |
| No.008 dévitalisation / root canal (The body) | **Vidéo finie** le 21 déc. à 09h28 (film.yml run 50769508213, artefact **`film-13`**, images reprises du run 50759897383 ; contrôles `diag/film-13/` : 70,71 s, 1080×1920, 24 i/s, −14,0 LUFS, crête −1,8 dBFS, 0 clic, couverture nette). Release `ts-008` en place ; publication à la main mer. 23 déc. 17h00 | Drive `pending/TS-008-root-canal/` (id 1EjVfcn-mowItliRCNNeGe42liC5xHfli) ; sources `src/films/008-root-canal/` (branche `claude/project-thread-2su9rd`) |
| L02 « How a tooth is built » (film long 16:9, The body, YouTube + Facebook) | **Vidéo finie** le 21 déc. à 18h58 (film.yml run 50859635039, artefact **`film-14`**, 33 tranches ; contrôles `diag/film-14/` : 283,67 s, 1920×1080, 24 i/s, −14,0 LUFS, crête −1,6 dBFS, 0 clic, 6 chapitres). Release `ts-L02` en place ; sortie dim. 27 déc. 17h00 à la main | Drive `pending/TS-L02-tooth-development/` (id 1BTqNraYUV9zNaIoQyWa7eQI26vHWdceF) ; storyboard Drive `production/` ; sources `src/longs/L02-tooth-development/` |

| No.009 miel (Animals) | **Vidéo finie** le 23 déc. à 10h41 (images : film.yml run 51286705038 ; assemblage : run 51311024074, artefact **`film-16`** ; contrôles `diag/film-16/` : 74,54 s, 1080×1920, 24 i/s, −14,0 LUFS, crête −1,7 dBFS, 0 clic, couverture nette). Release `ts-009` créée par Jafir le 23 déc. à 14h08 ; sortie ven. 25 déc. 17h00 à la main, YouTube (playlist Animals `PLO5hOz7CFI2Q`) + Facebook | Drive `pending/TS-009-honey/` (id 1ylSSJCnZYIQGDXAnQ5lxUgvYyCyd8dr7) ; sources `src/films/009-honey/` (branche `claude/project-thread-2su9rd`) |

| No.010 popcorn (Field to table) | **Vidéo finie** le 26 déc. (Moteur, run 51919767649, artefact **`moteur-19`** ; contrôles `diag/moteur-19/` : 73,04 s, 1080×1920, 24 i/s, −14,0 LUFS, crête −1,7 dBFS, 0 clic). Attend la release `ts-010` ; sortie lun. 28 déc. 17h | Drive `pending/TS-010-popcorn/` ; sources `src/films/010-popcorn/` |
| No.011 caméléon (Animals) | **Vidéo finie** le 26 déc. (run 51919950843, artefact **`moteur-20`** ; 77,17 s, −14,0 LUFS, 0 clic). Attend la release `ts-011` ; sortie mer. 30 déc. 17h | Drive `pending/TS-011-chameleon/` ; sources `src/films/011-chameleon/` |
| No.012 hoquet (The body) | **Vidéo finie** le 26 déc. (run 51920129643, artefact **`moteur-21`** ; 77,79 s, −14,0 LUFS, 0 clic). Attend la release `ts-012` ; sortie ven. 1er janv. 17h | Drive `pending/TS-012-hiccups/` ; sources `src/films/012-hiccups/` |
| L03 volcan (film long 16:9, The Earth) | **Vidéo finie** le 26 déc. (run 51973111904, artefact **`moteur-22`**, images reprises du run 51918990121 sauf 238 à 240,8 s ; contrôles `diag/moteur-22/` : 322,29 s, 1920×1080, 24 i/s, −14,0 LUFS, crête −1,7 dBFS, 0 clic). Attend la release `ts-L03` ; sortie dim. 3 janv. 17h | Drive `pending/TS-L03-volcano/` ; sources `src/longs/L03-volcano/` |

## No.009 miel : produit dans le fil des films de la semaine du 21 (23 déc., depuis 8h, réveil planifié)
- Sujet « How do bees turn nectar into honey? », série Animals (#35BFA9), 13 phrases, 67,54 s + carte de fin 7 s = 74,54 s (1 621 images de film). Voix George.
- Parcours : abeille sur une fleur (taille réelle, langue dans le cœur) → abeille modèle coupée (jabot qui se remplit, intestin moyen) → seconde abeille, goutte de bouche à bouche → molécules (saccharose, eau, invertase ; la liaison casse : glucose + fructose) → rayon de cire : l'abeille dépose la goutte, 3 abeilles ventilent, vapeur, eau 70 % → 18 %, miel ambré, opercules → plan large. Carte de fin : coupe transversale d'un rayon sur lame (`TS–009 Honeycomb, Apis mellifera`).
- Sources `FACTS.md` : NC State University News (2013), Natural History Museum de Londres. Textes `captions.json`.

## L02 « How a tooth is built » : produit le 21 déc. (storyboard validé par Jafir à 17h15)
- Plan des films longs validé le 21 déc. : 27 déc. dent, 3 janv. volcan, 10 janv. fromage, 17 janv. os, 24 janv. grotte, 31 janv. pain, 7 févr. cœur (dimanche 17h). Pas de long qui recolle des Shorts.
- Une seule page 16:9 (`film.js`) : la face avant d'un bloc de tissu est une coupe colorée calculée dans le shader à partir des formes de `tooth.js` (lame dentaire, bourgeon, cupule, cloche, dentine puis émail, gaine de Hertwig, os, sortie) ; molaire 3D au début et à la fin ; carte de fin incluse. `parts.sh` : tranches de 210 images ; `ci_assemble.sh` : son, sous-titres, fichier. Lancer `film.yml` avec `parts` = [0..32].
- Voix George 48 phrases ; sources `FACTS.md` (OpenOregon ch. 8, ADA MouthHealthy, MSD) ; textes `captions.json` (YouTube avec chapitres, Facebook + 1er commentaire).

## No.008 dévitalisation (root canal) : produit dans le fil des films de la semaine du 21 (21 déc., depuis 8h)
- Sujet « What actually happens inside your tooth during a root canal? », série The body (playlist `PLV9mtwfmqDY0`), 13 phrases, 63,67 s + carte de fin 7 s = 70,67 s (1 528 images de film). Voix George.
- Parcours : molaire à taille réelle avec une lime et un cône de gutta-percha → modèle coupé (émail, dentine, pulpe, canaux) → carie profonde, pulpe infectée, abcès à l'apex → anesthésie, ouverture → limes dans chaque canal → rinçage désinfectant → cônes de gutta-percha → obturation, couronne → dent entière, tissus autour → molaire couronnée à taille réelle.
- `tooth.js` étendu (uniformes `uRC` et `uRC2` : ouverture, nettoyage, gutta-percha, obturation, rinçage, pulpe infectée).
- Faits : `FACTS.md` (AAE « Root Canal Explained », Cleveland Clinic « Root Canal »). Légendes : `captions.json` (mot-clé non vérifié dans vidIQ).
- Contrôles : Stills 65 à 67 ; reconnaissance vocale : seul « gutta-percha » mal transcrit (prononciation correcte). Le 1er assemblage (run 50759897383) a refusé le compte d'images alors que tous les morceaux étaient là ; le 2e (run 50769508213, mêmes images) passe : 1 528 + 168.
- Drive `pending/TS-008-root-canal/` : narration, sources, légendes (4 réseaux) ; le .srt est dans la release.

## No.007 sensibilité (glace et dent) : produit dans un thread du chat principal (19 déc., depuis 12h15)
- Semaine du 21 déc. validée par Jafir le 17 déc. (21 glace et dent, 23 dévitalisation, 25 miel, 27 long « Inside a tooth ») ; oui de production le 19 déc. 12h10.
- Sujet « Why does ice cream make one tooth hurt? », série The body (#EE6C8A, playlist `PLV9mtwfmqDY0`), 13 phrases, 57,54 s + carte de fin 7 s = 64,54 s (1 381 images de film). Voix George.
- Parcours : molaire et boule de glace à taille réelle → modèle coupé (émail, dentine) → bloc de dentine agrandi (tubules, fluide, pulpe, odontoblastes) → gencive qui recule sur le modèle (racine exposée) → cristaux de glace sur les tubules ouverts, le fluide monte, les terminaisons nerveuses tirées puis qui s'allument → grains qui bouchent les tubules → retour à la molaire et à la glace.
- Faits : `src/films/007-tooth-sensitivity/FACTS.md` (Cleveland Clinic, Lo Giudice 2015, Liu BMC Oral Health 2020, Mayo Clinic). Pas de « le potassium calme le nerf » (non prouvé selon la revue BMC).
- Contrôles : Stills 61 à 64 (couverture à 1,8 s nette : molaire et glace ; reconnaissance vocale : seulement l'orthographe des nombres et « tube(s) ») ; mix vérifié (Stills 64) : −14,0 LUFS, crête −1,2 dBTP avant mastering, 0 clic.
- `stills.yml` reçoit le même téléchargement d'ffmpeg de secours (BtbN) que `film.yml`. La branche contient aussi le travail du L01 et `skills/youtube-agent-skill/`.
- Légendes : `captions.json` (mot-clé « sensitive teeth » non vérifié dans vidIQ, qui coûte des crédits).
- Drive `pending/TS-007-tooth-sensitivity/` (id 1fF9qBnf8uPsHdIwrYK7xNrHwFyeir0t4) : STATUT, narration, sources, captions/ (4 .txt). Le .srt après le rendu.
- Metricool : il restait 5 publications gratuites jusqu'au 1er janv. (mail du 17 déc.) ; Jafir publie lui-même ce qui dépasse.
## No.006 géode : produit dans un thread du chat principal (15 déc., depuis 16h15)
- Lancé sur le « Vas-y » de Jafir (15 déc. 16h14). Sortie prévue sam. 19 déc. à 17h00 sur les 4 réseaux.
- Sujet « How does a plain rock fill up with crystals? », série The Earth (couleur #8C8CFF), 13 phrases, 72,5 s + carte de fin 7 s = 79,5 s (1 740 images de film). Voix George.
- Parcours : géodes à taille réelle (une plus petite qu'un raisin) → bulle de gaz piégée dans la lave sous la croûte → trou laissé par une coquille ou une racine dans une roche tendre → eau chargée de silice (molécule SiO₂) → rind de calcédoine → quartz qui pousse vers le centre → bandes de couleur → améthyste (fer + radioactivité naturelle) → érosion : la géode reste → Pulpí (Espagne), une personne à l'échelle au milieu des lames de gypse → retour à la géode.
- Faits et sources : `src/films/006-geode/FACTS.md` (geology.com, Kentucky Geological Survey 2012, Smithsonian NMNH, Scientific American, GSA 2019). La longueur de la géode de Pulpí n'est pas donnée (sources différentes) ; seuls les cristaux « jusqu'à 2 m ».
- Contrôles : Stills 34 (19 instants, reconnaissance vocale : seulement des homophones, « plain » entendu « plane ») ; Stills 35 (couverture pleine définition à 1,8 s : cristaux d'améthyste nets) ; Stills 36 (carte de fin TS–006 « Geode · agate and amethyst »). Réglages faits après le 1er contrôle : lave moins brûlée, basalte plus clair, couverture recadrée, molécule et plan de Pulpí desserrés.
- Mot-clé « geode » vérifié dans vidIQ le 15 déc. : ~847 000 recherches/mois, concurrence 57/100. Légendes : `captions.json` (humanizer ; Facebook 257 caractères ; TikTok 350). Playlist The Earth = `PLE2cRXKp0Lkc`.
- Rendu « Film complet », run 49593007559 : images des tranches 0 à 7 et de la carte de fin (15 déc. 16h44 → 19h48). L'assemblage a échoué (« frames missing ») : `film.yml` ne rendait que 8 × 210 = 1 680 images, le 006 en a 1 740. Corrigé (commit sur la branche du 006) : tranche 8 ajoutée (films jusqu'à 78,75 s) et nouvelle entrée `parts` (ex. `[8]`) qui refait seulement ces tranches et prend les autres dans `pieces_run`. Run 49633693733 (n°6, `parts=[8]`, `pieces_run=49593007559`) : 20 min, assemblage réussi, artefact **`film-6`**. Vérifié : 79,5 s, −14,0 LUFS, crête −1,7 dBFS, 0 clic, planche et couverture correctes.
- Le téléchargement d'ffmpeg (johnvansickle.com) a encore échoué : tranches 1 et 2 au premier passage, tranche 2 encore deux fois ; 3 relances (`rerun-failed-jobs`). La source de secours (BtbN) attend toujours l'accord de Jafir.

## No.004 carie : produit dans un thread du chat principal (13 déc., 19h25 → 20h10)
- Les sessions automatiques (routine) n'ont pas l'accès en écriture au repo (08h42 et 19h23 : proxy git 403, API 403). Le No.004 a donc été produit dans un thread du chat principal, qui a l'accès.
- Sujet « How does sugar put a hole in a tooth? », série The body (couleur #EE6C8A), 13 phrases, 60,29 s + carte de fin 7 s = 67,29 s (1 447 images de film). Voix George (Stills 4).
- Parcours : molaire debout parmi des morceaux de sucre → modèle coupé (émail, dentine, pulpe) → prismes d'émail agrandis → plaque, Streptococcus mutans, sucre → acide (pH < 5,5) → calcium et phosphate qui sortent, salive et fluor qui les remettent → attaques répétées → tache blanche puis cavité (fissure, vue en coupe) → dentine, pulpe qui fait mal → retour à la molaire, trou dans la fissure.
- La molaire est une forme mathématique unique (SDF, `tooth.js`) : le même calcul sert au maillage et à la face coupée, donc la coupe correspond toujours au modèle. Copie identique dans `endcard/tooth.js` (la carte de fin est servie seule).
- Faits et sources : `src/films/004-tooth-decay/FACTS.md` (RVC, Cleveland Clinic, StatPearls, dentalcare.com, Featherstone JADA 2000, NIDCR, OMS). La puce « ×3 sucre » d'un premier jet a été remplacée par « each sugary snack ».
- Contrôle de netteté (Stills 5 à 11) : dent du plan d'ouverture et couverture à 1,8 s nettes, tache blanche visible, carte de fin lisible. Corrections faites avant le rendu : dent debout au lieu de couchée (elle ressemblait à un os), plaque lissée, dessus des prismes moins brûlé, lame de fin moins éclatée.
- Légendes : `captions.json` (mot-clé « tooth decay » vérifié dans vidIQ le 13 déc. : ~76 000 recherches/mois, concurrence 32/100). Playlist YouTube The body : id inconnu, brouillon sans playlist.
- Workflows : le téléchargement de ffmpeg échouait parfois (le site renvoie une page au lieu de l'archive) ; il est maintenant réessayé 6 fois (stills.yml, film.yml, render.yml). Même avec 6 essais, certaines machines GitHub sont refusées : le 13 déc. la tranche 0 a dû être relancée 1 fois et la tranche 7 3 fois (« Re-run failed jobs »). Une source de secours pour ffmpeg (build BtbN sur GitHub) a été écartée : la plateforme a bloqué cette modification, elle attend l'accord de Jafir.
- Rendu : images du run 49157499192 (13 déc. 20h07 → 14 déc. 00h00, tranches lentes 2 et 3 : ~2 h 30). L'assemblage y a échoué (musique plus courte d'un échantillon) : corrigé dans `mix_004.py` (commit 28a3f0a). `film.yml` a une nouvelle entrée facultative `pieces_run` : avec l'id d'un run précédent, il réutilise ses images (gardées 3 jours) et refait seulement son, sous-titres et assemblage (run 49182519024, 4 min). Ces changements sont sur la branche `claude/project-thread-9b8h44`, pas encore dans `main`.

## No.005 diamant : programmé (sortie jeu. 17 déc. 17h)
- Sujet « How does plain carbon become a diamond? » (même atome que la mine de crayon), série The Earth (couleur #8C8CFF), 13 phrases, 151 mots, ≈ 66,4 s + carte de fin 7 s. Voix George.
- Parcours : diamant et crayon à taille réelle → graphite atome par atome (feuillets qui glissent) → diamant atome par atome (4 liaisons) → presse et chaleur → bloc croûte/manteau (ligne des 150 km, 17 Everest empilés) → grains du manteau, cristal qui pousse → éruption de kimberlite (10 à 45 h) → cristal trop lent qui redevient graphite → retour au diamant.
- Faits et sources : `src/films/005-diamond/FACTS.md` (Scientific American, GIA 2018, geology.com, NPR, Nat Geo). « Pas fait à partir de charbon » à l'écran.
- Voix : « pencil lead » était entendu « laid » par la reconnaissance vocale, même écrit « led » ; la phrase 2 dit maintenant « the tip of a pencil ».
- Carte de fin : lame TS–005 « Diamond · in kimberlite · ROCK, THIN SECTION · THE EARTH », coupe de kimberlite dessinée en code.
- Skills made-to-stick et contagious appliqués (score SUCCESs 46/60).
- Diamant taillé : miroir (métal) sur une boîte à lumière de bijoutier, facettes claires et sombres par couleur de sommet, inclinaison 45° (paramètres d'essai `gx`, `gb`, `gk`, `gi` dans l'adresse ; défauts gardés). La transmission (verre) donnait un diamant brun ou laiteux.
- Rendu « Film complet » n°4, run 49368829312, artefact `film-4` : 1080×1920, 73,375 s, −14,0 LUFS, crête −1,7 dBTP, 0 clic. Le téléchargement d'ffmpeg (johnvansickle.com) a échoué sur 4 tranches puis encore sur la 7 : trois relances (`rerun-failed-jobs`) ont suffi.
- Drive : `pending/TS-005-diamond` (STATUT, VIDEO, narration, sources, .srt, légendes, aperçu de couverture).
- Metricool (17 déc. 17h, programmés) : YT 468586668, IG 468586689, TT 468586707, FB 468586722. Média static.metricool, couverture à 1 800 ms.
- Playlist The Earth = `PLE2cRXKp0Lkc` (Jafir l'a cochée sur le brouillon YouTube). La mise à jour Metricool par l'API l'a encore effacée : à recocher par Jafir dans Metricool. Règle : ne plus jamais modifier par l'API un post YouTube qui porte une playlist ; mettre la playlist à la création.

## Ce qui tourne
- No.006 géode : voir la section ci-dessus.
- No.005 diamant : programmé pour le 17 déc. 17h.
- No.004 : sorti le 15 déc. 17h ; release `ts-004` (artefact `film-3` du run 49182519024, gardé jusqu'au 13 janv.) ; la vidéo y reste (archive).

## No.003 (lait) : choix faits sans Jafir (à valider)
- Sujet « How does a cow turn grass into milk? », série Animals (couleur #35BFA9), 13 phrases, 68,75 s + carte de fin 7 s = 75,75 s ; voix George (Kokoro bm_george, vitesse 0,9).
- Parcours : herbe et verre de lait → maquette de l'estomac coupée (rumen, réseau, feuillet, caillette) → microbes du rumen → rumination → sang → mamelle coupée → alvéoles → trayon → retour au verre (la dernière phrase reprend la question).
- Chiffres à l'écran : ≈ 100 L (rumen), jusqu'à 70 % de l'énergie, 8–9 h de rumination par jour, 500 L de sang pour 1 L de lait, ocytocine. Sources : `src/films/003-milk/FACTS.md` (UMN Extension, WSU, FAO, Goff et al.).
- Musique en fa majeur, 27 mesures ; bruitages nouveaux : battement de cœur (sang), petits clics (acides, gouttes de lait), contraction (alvéoles). Son vérifié ici : −14 LUFS, aucun clic.
- Carte de fin : lame TS–003 « Udder · Bos taurus · MAMMARY GLAND, SECTION · ANIMALS », coupe de glande mammaire dessinée en code.
- Textes des 4 réseaux : `captions.json` (passés au humanizer ; Facebook 376 caractères avec hashtags). Mot-clé « how is milk made » : volume de recherche **non vérifié** (vidIQ pas consulté).
- Reconnaissance vocale de contrôle (Whisper base) : tout correspond, sauf deux homophones sans gravité (« chews » entendu « choose », « udder » entendu « other ») ; le texte est de toute façon affiché à l'écran.
- Défauts vus sur le rendu : le verre de lait est flou dans le plan d'ouverture et le retour final (mise au point) ; l'étiquette « Muscle cells » est peu lisible sur les alvéoles. Jafir a accepté le flou cette fois (12 déc., 18h49) : « ne le répète pas la prochaine fois ». D'où le contrôle de netteté obligatoire avant tout rendu complet (`WORKFLOW.md`, étape 4).

## Ce qui bloque ou attend
- Release GitHub : **règle de Jafir (14 déc. 16h49) : `create` seulement, plus de `strip` ni de `restore`** ; la vidéo reste dans la release (archive). Pas de production une semaine à l'avance. Dès qu'un film est rendu, la session écrit à Jafir dans le fil du film la liste courte de ses étapes (GitHub `create` avec les valeurs exactes, Drive si besoin), puis prépare les brouillons Metricool. La plateforme interdit à la session de toucher aux releases (HTTP 403, 12 déc.), donc la session ne lance pas le workflow « Release d'un film » (`release.yml`) : c'est Jafir qui le lance depuis GitHub > Actions. Attention aux cases : `artifact` n'est jamais `film-1` par défaut, c'est le nom donné par le rendu.
- Drive : le connecteur refuse les fichiers de plus de ~7 Mo (testé le 12 déc.). La vidéo finale reste dans la release GitHub du film ; Jafir la dépose dans Drive s'il veut.
- Metricool : le compte est gratuit, donc pas de mode « envoyer en révision ». Les posts sont créés en **brouillons** ; ils passent en programmé seulement sur l'accord de Jafir.
- La session Claude Duet ne peut pas installer Chromium (l'ancienne chaîne seulement en a besoin) : tout rendu passe par GitHub Actions, et les contrôles se lisent sur la branche `diag`. Les artefacts GitHub ne se téléchargent pas d'ici, mais une **release** du repo public, si.

## Prochaine action
1. Jafir : No.008 à publier le 23 déc. à 17h, YouTube (playlist The body) et Facebook.
2. No.009 miel : release `ts-009` en place (créée par Jafir le 23 déc.) ; sortie ven. 25 déc. 17h, YouTube (playlist Animals) et Facebook, textes dans Drive `pending/TS-009-honey/`.
3. L02 « How a tooth is built » : release `ts-L02` en place ; sortie dim. 27 déc. 17h.
4. Semaine du 28 déc. (moteur Opus 5.6, validée par Jafir le 23 déc. 14h38) : No.010 popcorn (lun. 28, Field to table), No.011 caméléon (mer. 30, Animals), No.012 hoquet (ven. 1er janv., The body), L03 volcan (dim. 3 janv., The Earth, 5 min 22). Scènes refaites par Opus 5.6 le 23 déc. : corps humain libre de droits pour le hoquet (MakeHuman, CC0, gardé par Jafir à 16h15), caméléon, grain de maïs et volcan en vraies matières. Le volcan s'ouvre sur le volcan qui fume (choix de Jafir, 17h17), la bouteille vient à 5 s. Voix, faits, textes (`captions.json`, Drive `pending/TS-010-popcorn`, `TS-011-chameleon`, `TS-012-hiccups`, `TS-L03-volcano`), style et 213 sous-titres contrôlés. **Les 4 sont rendus et vérifiés le 26 déc.**
5. Jafir : releases `ts-010`, `ts-011`, `ts-012`, `ts-L03` (action create, artifact `moteur-19`, `moteur-20`, `moteur-21`, `moteur-22`), puis programmation YouTube et Facebook avec les `legendes.txt` de Drive. Temps réel des 4 rendus : 8 h 15 en tout avec 20 machines (volcan 74 h de machine). Prochain long après le volcan : fromage (10 janv.).

## Comment reprendre
- **Films à partir du 23 déc. : `moteur/LISEZ-MOI.md`.** Les lignes suivantes concernent l'ancienne chaîne (secours).
- Film complet : GitHub > Actions > « Film complet » > Run workflow (`target`, `slug`, `frames` = durée × 24). En ligne de commande : `gh api -X POST repos/AnasJafir/thin-section/actions/workflows/film.yml/dispatches -f ref=main -f 'inputs[target]=src/films/003-milk' -f 'inputs[slug]=thin-section-003-milk' -f 'inputs[frames]=1650'` (pour un film qui n'est pas encore dans `main`, `ref` = sa branche).
- Images test d'un film : « Stills » (`target`, `times` en secondes) ; résultat dans `diag/stills-N/`.
- Extrait : GitHub > Actions > « Render film » > Run workflow, avec `target` = `src/films/002-chocolate`, `t0`/`t1` en secondes.
- Produire un film de bout en bout : suivre `AUTOMATION.md` (à jour pour le nouveau moteur).
- Vidéo à une adresse publique : release `create` lancée par Jafir ; lien : `https://github.com/AnasJafir/thin-section/releases/download/ts-00X/<slug>.mp4`.
- Lire le résultat sans télécharger la vidéo : branche `diag`, dossier `diag/film-N/` (planche d'images, spectre, volume, clics, durées).
- Rendu sur le PC de Jafir : voir `src/LISEZ-MOI-SOURCES.md` (lemo-opuscar commit `439b98a`, `LEMO_ANGLE=swiftshader`, `sh src/films/00X-sujet/build.sh`).

## Mesures et vérifications
- 12 déc. : extrait No.002 30–33 s rendu sur GitHub en qualité finale : 16 s par image (run 4), image nette.
- 12 déc. : son publié du No.002 comparé au mix refait depuis les sources : identiques (corrélation 1,0 ; −14,0 LUFS ; aucun clic ni coupure).

## Règles à respecter
- Contrôle de netteté (sujet principal et couverture) avant tout rendu complet.
- Rien publié sans Jafir : il publie lui-même, à la main, sur YouTube et Facebook.
- Réponses en français ; aucun e-mail envoyé à la place de Jafir ; toute action risquée signalée avant.
- Pas de vidéos dans git (elles vont dans la release du film, et dans Drive si Jafir le veut).
- Crédit Claude Duet : à 95 % des 500 $ de la semaine, s'arrêter, mettre cette fiche à jour et demander l'accord de Jafir avant de continuer sur son quota Max.
- Textes publiés : passés au « humanizer » ; légende Facebook sous 500 caractères.
