# Thin Section

> The natural world, cut open.

Thin Section est une page en anglais de films 3D courts (YouTube Shorts, Reels, TikTok, Facebook) qui ouvrent le vivant et la Terre pour montrer comment ils fonctionnent. Narration britannique calme, images photoréalistes, sources en légende.

**Bio :** Short 3D films that cut living things and the Earth open to show how they work. A new film every two days. Sources in every caption.

## L'idée

Une *thin section* (lame mince) est une tranche de roche ou de tissu assez fine pour laisser passer la lumière. Tout le système vient de là.

- Chaque film contient un plan signature : le sujet est coupé deux fois, la tranche entre les deux coupes se pose sur une lame de verre et s'éclaire par derrière.
- Chaque film finit en lame numérotée (`TS-001`, `TS-002`…). La collection de lames est la page : grilles de profil, miniatures, cartes de fin.
- Le symbole est cette lame : un verre, un spécimen en anneau sous sa lamelle, une étiquette.

## Voix

- Anglais britannique (`centre`, `colour`), voix masculine posée. Une idée par phrase.
- Le film s'ouvre sur une question, pas sur une promesse : « Where does an olive keep its oil? »
- Des verbes simples, pas de superlatifs, pas de « did you know », pas d'emoji à l'écran.
- Chaque nombre montré ou dit est sourcé dans la fiche FACTS du film. Dans le script, les nombres s'écrivent en toutes lettres pour la voix de synthèse.
- Texte à l'écran en casse normale. Les capitales sont réservées aux lignes en Plex Mono (figure, source).
- Tous les textes passent par le humanizer avant publication.

## Couleurs

Le fond est `stage`, presque noir. Le texte et les traits sont en `glass`, ivoire chaud. `glass-2` sert aux secondes lignes, `glass-3` aux lignes de figure et de source (jamais sous 20 px).

La couleur vient des quatre teintes, nommées comme des colorants de laboratoire. **Une teinte par film, celle de sa série, jamais deux dans le même film.** Dans un film, `stain` pointe sur la teinte de la série.

| Série | Teinte | Sujets |
|---|---|---|
| Field to table | `amber` | de la plante ou de l'animal au produit : huile d'olive, chocolat |
| The body | `eosin` | le corps humain, par mécanisme |
| Animals | `teal` | comment un animal fabrique ou fait quelque chose |
| The Earth | `violet` | roches, cristaux, phénomènes géologiques |

La teinte sert à cinq choses et à rien d'autre : les index et numéros, un mot par sous-titre, l'anneau des points d'ancrage, la bande de l'étiquette de la lame, le spécimen du symbole. Les quatre teintes diffèrent en clarté, pas seulement en nuance, et tiennent toutes au moins 6,7:1 sur `stage`.

`label` et `ink` sont réservés à l'étiquette de la lame. `light` est la lueur derrière la lame, jamais une couleur de texte.

## Typographie

Trois familles, toutes libres (SIL OFL), servies par Google Fonts. Le projet de film embarque les fichiers TTF.

- **Newsreader** (`font-serif`) : l'accroche, les noms des parties, le mot-symbole. C'est le signal « documentaire » ; les concurrents sont en bâton gras capitales.
- **IBM Plex Sans** (`font-sans`) : les sous-titres de narration et la phrase de marque.
- **IBM Plex Mono** (`font-mono`) : les données, index, lignes de figure et de source, comme une étiquette de laboratoire.

Le mot-symbole s'écrit en deux graisses : « Thin » en maigre (230 à 280), « Section » en demi-gras (640). Jamais en capitales, jamais sur deux couleurs.

Les tailles des styles (`t-hook`, `t-caption`…) valent pour un cadre de 1080×1920.

## Le cadre

Tout texte tient dans la zone sûre, que les interfaces des plateformes ne recouvrent pas : à droite de `safe-left`, sous `safe-top`, au-dessus de `safe-bottom`, et à gauche de `safe-right` entre y 900 et 1500.

L'ordre à l'écran, de haut en bas : ligne de marque, ligne de figure, étiquettes autour du sujet, sous-titre. Les composants sont dans `components/`, leur feuille de style dans `components/bundle.css` (classes `ts-`).

## Le symbole

`assets/Logos/` contient la lame (version détaillée et version petite taille), l'avatar, le bloc-marque et les quatre teintes. La lame se pose sur `stage` ou sur une image sombre. Sous 100 px de large, utiliser la version petite taille. Ne pas la redessiner, ne pas changer la couleur du verre ; seuls le spécimen et la bande de l'étiquette changent de teinte. Le verre a des angles presque droits et une extrémité dépolie pleine : c'est ce qui la distingue d'un interrupteur.

Le mot-symbole n'existe pour l'instant qu'en texte (Newsreader) et en image ; une version vectorisée reste à faire.

## Images de référence

`assets/Frames/` montre l'identité posée sur le film de l'olive (No. 001) : accroche, coupe étiquetée, étape avec cartouche et sous-titre, lame de fin.

## Reste à faire

- Logo sonore et animation de la lame (à juger sur le premier pilote).
- Mot-symbole vectorisé.
- Vérifier les identifiants @thinsection sur Instagram, TikTok et Facebook, le .com, et les marques déposées. Seul YouTube a été contrôlé (aucune chaîne de ce nom dans l'index vidIQ au 8 décembre 2026).
