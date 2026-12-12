# Rendu dans le cloud (session Claude, Linux, sans GPU)

Constaté le 12 déc. 2026 sur la machine cloud : 4 cœurs, 15 Go de RAM, pas de GPU, Node 22, Python 3.13, ffmpeg 6.1.

À installer à chaque session (la machine est recréée) :
1. lemo-opuscar à la version de `LEMO_VERSION` (`git clone` puis `git checkout`).
2. `setup.sh deps` : paquets npm (playwright-core, three), Chromium headless, `.venv` Python (numpy, scipy, soundfile, soxr, pillow, fonttools).
3. `setup.sh deps voice` : kokoro-onnx, faster-whisper, av (~0,55 Go + Whisper ~145 Mo).
4. `setup.sh deps music` : numba (~140 Mo) ; `tools/fetch.sh` pour le modèle Kokoro, les HDRI et les banques de sons (jusqu'à ~1,4 Go).
5. ffmpeg 7+ en binaire statique (la 6.1 de la machine est trop ancienne selon le README de lemo-opuscar).

Variables : `LEMO_ANGLE=swiftshader` (WebGL logiciel, sinon images noires sans GPU).
Aucune clé API n'est nécessaire (voix et musique locales). Les styles marqués ✦ (image IA via Codex) ne sont pas utilisés.

Licences : films libres d'usage commercial ; voix Kokoro Apache 2.0 ; banques Salamander (CC BY 3.0) et MuldjordKit (CC BY 4.0) à créditer (`CREDITS` généré). Éviter edge-tts pour les films monétisés.

Rendu attendu plus lent qu'un PC avec GPU : à mesurer sur le premier film test.

## État au 12 déc. 2026 (session Claude Duet)
- Installé : paquets npm (playwright-core, three), `.venv` Python (core, voice, music), modèle Kokoro, HDRI, ffmpeg récent via le paquet PyPI imageio-ffmpeg.
- **Bloqué : le navigateur Chromium.** Le téléchargement des navigateurs Playwright est coupé dans cet environnement, et aucun navigateur n'y est préinstallé. Sans lui, pas de rendu d'images. Les films No.001 et No.002 avaient été rendus dans une conversation claude.ai, dont l'environnement le permettait.

## Rendu sur GitHub Actions : mesures du 12 déc. 2026
- Serveur standard d'un repo privé : 2 processeurs, 7 Go, pas de GPU (SwiftShader).
- No.002, extrait 30–33 s (torréfacteur), qualité finale `pr=1.25&ss=1.25` : 72 images en 1 162 s, soit **16 s par image** (run 4).
- Film complet No.002 = 1 560 + 168 images ≈ 7 h 45 de calcul. Une tâche GitHub est limitée à 6 h : il faut découper le film en plusieurs tâches parallèles puis les assembler.
- Son : `mix_002.py` tourne sans navigateur (quelques secondes). Le mix refait est propre : aucun clic, aucune coupure, −13,6 LUFS sur l'extrait.
- `pipeline/excerpt.sh` rend un extrait ; `pipeline/diag.sh` dépose une planche d'images et des mesures du son sur la branche `diag` (les artefacts ne sont pas lisibles depuis la session Claude).
