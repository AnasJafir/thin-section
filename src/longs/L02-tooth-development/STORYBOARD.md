# L02 · How a tooth is built, from bud to bite · storyboard (à valider par Jafir)

Film long 16:9, YouTube + Facebook, série The body (playlist PLV9mtwfmqDY0). Durée visée ~6 min 30. Voix George.
Sortie visée : dim. 27 déc. 2026 17h00, si le storyboard est validé au plus tard le mer. 23 déc. ; sinon dim. 3 janv.

**L'idée à retenir (made-to-stick) :** une dent ne pousse pas comme un clou ; elle est construite couche par couche, dans le noir, des mois avant de percer, et ses racines finissent des années après.

## Sources (relevé du 21 déc. 2026)
- OpenOregon, « Histology and Embryology for Dental Hygiene », ch. 8 « Tooth development » : début vers la semaine 5 ; lame dentaire ; bourgeon, cupule (vers la semaine 10), cloche, couronne ; organe de l'émail, papille, sac = germe dentaire ; la dentine commence avant l'émail ; la gaine de Hertwig guide la forme des racines ; le sac forme cément, ligament et os ; éruption active (cause discutée) puis passive ; racines minéralisées des années après l'éruption.
  https://openoregon.pressbooks.pub/histologyandembryology/chapter/chapter-8-tooth-development/
- ADA MouthHealthy, « Eruption charts » : 20 dents de lait, premières vers 6 mois ; 32 dents définitives en général toutes sorties vers 21 ans.
  https://www.mouthhealthy.org/all-topics-a-z/eruption-charts

## Chapitres

| # | Temps | Ce qu'on voit (3D) | Voix (brouillon) |
|---|---|---|---|
| 0 Hook | 0:00–0:25 | Molaire à taille réelle sur fond noir, puis la caméra plonge dans une mâchoire de bébé en coupe où une dent attend sous la gencive. | "Your teeth were being built before you were born. Long before they ever bit into anything, they grew in the dark, inside your jaw, layer by layer." |
| 1 La lame dentaire | 0:25–1:10 | Mâchoire d'embryon en coupe ; une bande de cellules (épithélium) s'enfonce le long de l'arcade, puis 10 points s'épaississent (une moitié d'arcade). Repère « Week 5 ». | Vers la 5e semaine, une crête de cellules, la lame dentaire, court le long de la future mâchoire. Chaque dent part d'un point de cette crête. |
| 2 Bourgeon, cupule, cloche | 1:10–2:30 | Morphing d'une forme SDF : bourgeon rond → cupule creusée par la papille → cloche. Les trois parties étiquetées : organe de l'émail, papille dentaire, sac dentaire = germe dentaire. Repère « Week 10 » à la cupule. | Le bourgeon, la cupule, la cloche : trois formes qui donnent leur nom aux étapes. Trois tissus, trois rôles. |
| 3 Dentine d'abord, émail ensuite | 2:30–3:50 | Zoom sur la frontière : odontoblastes (côté papille) déposent la dentine, couche après couche ; puis les améloblastes (côté organe de l'émail) répondent et déposent l'émail. Les couches poussent de la pointe des cuspides vers le bas ; la couronne prend la forme de la molaire de nos films. | La dentine commence la première, et c'est elle qui donne le signal à l'émail. C'est pour ça que la dentine est plus épaisse. |
| 4 Les racines | 3:50–4:50 | Sous la couronne finie, un manchon (gaine de Hertwig) descend et se divise : il dessine une, deux ou trois racines. Le sac autour fabrique le cément, le ligament et l'os qui tiendront la dent. | La forme des racines est dessinée par une gaine de cellules ; le sac autour construit tout ce qui ancre la dent. |
| 5 La sortie | 4:50–6:05 | L'os au-dessus se résorbe, l'os en dessous se construit, la dent monte ; la gencive s'ouvre puis se referme autour du collet. Compteurs : « ~6 months: first baby teeth », « 20 baby teeth », « 32 permanent teeth, usually all in by 21 ». Les racines finissent de se minéraliser après la sortie. | La sortie de la dent : les scientifiques débattent encore de ce qui la pousse exactement. Les premières dents de lait sortent vers 6 mois. Et les racines ne sont pas finies : elles le seront des années plus tard. |
| 6 Fin | 6:05–6:30 | Retour à la molaire à taille réelle, puis la carte de fin (lame de microscope : germe dentaire au stade de la cloche). | Phrase-clé + « What should we cut open next? » à l'écrit seulement. |

## Faisabilité 3D
- Réutilise `tooth.js` (molaire SDF, coupe, couleurs émail/dentine/pulpe) pour la couronne finie et la fin.
- Nouveau : formes intermédiaires (bourgeon, cupule, cloche) en SDF mélangées, mises en volume par marching cubes comme la gencive du No.007 ; mâchoire en coupe (bloc + os) ; cellules en sphères instanciées ; couches qui poussent par un paramètre de temps dans le shader de coupe.
- Outillage du film long L01 (16:9, tranches, chapitres YouTube).

## Points à vérifier avant d'écrire la voix finale
- Âge de sortie des premières molaires définitives (source à lire : tableau des dents définitives de MouthHealthy).
- Ne pas affirmer de mécanisme d'éruption unique (la source dit que la cause n'est pas tranchée).
