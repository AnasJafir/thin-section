# Thin Section : état du travail (passation)

Fiche tenue à jour à chaque étape. Elle permet à n'importe quelle conversation Claude de reprendre le travail : lis-la d'abord, puis `WORKFLOW.md`.
Dernière mise à jour : 13 déc. 2026, 01h00 (heure du Maroc).
Repo de travail : **AnasJafir/thin-section** (historique propre ; **public** depuis le 12 déc., donc minutes d'Actions gratuites). L'ancien repo `thinsection-films` reste privé comme archive ; ne plus y travailler.

## Films
| Film | État | Où |
|---|---|---|
| No.001 huile d'olive | Publié le 9 déc. (à la main) | Drive `published/TS-001-olive-oil/`, sources `src/films/001-olive-oil/` |
| No.002 chocolat | Publié le 11 déc. à 17h (Metricool) | Drive `pending/TS-002-chocolate/` (à déplacer dans `published/` par Jafir), sources `src/films/002-chocolate/` |
| No.003 lait | Rendu le 12 déc. ; flou du verre accepté par Jafir. **4 brouillons Metricool** pour le dim. 13 déc. à 17h00 (Casablanca), à relire et passer en programmé par Jafir | Drive `pending/TS-003-milk/` (vidéo déposée par Jafir, textes, .srt) ; release `ts-003` du repo (mp4, couverture, .srt) ; sources `src/films/003-milk/` |
| No.004 carie, 005 diamant, 006 géode | Sujets prévus, rien de produit | — |

## Ce qui tourne
- Rien. Le rendu complet du No.003 (run 48926064650, workflow « Film complet ») a réussi : lancé à 03h36, fini à 06h11 (tranche la plus lente : les alvéoles, 2 h 30). Contrôles dans `diag/film-1/` : 34 Mo, −14,0 LUFS, crête −1,7 dBFS, aucun clic.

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
- Release GitHub : règle de Jafir, la vidéo ne reste dans la release que le temps que Metricool la copie, puis elle y revient après la sortie (archive). La plateforme interdit à la session de toucher aux releases (HTTP 403, 12 déc.), donc la session ne lance pas le workflow « Release d'un film » (`release.yml` : actions `create`, `strip`, `restore`) : c'est Jafir qui le lance depuis GitHub > Actions. **No.003 : la vidéo est encore dans la release `ts-003`** ; à faire par Jafir : `action` = `strip`, `tag` = `ts-003` (Metricool a déjà sa copie), puis après la sortie du 13 déc. à 17h : `action` = `restore`, `tag` = `ts-003`, `run_id` = `48926064650`, `artifact` = `film-1` (artefact disponible jusqu'au ~11 janv. 2027).
- Drive : le connecteur refuse les fichiers de plus de ~7 Mo (testé le 12 déc.). La vidéo finale reste dans la release GitHub du film ; Jafir la dépose dans Drive s'il veut.
- Metricool : le compte est gratuit, donc pas de mode « envoyer en révision ». Les posts sont créés en **brouillons** ; Jafir les relit et les passe en programmé dans Metricool.
- La session Claude Duet ne peut pas installer Chromium : tout rendu passe par GitHub Actions, et les contrôles se lisent sur la branche `diag`. Les artefacts GitHub ne se téléchargent pas d'ici, mais une **release** du repo public, si (workflow « Publier une release »).

## Prochaine action
1. Jafir : ouvrir Metricool, relire les 4 brouillons du No.003 (dim. 13 déc., 17h00), les passer en programmé. Les brouillons ne partent pas tout seuls.
2. Automatisation : Jafir a donné son feu vert le 12 déc. (19h48). Le runbook d'une exécution est `AUTOMATION.md` ; la tâche planifiée est créée depuis le chat principal de Claude Duet. Il manque les ids des playlists YouTube The body, The Earth et Field to table (Animals = `PLO5hOz7CFI2Q`).
3. Prochain film (No.004 carie) : contrôle de netteté avant le rendu complet.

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
