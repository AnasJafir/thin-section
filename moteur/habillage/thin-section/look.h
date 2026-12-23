// Charte « Thin Section », image : fond, étalonnage, halo, vignette, grain. Pour un autre style : copier le dossier habillage/thin-section et changer ici.
#pragma once
#include "engine.h"
namespace look {
const V SCENE(.0032f, .0035f, .0042f);                       // couleur du noir (fondus)
const F SEUIL = .85f, HALO1 = .16f, HALO2 = .12f, VIGNETTE = .42f, GRAIN = 1.f;
inline V fond(F r) { return mix(V(.030f, .033f, .040f), SCENE, sst(0, .95f, r)); }      // r : distance au centre de l'image
inline V courbe(V c) {     // courbe de film : pied doux, épaule longue, légère désaturation des hautes lumières
  F m = lum(c); c = mix(c, V(m), .18f * sst(.6f, 6.f, m)); auto f = [](F x) { x *= .92f; return clampf((x * (2.51f * x + .03f)) / (x * (2.43f * x + .59f) + .14f)); }; return V(f(c.x), f(c.y), f(c.z)); }
}
