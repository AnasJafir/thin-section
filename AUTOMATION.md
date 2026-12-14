# Thin Section : un film de bout en bout (runbook d'une session automatique)

Ce fichier est fait pour une session Claude **neuve, sans contexte**, lancée par une tâche planifiée. Elle produit **un** film et s'arrête sur **4 brouillons Metricool**. Elle ne publie rien et ne programme rien : Jafir relit les brouillons et les passe lui-même en programmé.

Avant tout : lire `ETAT.md` (où en est le travail), puis `WORKFLOW.md` (le pourquoi de chaque étape). En cas de désaccord entre ce fichier et un message de Jafir, c'est Jafir qui décide.

## 0. Règles qui ne bougent pas
- **Jamais** de publication ni de programmation : uniquement des brouillons Metricool (`draft: true`). Le compte Metricool est gratuit, le mode « révision » est refusé.
- Aucun e-mail envoyé, aucun message à quelqu'un d'autre que Jafir.
- Crédit Claude Duet : **à 95 % des 500 $ de la semaine, s'arrêter**, mettre `ETAT.md` à jour (repo + Drive) avec l'étape atteinte et la suite, et le dire dans le rapport. Ne jamais continuer sur le quota du plan Max de Jafir sans son accord.
- Contrôle de netteté du sujet principal et de la couverture **avant** le rendu complet (règle de Jafir, 12 déc. 2026).
- Pas de vidéo dans git. Commits avec `-c user.name="Anas Jafir" -c user.email="AnasJafir@users.noreply.github.com"`, jamais l'e-mail personnel.
- Textes publiés : passés au skill **humanizer** ; légende Facebook courte (moins de 500 caractères, hashtags compris).
- Un refus de la plateforme (téléchargement de Chromium, artefacts GitHub, réglages du repo) n'est pas contourné. Le rendu se fait sur GitHub Actions.
- Si une étape échoue deux fois de la même façon : s'arrêter, écrire dans `ETAT.md` ce qui bloque, et le dire dans le rapport.

## 0 bis. Skills d'écriture (dossier `skills/`, voir `skills/README.md`)
Lire le `SKILL.md` du skill au moment de l'étape ; n'en prendre que la méthode (ses exemples visent le B2B). Les règles de l'étape 4 (11 à 14 phrases, style documentaire, faits sourcés) restent prioritaires.
- **made-to-stick**, à l'étape 4, script écrit et **avant la voix** : écrire en tête de `FACTS.md` la seule idée que le spectateur doit retenir (une phrase) ; vérifier que la phrase du hook ouvre une vraie question liée à cette idée (inattendu, pas un effet gratuit) ; au moins **un chiffre concret** ramené à l'échelle humaine (« de quoi remplir… », « plus que… »), sourcé dans `FACTS.md` ; aucun mot technique sans son explication simple juste après. Noter le score SUCCESs (6 critères sur 10) dans le rapport et corriger le critère le plus faible avant de lancer la voix.
- **contagious**, à l'étape 9, **avant le humanizer** : choisir l'angle des légendes avec STEPPS. Au minimum : un fait « Did you know » qui fait paraître malin celui qui partage (monnaie sociale), le lien avec l'objet du quotidien qui rappellera le film (déclencheur), et l'émerveillement plutôt que la peur (émotion forte). La question finale invite à répondre ou à envoyer le film à quelqu'un, sans promesse fausse ni piège à clics ; tout fait reste sourcé.

## 1. Démarrage (≈ 15 min)
1. Crédit : `get_project_settings` → champ `usage_credit` (ex. « $52 used this week »). Au-delà de 475 $ : ne rien lancer, rapport seulement.
2. Repo : ajouter `AnasJafir/thin-section` à la session (`add_repo`), le cloner, lire `ETAT.md`.
3. Si `ETAT.md` dit qu'un film est déjà en cours (rendu lancé, brouillons à faire), **reprendre ce film** à l'étape indiquée au lieu d'en commencer un autre.
4. Outils locaux, pour la voix et le son seulement (pas de rendu d'images ici) : suivre `pipeline/cloud-setup.md` (lemo-opuscar à la version de `pipeline/LEMO_VERSION`, `.venv` avec les dépendances voice et music, modèle Kokoro). Chromium n'est pas installable dans la session : ne pas essayer.

## 2. Créneau et numéro (≈ 5 min)
- Rythme : un film tous les deux jours à **17 h 00, heure de Casablanca** (`Africa/Casablanca`). Référence : No.003 le dim. 13 déc. 2026 → No.004 le 15 déc., No.005 le 17 déc., etc.
- `getScheduledPosts` (brand `8696592`, timezone `Africa/Casablanca`, sur les 10 jours qui viennent) : prendre le premier créneau du rythme qui a **au moins 20 h devant lui** et **aucun post Thin Section** (brouillon ou programmé). Si les deux prochains créneaux sont déjà pris, ne rien produire : rapport « avance suffisante ».
- Numéro : le plus grand `src/films/NNN-*` + 1.

## 3. Sujet (≈ 15 min)
- D'abord les pilotes validés par Jafir, dans l'ordre, s'ils ne sont pas faits : **004 carie dentaire** (série The body), **005 diamant** (The Earth), **006 géode** (The Earth).
- Ensuite : recherche avec **vidIQ** (`vidiq_keyword_research`, `vidiq_trending_videos`, `vidiq_outliers` sur les Shorts éducatifs) dans la niche : anatomie, agriculture, animaux, phénomènes biologiques et géologiques. Choisir un sujet qui répond à une question que les gens tapent (« how does… », « why do… »), filmable en coupe, vérifiable par 3 à 5 sources sérieuses. Alterner les séries.
- Séries, teintes et playlists YouTube :

| Série | Teinte (`stain`) | Sujets | `playlistId` YouTube (Metricool) |
|---|---|---|---|
| Field to table | `amber` | de la plante ou de l'animal au produit | à demander à Jafir |
| The body | `eosin` | le corps humain, par mécanisme | à demander à Jafir |
| Animals | `teal` | comment un animal fabrique ou fait quelque chose | `PLO5hOz7CFI2Q` (mis par Jafir sur le brouillon du No.003) |
| The Earth | `violet` | roches, cristaux, phénomènes géologiques | à demander à Jafir |

Metricool n'a pas d'outil qui liste les playlists : un id n'est connu que s'il apparaît dans un post (`youtubeData.playlistId`). Sans id pour la série : créer le brouillon YouTube sans playlist et le signaler dans le rapport.

## 4. Faits et script (≈ 45 min)
- Copier le dossier du dernier film comme modèle (`src/films/003-milk/`) vers `src/films/NNN-slug/`, et changer partout le numéro, le slug, la durée, le nom du mix (`mix_NNN.py`), du `.srt` et du `.mp4`.
- `FACTS.md` : 8 à 12 faits, chacun avec sa source (organisme officiel, université, revue, manuel ; pas de blog) et la citation exacte. Aucun chiffre à l'écran sans source.
- Narration : 11 à 14 phrases, 60 à 75 s, style documentaire BBC Earth : la première phrase est la question du hook, la dernière y répond en revenant à l'objet du début. Une idée par phrase.
- `voice/lines.json` : voix `bm_george`, `speed 0.9`, `lang en-gb`, `gap` 0,4 à 0,7 s.
- Voix et timing, dans la session : `core/tts/tts.py`, `voice_build.py`, `make_narration.py` (voir `build.sh`). Commiter `voice/narration.wav`, `voice/cues.json` et `narration.js`.

## 5. Film en code (≈ 60 à 90 min)
- `film.js` : la scène three.js suit les repères de `cues.json` (`window.EV` pour les bruitages). Grammaire visuelle : `src/ds/project/README.md` et ses composants (Hook, BrandLine, étiquettes, carte de fin). Une seule teinte, celle de la série.
- Carte de fin (`endcard/frames.js`) : numéro, nom, nom latin ou de la roche, coupe dessinée en code dans la teinte de la série.
- `mix_NNN.py` : musique (accord et nombre de mesures selon la durée) et bruitages ; doit tourner sans navigateur. Vérifier : −14 LUFS, aucun clic (`pipeline/audio_check.py`).

## 6. Contrôle avant rendu complet (obligatoire, ≈ 20 à 40 min)
1. Lancer « Stills » : `gh api -X POST repos/AnasJafir/thin-section/actions/workflows/stills.yml/dispatches -f ref=main -f 'inputs[target]=src/films/NNN-slug' -f 'inputs[times]=1.8 3 ...'` avec : **1,8 s (couverture)**, l'ouverture, la dernière image avant la carte de fin, un instant par scène. Résultat sur la branche `diag`, dossier `diag/stills-N/` (`git fetch -q origin diag && git archive origin/diag diag/stills-N | tar -x`). La même tâche peut vérifier la voix (`asr.txt`).
2. Regarder chaque image en taille réelle, recadrée à 100 % sur le sujet principal. Le sujet et la couverture doivent être **nets** : si la profondeur de champ les floute, régler la mise au point (distance de focus sur le sujet, ouverture plus petite) et refaire les images. Vérifier aussi : texte lisible, rien de coupé par les zones sûres, étiquettes lisibles.
3. Noter le résultat du contrôle dans `ETAT.md`. **Pas de rendu complet tant que ce contrôle n'est pas passé.**

## 7. Rendu complet (≈ 2 h 30 à 3 h, sur GitHub)
- Revérifier le crédit Duet (étape 1.1).
- `gh api -X POST repos/AnasJafir/thin-section/actions/workflows/film.yml/dispatches -f ref=main -f 'inputs[target]=src/films/NNN-slug' -f 'inputs[slug]=thin-section-NNN-slug' -f 'inputs[frames]=<durée sans carte de fin × 24>'`
- Mettre `ETAT.md` à jour (« rendu lancé, run X ») et le pousser : si la session s'arrête, la suivante reprend ici.
- Attendre sans boucle serrée : regarder l'état du run toutes les 10 à 15 min.
- Vérification à la fin (`diag/film-N/`) : durée attendue, 1080×1920, 24 i/s, −14 LUFS (±0,5), crête sous −1 dBFS, aucun clic ; planche d'images cohérente.

## 8. Vidéo à une adresse publique : c'est Jafir qui appuie
- La plateforme interdit à la session de créer, modifier ou supprimer une release (HTTP 403, 12 déc. 2026). La session **ne lance pas** le workflow de release elle-même et ne cherche aucun autre chemin : c'est Jafir qui le lance, depuis GitHub.
- **Règle de Jafir (14 déc., 16h49), qui remplace celle du 12 déc. : release = `create` seul.** Plus de `strip` ni de `restore` : la vidéo reste dans la release, qui sert d'archive.
- Pas de production une semaine à l'avance : un film à la fois, au rythme des créneaux.
- Ce que la session fait : dès que le film est rendu et vérifié, préparer tout le reste (étapes 9 et 10), mettre `ETAT.md` à jour (« en attente : release create par Jafir », avec le run et l'artefact), puis **le prévenir tout de suite** (message dans le fil du film, qui lui arrive en notification sur son téléphone) avec la liste courte de ses étapes et les valeurs exactes :
  GitHub > thin-section > Actions > « Release d'un film » > Run workflow : `action` = `create`, `tag` = `ts-NNN`, `run_id` = <run du film>, `artifact` = `film-N`, `title` = `Thin Section No. NNN`.
  Ajouter à la liste ce qu'il a à faire dans Drive, s'il y a quelque chose (par exemple déposer la vidéo dans `pending/TS-NNN-slug/` s'il veut l'y garder).
- Une session suivante vérifie (lecture seule, permise) que la release existe et contient la vidéo : `gh api repos/AnasJafir/thin-section/releases/tags/ts-NNN --jq '.assets[].name'`, puis passe à l'étape 11.
- Lien de la vidéo : `https://github.com/AnasJafir/thin-section/releases/download/ts-NNN/thin-section-NNN-slug.mp4` (couverture `TS-NNN-cover.jpg`, sous-titres `.srt`). Le télécharger une fois pour vérifier la taille et regarder la couverture.

## 9. Légendes (≈ 20 min)
- `captions.json` du film (même structure que celle du No.003) : titre YouTube avec le mot-clé au début, textes YouTube, Instagram, TikTok, Facebook, hashtags (5 au plus sur Instagram et TikTok, 3 sur YouTube et Facebook), tags, sources. Mot-clé choisi avec vidIQ (`vidiq_keyword_research`) ; noter le volume vu.
- Passer chaque texte au skill **humanizer**. Facebook : texte court, sources en premier commentaire.
- `python3 src/tools/make_captions.py src/films/NNN-slug/captions.json <dossier>` : les 4 `.txt`.

## 10. Drive (≈ 5 min)
- Dossier `Thin Section/pending/TS-NNN-slug/` (parent `pending` : id `1mOXHo-1oMegMKIF145S151fSkVG4QWLZ`) : `STATUT.txt`, `sources.txt`, `narration.txt`, le `.srt`, `captions/` (4 `.txt`), un aperçu de la couverture, et un fichier `VIDEO.txt` avec le lien de la release.
- **La vidéo elle-même ne peut pas aller dans Drive depuis la session** : le connecteur refuse les fichiers de plus de ~7 Mo (testé le 12 déc. avec 34 Mo). Elle reste dans la release ; Jafir la dépose dans Drive s'il veut la garder là.
- Envoi de fichier : `create_file` avec `base64Content = sha256:<hex>:<chemin absolu>`, le fichier sous `/home/user` (pas `/home/claude`).

## 11. Brouillons Metricool (≈ 10 min)
`createScheduledPost`, brand `8696592`, un post par réseau, tous avec `"draft": true`, date du créneau (étape 2), `publicationDate {dateTime, timezone: "Africa/Casablanca"}`, `videoCoverMilliseconds: 1800`.
- Le premier post prend l'URL de la release dans `media` avec `saveExternalMediaFiles: true` ; Metricool renvoie une copie `static.metricool.com/...` : l'utiliser pour les trois autres.
- **YouTube** : `youtubeData {title, type: "short", privacy: "public", tags, category: "EDUCATION", madeForKids: false, isAiGeneratedContent: true, playlistId: <série>}` ; texte = description complète avec sources.
- **Instagram** : `instagramData {type: "REEL", showReelOnFeed: true, isAiGenerated: true, isPaidPartnership: false}`.
- **TikTok** : `tiktokData {privacyOption: "PUBLIC_TO_EVERYONE", title: <titre court>, isAigc: true}`.
- **Facebook** : `facebookData {type: "REEL"}`, texte court, `firstCommentText` = sources.
- Relire avec `getScheduledPosts` : 4 posts, `draft: true`, bonne date, média sur `static.metricool.com`.
- Compte Metricool gratuit : les posts restent en brouillon. Les passer en programmé seulement sur le oui de Jafir (ou il le fait lui-même dans Metricool).
- Rien d'autre à demander pour la release : pas de `strip`, pas de `restore` (règle du 14 déc.).

## 12. Fin (≈ 10 min)
- `ETAT.md` (repo) : tableau des films, prochaine action (« Jafir relit les brouillons No.NNN »), mesures. Le pousser.
- Copie Drive de `ETAT.md` (dossier `Thin Section`, id `1L5KTXQIPCHBkDNoGCv1UZElSSMb-zBu-`) : le connecteur ne modifie pas un fichier, donc créer la nouvelle copie puis mettre l'ancienne à la corbeille. Pour trouver l'ancienne : `search_files` avec `parentId = '1L5KTXQIPCHBkDNoGCv1UZElSSMb-zBu-' and title = 'ETAT.md'`.
- Rapport à Jafir (en français, court) : sujet, date et heure du créneau, ce qui est dans Drive, ce qu'il doit relire dans Metricool, les choix faits sans lui, les défauts vus.

## Durée d'une exécution
Environ **4 h 30 à 5 h 30** du début à la fin, dont 2 h 30 à 3 h d'attente du rendu sur GitHub (le travail de la session elle-même : environ 2 h). Le rendu doit être lancé au plus tard ~10 h avant le créneau pour laisser à Jafir le temps de relire.
