# Thin Section : état du travail (passation)

Fiche tenue à jour à chaque étape. Elle permet à n'importe quelle conversation Claude de reprendre le travail : lis-la d'abord, puis `WORKFLOW.md`.
Dernière mise à jour : 14 déc. 2026, 23h05 (heure du Maroc), repo et copie Drive identiques.
Repo de travail : **AnasJafir/thin-section** (historique propre ; **public** depuis le 12 déc., donc minutes d'Actions gratuites). L'ancien repo `thinsection-films` reste privé comme archive ; ne plus y travailler.

## Films
| Film | État | Où |
|---|---|---|
| No.001 huile d'olive | Publié le 9 déc. (à la main) | Drive `published/TS-001-olive-oil/`, sources `src/films/001-olive-oil/` |
| No.002 chocolat | Publié le 11 déc. à 17h (Metricool) | Drive `pending/TS-002-chocolate/` (à déplacer dans `published/` par Jafir), sources `src/films/002-chocolate/` |
| No.003 lait | **Publié le 13 déc. à 17h00** sur les 4 réseaux (Metricool) ; flou du verre accepté par Jafir | Drive `pending/TS-003-milk/` (vidéo déposée par Jafir, textes, .srt) ; release `ts-003` du repo (vidéo remise par Jafir le 13 déc. à 19h32, restore vérifié : vidéo, .srt, couverture) ; sources `src/films/003-milk/` |
| No.004 carie (The body) | **Vidéo finie** (run 49182519024, artefact `film-3`, 14 déc. 00h06 ; contrôles `diag/film-3/` : 67,29 s, 1080×1920, 24 i/s, −14,0 LUFS, crête −1,7 dBFS) ; release `ts-004` créée par Jafir le 14 déc. à 00h16 (vérifiée : vidéo, .srt, couverture) ; **4 posts Metricool programmés** pour le mar. 15 déc. à 17h00 (sur l'accord de Jafir, 14 déc. 00h22 ; ids 466899413 YT, 466899422 IG, 466899432 TT, 466899442 FB, vérifiés draft:false ; vidéo copiée sur static.metricool.com ; YouTube sans playlist, id The body inconnu ; Facebook sans étiquette IA, Metricool ne la propose pas) ; la vidéo reste dans la release (règle du 14 déc. 16h49) | Drive `pending/TS-004-tooth-decay/` (STATUT, narration, sources, captions/, .srt, aperçu de couverture) ; sources `src/films/004-tooth-decay/` (branche `claude/project-thread-9b8h44`) |
| No.005 diamant (The Earth) | **Programmé** pour jeu. 17 déc. à 17h00 sur les 4 réseaux (Metricool, sur l'accord de Jafir le 14 déc. 22h59). Release `ts-005` créée par Jafir (run release n°8). Rendu : run 49368829312, `film-4`, 73,4 s, −14 LUFS | sources `src/films/005-diamond/` |
| No.006 géode | Sujet prévu, rien de produit | — |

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
- No.004 : release `ts-004` créée (artefact `film-3` du run 49182519024, gardé jusqu'au 13 janv.) ; la vidéo y reste (archive). 4 posts programmés pour le 15 déc. 17h.
- No.005 diamant : voir la section ci-dessous.
- Le rendu complet du No.003 (run 48926064650, workflow « Film complet ») a réussi : lancé à 03h36, fini à 06h11 (tranche la plus lente : les alvéoles, 2 h 30). Contrôles dans `diag/film-1/` : 34 Mo, −14,0 LUFS, crête −1,7 dBFS, aucun clic.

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
- Release GitHub : **nouvelle règle de Jafir (14 déc. 16h49) : `create` seulement, plus de `strip` ni de `restore`** ; la vidéo reste dans la release (archive). Pas de production une semaine à l'avance. Dès qu'un film est rendu, la session écrit à Jafir dans le fil du film la liste courte de ses étapes (GitHub `create` avec les valeurs exactes, Drive si besoin), puis prépare les brouillons Metricool. (Ancienne règle, jusqu'au 14 déc. : la vidéo ne restait dans la release que le temps que Metricool la copie.) La plateforme interdit à la session de toucher aux releases (HTTP 403, 12 déc.), donc la session ne lance pas le workflow « Release d'un film » (`release.yml` : actions `create`, `strip`, `restore`) : c'est Jafir qui le lance depuis GitHub > Actions. **No.003 : vidéo retirée de la release `ts-003`** par Jafir le 13 déc. à 01h08 (strip réussi ; restent la couverture et le .srt). Restore fait par Jafir le 13 déc. à 19h32 (vérifié).
- Drive : le connecteur refuse les fichiers de plus de ~7 Mo (testé le 12 déc.). La vidéo finale reste dans la release GitHub du film ; Jafir la dépose dans Drive s'il veut.
- Metricool : le compte est gratuit, donc pas de mode « envoyer en révision ». Les posts sont créés en **brouillons** ; Jafir les relit et les passe en programmé dans Metricool.
- La session Claude Duet ne peut pas installer Chromium : tout rendu passe par GitHub Actions, et les contrôles se lisent sur la branche `diag`. Les artefacts GitHub ne se téléchargent pas d'ici, mais une **release** du repo public, si (workflow « Publier une release »).

## Prochaine action
1. Fait : rendu No.004 vérifié (`diag/film-3/`).
2. Fait : release `ts-004` (Jafir, 14 déc. 00h16) ; 4 posts Metricool créés en brouillons (Claude, 00h17) puis programmés pour le 15 déc. 17h sur l'accord de Jafir (00h23).
3. Jafir : placer le Short No.004 dans la playlist The body à la main après la sortie du 15 déc. (plus de strip ni de restore).
4. No.005 diamant : programmé pour le jeu. 17 déc. 17h. Reste à Jafir : recocher la playlist The Earth sur le post YouTube dans Metricool (l'API l'a effacée).
5. Routine « film tous les 2 jours » : elle ne peut pas produire (pas d'accès en écriture au repo). Les prochains films (005 diamant, 006 géode) se font dans un thread du chat principal. Il manque toujours les ids des playlists The body et Field to table (Animals = `PLO5hOz7CFI2Q`, The Earth = `PLE2cRXKp0Lkc`).

## Comment reprendre
- Film complet : GitHub > Actions > « Film complet » > Run workflow (`target`, `slug`, `frames` = durée × 24). En ligne de commande : `gh api -X POST repos/AnasJafir/thin-section/actions/workflows/film.yml/dispatches -f ref=main -f 'inputs[target]=src/films/003-milk' -f 'inputs[slug]=thin-section-003-milk' -f 'inputs[frames]=1650'`
- Images test d'un film : « Stills » (`target`, `times` en secondes) ; résultat dans `diag/stills-N/`.
- Extrait : GitHub > Actions > « Render film » > Run workflow, avec `target` = `src/films/002-chocolate`, `t0`/`t1` en secondes (ou `t1` = `fin` pour le film complet, encore limité par les 6 h).
  En ligne de commande : `gh api -X POST repos/AnasJafir/thin-section/actions/workflows/render.yml/dispatches -f ref=main -f 'inputs[target]=src/films/002-chocolate' -f 'inputs[t0]=30' -f 'inputs[t1]=33'`
- Produire un film de bout en bout (session automatique) : suivre `AUTOMATION.md`.
- Vidéo à une adresse publique : `gh api -X POST repos/AnasJafir/thin-section/actions/workflows/release.yml/dispatches -f ref=main -f 'inputs[run_id]=<run>' -f 'inputs[artifact]=film-1' -f 'inputs[tag]=ts-00X' -f 'inputs[title]=Thin Section No. 00X'` ; lien : `https://github.com/AnasJafir/thin-section/releases/download/ts-00X/<slug>.mp4`.
- Lire le résultat sans télécharger la vidéo : branche `diag`, dossier `diag/run-N/` (planche d'images, spectre, volume, clics, durées).
- Rendu sur le PC de Jafir : voir `src/LISEZ-MOI-SOURCES.md` (lemo-opuscar commit `439b98a`, `LEMO_ANGLE=swiftshader`, `sh src/films/00X-sujet/build.sh`).
- Son seul, sans navigateur : `LIB=<lemo-opuscar> <lemo-opuscar>/.venv/bin/python src/films/002-chocolate/mix_002.py` (écrit `out/mix.wav`).

## Mesures et vérifications
- 12 déc. : extrait No.002 30–33 s rendu sur GitHub en qualité finale : 16 s par image (run 4), image nette.
- 12 déc. : son publié du No.002 comparé au mix refait depuis les sources : identiques (corrélation 1,0 ; −14,0 LUFS ; aucun clic ni coupure).
- 12 déc. : le son « saccadé » du premier essai (démo marker-paper) est le bruitage du feutre de la démo, pas un défaut.

## Règles à respecter
- Contrôle de netteté (sujet principal et couverture) avant tout rendu complet.
- Rien publié ni programmé dans Metricool sans la validation de Jafir : brouillons seulement.
- Réponses en français ; aucun e-mail envoyé à la place de Jafir ; toute action risquée signalée avant.
- Pas de vidéos dans git (elles vont dans Drive `Thin Section/pending/` puis `published/`).
- Crédit Claude Duet : à 95 % des 500 $ de la semaine, s'arrêter, mettre cette fiche à jour et laisser la suite à la conversation Claude habituelle de Jafir.
- Textes publiés : passés au « humanizer » ; légende Facebook sous 500 caractères.
