# Thin Section : un film de bout en bout (runbook d'une session automatique)

Ce fichier est fait pour une session Claude **neuve, sans contexte**. Elle produit **un** film avec le nouveau moteur (`moteur/`, voir `moteur/LISEZ-MOI.md`) et s'arrête quand la vidéo est prête et les textes écrits. Elle ne publie rien : Jafir lance la release et publie lui-même sur YouTube et Facebook.

**Changements du 23 déc. 2026 (décision de Jafir) : plus de lemo-opuscar pour l'image.** Les étapes 5 à 8 décrivent la nouvelle façon de faire ; l'ancienne chaîne n'est qu'un secours.

Avant tout : lire `ETAT.md` (où en est le travail), puis `WORKFLOW.md` (le pourquoi de chaque étape). En cas de désaccord entre ce fichier et un message de Jafir, c'est Jafir qui décide.

## 0. Règles qui ne bougent pas
- **Jamais** de publication ni de programmation. Depuis le 21 déc., Jafir publie à la main, sur YouTube et Facebook seulement.
- Aucun e-mail envoyé, aucun message à quelqu'un d'autre que Jafir.
- Crédit Claude Duet : **à 95 % des 500 $ de la semaine, s'arrêter**, mettre `ETAT.md` à jour (repo + Drive) avec l'étape atteinte et la suite, et le dire dans le rapport. Ne jamais continuer sur le quota du plan Max de Jafir sans son accord.
- Contrôle de netteté du sujet principal et de la couverture **avant** le rendu complet (règle de Jafir, 12 déc. 2026).
- Pas de vidéo dans git. Commits avec `-c user.name="Anas Jafir" -c user.email="AnasJafir@users.noreply.github.com"`, jamais l'e-mail personnel.
- Textes publiés : passés au skill **humanizer** ; légende Facebook courte (moins de 500 caractères, hashtags compris).
- Un refus de la plateforme (téléchargement de Chromium, artefacts GitHub, réglages du repo) n'est pas contourné. Le rendu se fait sur GitHub Actions. La session ne modifie jamais une release et ne lance pas `release.yml`.
- Si une étape échoue deux fois de la même façon : s'arrêter, écrire dans `ETAT.md` ce qui bloque, et le dire dans le rapport.

## 0 bis. Skills d'écriture (dossier `skills/`, voir `skills/README.md`)
Lire le `SKILL.md` du skill au moment de l'étape ; n'en prendre que la méthode (ses exemples visent le B2B). Les règles de l'étape 4 (11 à 14 phrases, style documentaire, faits sourcés) restent prioritaires.
- **made-to-stick**, à l'étape 4, script écrit et **avant la voix** : écrire en tête de `FACTS.md` la seule idée que le spectateur doit retenir (une phrase) ; vérifier que la phrase du hook ouvre une vraie question liée à cette idée (inattendu, pas un effet gratuit) ; au moins **un chiffre concret** ramené à l'échelle humaine (« de quoi remplir… », « plus que… »), sourcé dans `FACTS.md` ; aucun mot technique sans son explication simple juste après. Noter le score SUCCESs (6 critères sur 10) dans le rapport et corriger le critère le plus faible avant de lancer la voix.
- **contagious**, à l'étape 9, **avant le humanizer** : choisir l'angle des légendes avec STEPPS. Au minimum : un fait « Did you know » qui fait paraître malin celui qui partage (monnaie sociale), le lien avec l'objet du quotidien qui rappellera le film (déclencheur), et l'émerveillement plutôt que la peur (émotion forte). La question finale invite à répondre ou à envoyer le film à quelqu'un, sans promesse fausse ni piège à clics ; tout fait reste sourcé.

## 1. Démarrage (≈ 15 min)
1. Crédit : `get_project_settings` → champ `usage_credit` (ex. « $52 used this week »). Au-delà de 475 $ : ne rien lancer, rapport seulement.
2. Repo : ajouter `AnasJafir/thin-section` à la session (`add_repo`), le cloner, lire `ETAT.md`.
3. Si `ETAT.md` dit qu'un film est déjà en cours (rendu lancé, brouillons à faire), **reprendre ce film** à l'étape indiquée au lieu d'en commencer un autre.
4. Outils dans la session : `g++`, Python et Pillow suffisent pour regarder des images en petit. La voix, le son et le film se calculent sur GitHub. Chromium n'est pas installable dans la session et ne sert plus.

## 2. Créneau et numéro (≈ 5 min)
- Le sujet et la date viennent du chat principal ou de `ETAT.md` : un Short tous les 2 jours à **17 h 00, heure de Casablanca**, un film long le dimanche. Pas de production une semaine à l'avance.
- Numéro : le plus grand `src/films/NNN-*` + 1 (films longs : `src/longs/LNN-*`).

## 3. Sujet (≈ 15 min)
- Si Jafir a déjà choisi le sujet, passer à l'étape 4. Sinon, recherche avec **vidIQ** (`vidiq_keyword_research`, `vidiq_trending_videos`, `vidiq_outliers` sur les Shorts éducatifs) dans la niche : anatomie, agriculture, animaux, phénomènes biologiques et géologiques. Choisir un sujet qui répond à une question que les gens tapent (« how does… », « why do… »), filmable en coupe, vérifiable par 3 à 5 sources sérieuses. Alterner les séries.
- Séries, teintes et playlists YouTube :

| Série | Teinte (`stain`) | Sujets | `playlistId` YouTube (Metricool) |
|---|---|---|---|
| Field to table | `amber` | de la plante ou de l'animal au produit | `PLYYFGfSeIW2A` |
| The body | `eosin` | le corps humain, par mécanisme | `PLV9mtwfmqDY0` |
| Animals | `teal` | comment un animal fabrique ou fait quelque chose | `PLO5hOz7CFI2Q` (mis par Jafir sur le brouillon du No.003) |
| The Earth | `violet` | roches, cristaux, phénomènes géologiques | `PLE2cRXKp0Lkc` |

La teinte suit la série toute seule (`"serie"` dans `film.json`). La playlist se coche par Jafir au moment de publier.

## 4. Faits et script (≈ 45 min)
- `python3 moteur/outils/nouveau.py NNN sujet "Série"` crée le dossier du film à partir du modèle.
- `FACTS.md` : 8 à 12 faits, chacun avec sa source (organisme officiel, université, revue, manuel ; pas de blog) et la citation exacte. Aucun chiffre à l'écran sans source, **et rien de montré sans source** : tissus, couches, mouvements et couleurs qui portent un sens ont aussi leur ligne.
- Narration : 11 à 14 phrases, 60 à 75 s, style documentaire BBC Earth : la première phrase est la question du hook, la dernière y répond en revenant à l'objet du début. Une idée par phrase.
- `voice/lines.json` : voix `bm_george`, `speed 0.9`, `lang en-gb`, `gap` 0,4 à 0,7 s.
- Voix : pousser `{"film": "src/films/NNN-sujet", "mode": "voix"}` dans `moteur/rendre.json` (≈ 3 min). `narration.wav` et `cues.json` arrivent sur la branche ; `diag/moteur-<n>/reconnaissance.txt` vérifie la prononciation, à lire avant de continuer.

## 5. Le film (≈ 60 à 120 min)
- `film.json` : question du hook, sous-titres coupés en morceaux, figures, étiquettes, puces, sons, étiquette de la lame. Les instants se rapportent à la voix (`"n05+0.4"`).
- `scenes.h` : objets, caméras, lumières, moitiés et lame mince de la carte de fin. Partir de `moteur/modele/scenes.h` ; s'inspirer de `moteur/exemples/carie/`. Regarder souvent en petit (270 de large).
- La charte (`moteur/habillage/`) ne se modifie pas pour un film.
- Son : `"musique"` (une humeur par mesure) et `"sons"` ; écouter `diag/moteur-<n>/son.mp3` après une commande `son`. Vérifier −14 LUFS et aucun clic (`mix.txt`).

## 6. Contrôle avant rendu complet (obligatoire, ≈ 20 à 40 min)
1. Commande `{"film": …, "mode": "images"}` : pleine définition, sur les instants de `"controle"` dans `film.json` (couverture à 1,8 s, ouverture, un par scène, dernière image, carte de fin).
2. Lire `diag/moteur-<n>/` : chaque recadrage `net_*.jpg` à 100 % sur le sujet, et l'image entière avec ses textes. Le sujet et la couverture doivent être **nets**, le texte lisible, rien de coupé. `nettete.txt` signale les cas douteux ; l'œil décide.
3. Noter le résultat dans `ETAT.md`. **Pas de rendu complet tant que ce contrôle n'est pas passé.**

## 7. Rendu complet (≈ 2 h 20 pour un Short ; 7 h ou plus pour un film long)
- Revérifier le crédit Duet (étape 1.1).
- Commande `{"film": …, "mode": "film"}` ; mettre `ETAT.md` à jour (« rendu lancé, run X ») et pousser : si la session s'arrête, la suivante reprend ici.
- Une machine a échoué : relancer avec `"images_de": "<id du run>"`, seules les images manquantes sont recalculées. Un plan à corriger : ajouter `"refaire": [[début, fin]]`.
- Vérifier `diag/moteur-<n>/` : durée, 1080×1920, 24 i/s, −14 LUFS (±0,5), crête sous −1 dBFS, aucun clic, planche longue cohérente, grain (`grain.txt`) proche des films précédents.

## 8. Vidéo à une adresse publique : c'est Jafir qui appuie
- La plateforme interdit à la session de créer, modifier ou supprimer une release (HTTP 403, 12 déc. 2026). La session **ne lance pas** le workflow de release elle-même et ne cherche aucun autre chemin : c'est Jafir qui le lance, depuis GitHub.
- **Règle de Jafir (14 déc., 16h49), qui remplace celle du 12 déc. : release = `create` seul.** Plus de `strip` ni de `restore` : la vidéo reste dans la release, qui sert d'archive.
- Pas de production une semaine à l'avance : un film à la fois, au rythme des créneaux.
- Ce que la session fait : dès que le film est rendu et vérifié, préparer les textes et le dossier Drive (étapes 9 et 10), mettre `ETAT.md` à jour (« en attente : release create par Jafir », avec le run et l'artefact), puis **le prévenir tout de suite** (message dans le fil du film, qui lui arrive en notification sur son téléphone) avec la liste courte de ses étapes et les valeurs exactes :
  GitHub > thin-section > Actions > « Release d'un film » > Run workflow : `action` = `create`, `tag` = `ts-NNN`, `run_id` = <run « Moteur » du film>, `artifact` = `moteur-<n>`, `title` = `Thin Section No. NNN`.
  Ajouter à la liste ce qu'il a à faire dans Drive, s'il y a quelque chose (par exemple déposer la vidéo dans `pending/TS-NNN-slug/` s'il veut l'y garder).
- Une session suivante vérifie (lecture seule, permise) que la release existe et contient la vidéo : `gh api repos/AnasJafir/thin-section/releases/tags/ts-NNN --jq '.assets[].name'`.
- Lien de la vidéo : `https://github.com/AnasJafir/thin-section/releases/download/ts-NNN/thin-section-NNN-slug.mp4` (couverture `TS-NNN-cover.jpg`, sous-titres `.srt`). Le télécharger une fois pour vérifier la taille et regarder la couverture.

## 9. Légendes (≈ 20 min)
- `captions.json` du film (partir de celui du No.009, `src/films/009-honey/`) : titre YouTube avec le mot-clé au début, textes YouTube et Facebook, 3 hashtags au plus, tags, sources. Mot-clé : vidIQ coûte des crédits, ne l'utiliser qu'avec l'accord de Jafir ; sinon écrire « volume non vérifié ».
- Passer chaque texte au skill **humanizer**. Facebook : texte court, sources en premier commentaire.
- `python3 src/tools/make_captions.py src/films/NNN-slug/captions.json <dossier>` : les 4 `.txt`.

## 10. Drive (≈ 5 min)
- Dossier `Thin Section/pending/TS-NNN-slug/` (parent `pending` : id `1mOXHo-1oMegMKIF145S151fSkVG4QWLZ`) : `STATUT.txt`, `sources.txt`, `narration.txt`, le `.srt`, `captions/` (4 `.txt`), un aperçu de la couverture, et un fichier `VIDEO.txt` avec le lien de la release.
- **La vidéo elle-même ne peut pas aller dans Drive depuis la session** : le connecteur refuse les fichiers de plus de ~7 Mo (testé le 12 déc. avec 34 Mo). Elle reste dans la release ; Jafir la dépose dans Drive s'il veut la garder là.
- Envoi de fichier : `create_file` avec `base64Content = sha256:<hex>:<chemin absolu>`, le fichier sous `/home/user` (pas `/home/claude`).

## 11. Publication : Jafir, à la main
- YouTube et Facebook seulement (décision du 21 déc.). Metricool est à l'arrêt : limite gratuite du mois atteinte le 20 déc.
- Donner dans le rapport les blocs à copier, complets : YouTube (titre, description avec sources, tags, réglages, playlist) et Facebook (texte court, sources en premier commentaire).

## 12. Fin (≈ 10 min)
- `ETAT.md` (repo) : tableau des films, prochaine action (« release à lancer par Jafir »), mesures. Le pousser.
- Copie Drive de `ETAT.md` (dossier `Thin Section`, id `1L5KTXQIPCHBkDNoGCv1UZElSSMb-zBu-`) : le connecteur ne modifie pas un fichier, donc créer la nouvelle copie puis mettre l'ancienne à la corbeille. Pour trouver l'ancienne : `search_files` avec `parentId = '1L5KTXQIPCHBkDNoGCv1UZElSSMb-zBu-' and title = 'ETAT.md'`.
- Rapport à Jafir (en français, court) : sujet, date et heure du créneau, ce qui est dans Drive, les valeurs exactes de la release, les textes à copier, les choix faits sans lui, les défauts vus.

## Durée d'une exécution
Pour un Short : environ **5 h** du début à la fin, dont 2 h 20 d'attente du rendu. Pour un film long : le rendu seul demande 7 h ou plus, donc le lancer la veille. Garder ~10 h entre la fin du rendu et la sortie, pour laisser à Jafir le temps de regarder.
