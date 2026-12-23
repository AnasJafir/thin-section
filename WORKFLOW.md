# Workflow Thin Section

Objectif : un film tous les 1 à 2 jours (60 à 90 s, vertical 1080×1920), plus un film long par semaine, produit et programmé sans que le PC de Jafir soit allumé. Jafir garde la validation finale tant qu'il n'a pas dit le contraire.

**Depuis le 23 déc. 2026 (décision de Jafir) : les images se font avec notre propre moteur, dossier `moteur/` (mode d'emploi : `moteur/LISEZ-MOI.md`), sans lemo-opuscar.** L'ancienne chaîne reste dans le dépôt comme secours ; le No.009 et le L02, déjà rendus avec elle, ne sont pas refaits.

## 1. Recherche du sujet
- Outil : vidIQ (tendances, mots-clés, outliers Instagram/TikTok/YouTube).
- Niche large : anatomie, agriculture, animaux, phénomènes biologiques et géologiques. Séries possibles, ex. « Field to table » (No. 001).
- Sortie : `films/No.00X-slug/brief.md` (sujet, angle, mots-clés, formats tendance observés).

## 2. Script et narration
- Narration anglaise, ton documentaire (BBC Earth / Nat Geo), 60 à 90 s pour les formats courts.
- Faits vérifiés, sources notées dans `brief.md`.
- Sortie : `script.md` (plans + texte dit), `vo/lines.json` (une ligne par réplique).

## 3. Voix
- Voix « George » = `bm_george` de **Kokoro** (britannique, masculine), gratuite, sans clé API (licence Apache 2.0 : usage commercial OK). Calculée sur GitHub par la commande `voix` du nouveau moteur ; même voix que les films précédents.
- Contrôle automatique par Whisper (faster-whisper) pour l'alignement mot à mot.

## 4. Rendu
- Moteur : `moteur/` (C++ sans bibliothèque, écrit pour Thin Section). Un film = `film.json` (textes, instants, sons) et `scenes.h` (objets, caméras, lumières) dans `src/films/NNN-sujet/`.
- Calcul sur GitHub Actions, workflow « Moteur » : pousser la commande dans `moteur/rendre.json`. Un Short demande environ 2 h 20 ; un film long, 7 h ou plus : le lancer la veille.
- Son : même voix, même écriture musicale et mêmes bruitages qu'avant, à −14 LUFS.
- **Chaque chose montrée a sa source**, pas seulement chaque phrase : le nouveau moteur montre plus de détails (tissus voisins, couches, mouvements).
- **Contrôle de netteté obligatoire avant tout rendu complet** (règle de Jafir, 12 déc., après le verre flou du No.003) : commande `images` en pleine définition sur la couverture (≈ 1,8 s), l'ouverture, la dernière image avant la carte de fin, et un instant par scène. Regarder chaque recadrage à 100 % (`net_*.jpg`) : le sujet principal et la couverture doivent être nets. Sinon, régler la mise au point ou l'ouverture dans `cam()` et refaire les images. Pas de rendu complet tant que ce contrôle n'est pas passé, et le noter dans `ETAT.md`.
- Secours : l'ancienne chaîne (lemo-opuscar figé dans `pipeline/LEMO_VERSION`, workflows « Stills » et « Film complet », voir `pipeline/cloud-setup.md`). À n'utiliser que si le nouveau moteur est bloqué, et en le disant à Jafir.

## 5. Légendes
- Un `.txt` par plateforme dans `captions/` : YouTube et Facebook (Instagram et TikTok abandonnés le 21 déc.).
- Démarche SEO (mots-clés vidIQ), puis passage au skill **humanizer**.
- Facebook : légende **courte** (retour de Facebook sur les légendes longues).

## 6. Rangement et validation
- Textes, sources et sous-titres dans Drive `Thin Section/pending/TS-00X-slug/`. La vidéo reste dans la release GitHub (le connecteur Drive refuse les gros fichiers).
- Release : lancée par **Jafir** (« Release d'un film », `create` seul, règle du 14 déc.) avec `tag` = `ts-00X`, `run_id` = le run « Moteur », `artifact` = `moteur-<n>`, `title`. Lien public : `releases/download/ts-00X/<slug>.mp4`.
- Jafir valide (ou demande une retouche).

## 7. Publication (décision de Jafir, 21 déc.)
- **YouTube et Facebook seulement, publiés à la main par Jafir**, à 17 h : un Short tous les 2 jours, un film long le dimanche.
- La session lui donne les textes complets de chaque plateforme, prêts à copier. Réglages YouTube : Éducation, pas pour enfants, contenu synthétique déclaré, playlist de la série. Facebook : sources en premier commentaire.
- Metricool (brand 8696592) : à l'arrêt, limite gratuite du mois atteinte le 20 déc.

## 8. Archivage et suivi
- Le dossier Drive du film passe de `pending/` à `published/`.
- `films/No.00X-slug/notes.md` : date, heure, liens des posts.
- Bilan des vues le dimanche (tâche planifiée du chat principal).

## Automatisation (cible)
Runbook détaillé pour une session automatique : `AUTOMATION.md`.
Aujourd'hui, chaque film se fait dans un fil du chat principal (les tâches planifiées n'ont pas accès au dépôt). Rien n'est publié sans Jafir.
