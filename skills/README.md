# Skills d'écriture du workflow Thin Section

Skills copiés tels quels (licence MIT, fichier `LICENSE` dans chaque dossier) :

| Dossier | Cadre | Étape du runbook (`AUTOMATION.md`) |
|---|---|---|
| `made-to-stick/` | SUCCESs (Chip & Dan Heath) | script, avant la voix (étape 4) |
| `contagious/` | STEPPS (Jonah Berger) | angle et légendes, avant le humanizer (étape 9) |
| `youtube-agent-skill/` | 11 skills YouTube (yt-viral, yt-script, yt-package, yt-seo, yt-retention…) | choix du sujet (étape 3, yt-viral), accroche (étape 4, yt-script), titre et couverture (étape 9, yt-package) |

Provenance : https://github.com/wondelai/skills, commit `436074a61568d7805e94607bdedec4a73784a6da` (30 nov. 2026), dossiers `made-to-stick/` et `contagious/` (version 1.4.0). Copiés le 13 déc. 2026.

Les exemples de ces skills visent surtout le produit et le B2B : on n'en garde que la méthode. Ce sont des fichiers à lire, pas des commandes : ils ne lancent rien et n'appellent aucun service.

`youtube-agent-skill/` : https://github.com/Jakeschincariol/youtube-agent-skill, commit `a2feb2104981a375ffd4f87ee04f4f5344ac43c6` (16 sept. 2026), licence MIT. Copié le 17 déc. 2026 sur l'accord de Jafir (dossiers `skills/*`, `templates/`, `LICENSE`, `README.md` ; sans `.claude-plugin/`). Les petits scripts Python n'utilisent ni réseau ni dépendance. `yt-viral` sert à choisir les sujets sans dépenser de crédits vidIQ : il classe les vidéos d'une niche par rapport à la médiane de leur propre chaîne (listes publiques seulement).
