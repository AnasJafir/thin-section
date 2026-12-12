# Workflow Thin Section

Objectif : un film tous les 1 à 2 jours (60 à 90 s, vertical 1080×1920), plus un film long par semaine, produit et programmé sans que le PC de Jafir soit allumé. Jafir garde la validation finale tant qu'il n'a pas dit le contraire.

## 1. Recherche du sujet
- Outil : vidIQ (tendances, mots-clés, outliers Instagram/TikTok/YouTube).
- Niche large : anatomie, agriculture, animaux, phénomènes biologiques et géologiques. Séries possibles, ex. « Field to table » (No. 001).
- Sortie : `films/No.00X-slug/brief.md` (sujet, angle, mots-clés, formats tendance observés).

## 2. Script et narration
- Narration anglaise, ton documentaire (BBC Earth / Nat Geo), 60 à 90 s pour les formats courts.
- Faits vérifiés, sources notées dans `brief.md`.
- Sortie : `script.md` (plans + texte dit), `vo/lines.json` (une ligne par réplique).

## 3. Voix
- Voix « George » = `bm_george` de **Kokoro** (britannique, masculine), exécutée **localement**, gratuite, sans clé API (lemo-opuscar `core/tts/tts.py`, licence Apache 2.0 : usage commercial OK).
- Contrôle automatique par Whisper (faster-whisper) pour l'alignement mot à mot.

## 4. Rendu
- Moteur : [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar), version figée dans `pipeline/LEMO_VERSION`.
- Le film est du code : `index.html` avec `render(t)` (three.js / Canvas / WebGL), capturé image par image dans Chromium headless, puis musique, bruitages, sous-titres, mixage à −14 LUFS et assemblage ffmpeg.
- Sortie : `<slug>.mp4` (+ `poster.jpg`, `.srt`, `TREATMENT.md`, `CREDITS`, `build.sh`). Le code du film (sans médias) est commité dans le dossier du film.
- Dans le cloud : pas de GPU, donc `LEMO_ANGLE=swiftshader` pour les styles 3D (plus lent). Voir `pipeline/cloud-setup.md`.
- **Contrôle de netteté obligatoire avant tout rendu complet** (règle de Jafir, 12 déc., après le verre flou du No.003) : lancer « Stills » sur l'image de couverture (≈ 1,8 s), l'ouverture, la dernière image avant la carte de fin, et un plan par scène. Regarder chaque image en taille réelle (recadrage 100 % sur le sujet principal) : le sujet principal et la couverture doivent être nets. Si la profondeur de champ floute le sujet, régler la mise au point (distance de focus sur le sujet, ouverture plus petite) puis refaire les images. Pas de rendu complet tant que ce contrôle n'est pas passé, et le noter dans `ETAT.md`.

## 5. Légendes
- Un `.txt` par plateforme dans `captions/` : `youtube.txt`, `instagram.txt`, `tiktok.txt`, `facebook.txt`.
- Démarche SEO (mots-clés vidIQ), puis passage au skill **humanizer**.
- Facebook : légende **courte** (retour de Facebook sur les légendes longues).

## 6. Rangement et validation
- Le `.mp4` final est déposé dans Drive `Thin Section/pending/TS-00X-slug/`.
- Le workflow « Publier une release » (`release.yml` : `run_id`, `artifact`, `tag` = `ts-00X`, `title`) copie l'artefact du rendu dans une release du repo public : le lien `releases/download/ts-00X/<slug>.mp4` est public et téléchargeable d'ici. C'est l'adresse donnée à Metricool, sans partager le Drive.
- Jafir valide (ou demande une retouche).

## 7. Publication
- Metricool (brand 8696592), 4 réseaux, à l'horaire fixe convenu.
- Le mode « envoyer en révision » de Metricool demande un plan payant (refusé le 12 déc. : compte gratuit). Phase actuelle : un **brouillon** par réseau dans Metricool, à la date et l'heure prévues ; Jafir le relit et le passe en programmé. Un brouillon ne se publie jamais tout seul.
- Réglages repris du No.002 : YouTube Short (titre, tags, catégorie Éducation, pas pour enfants, contenu synthétique déclaré), Instagram Reel (montré dans le fil, libellé IA), TikTok (public, contenu IA déclaré), Facebook Reel (sources en premier commentaire) ; couverture = image à 1,8 s.
- Après publication : mention IA et playlist YouTube à régler à la main si Metricool ne le fait pas.

## 8. Archivage et suivi
- Le dossier Drive du film passe de `pending/` à `published/`.
- `films/No.00X-slug/notes.md` : date, heure, liens des posts.
- `analytics/` : relevés J+1, J+3, J+7 (impressions, vues, interactions) via Metricool.

## Automatisation (cible)
Runbook détaillé pour une session automatique : `AUTOMATION.md`.
Une tâche planifiée tous les 2 jours lance une session cloud qui : choisit le sujet (1), écrit (2), génère la voix (3), rend (4), écrit les légendes (5), dépose dans Drive (6) et prépare les posts Metricool « à valider » (7). Rien n'est publié sans validation tant que Jafir n'a pas décidé autrement.
