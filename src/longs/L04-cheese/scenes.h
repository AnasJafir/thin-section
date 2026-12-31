// Thin Section L04 · How does milk turn into cheese? (16:9, ~4 min 48)
// Plans : 0 la table ; 1 dans le lait ; 2 les poils ; 3 la cuve ; 4 le levain ; 5 la présure ; 6 le filet ; 7 le gel ; 8 d'où vient la présure ; 9 le tranche-caillé ; 10 les cubes ; 11 on chauffe, on vide ;
//         12 les neuf bouteilles de petit-lait ; 13 le tamis ; 14 les plaques ; 15 le sel ; 16 le moule ; 17 la cave ; 18 l'affinage ; 19 ça fond ; 20 les cristaux ; 21 les trous ; 22 la table. Puis la carte de fin.
// Les objets sont dans table.h, micro.h, cuve.h, etapes.h, affinage.h ; les matières communes dans commun.h. Tous les instants suivent la voix.
#pragma once
#include "table.h"
#include "micro.h"
#include "cuve.h"
#include "etapes.h"
#include "affinage.h"

struct Fromage : Film {
  void prepare() override { Cristaux::prepare(); Table::prepare(); Fondue::prepare(); if (!LITE) { Filet::noeuds(); Filet::rupture(); for (int m = 0; m < 3; m++) Ciseaux::coupeT(m); Lait::gras(); } }
  static constexpr F FIN32 = 2.26f;      // « That's where… » commence 2,26 s après le début de n32
  std::vector<Coupe> coupes() override { using namespace voix; return {{0, 0}, {n06 - 1.7f, .8f}, {n11 - .25f, .6f}, {n14 - 2.f, .5f}, {n15 - .3f, .5f}, {n18 - 1.9f, .5f}, {n22 - .3f, .6f}, {n24 - .3f, .5f}, {n25 - .3f, .5f}, {n27 - 2.2f, .5f}, {n28 - .25f, .5f}, {n31 - .3f, .5f}, {n32 + FIN32 - .25f, .5f}, {n33 - .3f, .5f}, {n35 - .3f, .5f}, {n36 - .3f, .5f}, {n37 - .3f, .5f}, {n39 - 2.f, .5f}, {n41 - .3f, .6f}, {n44 - .3f, .5f}, {n45 - .3f, .5f}, {n47 - .3f, .5f}, {n50 - 1.5f, .5f}}; }
  Cam cam(int k, F t) override {
    using namespace voix; const F Y = -.02f;
    switch (k) {
      case 0: return camO({{0, V(.05f, .42f, .15f), 6.7f, 20, 20, -.01f}, {n01f, V(.05f, .43f, .15f), 6.4f, 18, 11, -.01f}, {n02 + 1.6f, V(-1.25f, .82f, 0), 11.6f, 13, 6, Y}, {n03f, V(-1.25f, .85f, 0), 11.0f, 12, 0, Y}, {n04 + 1.3f, V(1.35f, .32f, .20f), 4.2f, 24, 14, Y}, {n04f, V(1.45f, .32f, .22f), 3.4f, 21, 6, Y}, {n05 + 1.5f, V(-.35f, .80f, .62f), 3.0f, 30, 10, Y}, {n06 - 1.2f, V(-.35f, .92f, .62f), .75f, 52, 2, Y}}, t, .17f * (1 - sst(n02 - .6f, n02 + .9f, t)), .003f);
      case 1: return camO({{n06 - 2.2f, V(-3.1f, 0, 0), 11.5f, 3, 12, Y}, {n06 + .9f, V(-2.7f, 0, 0), 10.9f, 3, 9, Y}, {n06f + .4f, V(-.3f, .1f, 0), 9.8f, 3, 5, Y}, {n07f, V(-.6f, .2f, 0), 7.6f, 3, 2, Y}, {n08 + 2.f, V(.1f, .5f, .4f), 4.6f, 2, -2, Y}, {n08f, V(.2f, .55f, .6f), 3.9f, 2, -5, Y}, {n09 + 1.6f, V(0, .1f, 0), 9.4f, 3, 0, Y}, {n09f, V(0, .1f, 0), 10.0f, 3, 5, Y}, {n10 + 1.4f, V(.2f, -.1f, .3f), 6.2f, 3, 2, Y}, {n11, V(.25f, .1f, .8f), 4.2f, 2, -2, Y}}, t, 0, .004f);
      case 2: return camO({{n11 - .6f, V(-1.7f, .1f, 0), 12.f, 5, 22, Y}, {n11 + 2.2f, V(-1.4f, .25f, 0), 6.6f, 5, 12, Y}, {n11f, V(-1.55f, .65f, .1f), 4.3f, 6, 4, Y}, {n12 + .9f, V(0, .05f, 0), 8.0f, 5, 0, Y}, {n12f, V(0, .05f, 0), 7.4f, 4, -8, Y}, {n13f + 1.f, V(0, .05f, 0), 9.4f, 3, -16, Y}}, t, 0, .003f);
      case 3: return camO({{n14 - 2.5f, V(-2.5f, .2f, 0), 14.5f, 22, 22, Y}, {n14 + .3f, V(-2.1f, .22f, 0), 13.2f, 20, 17, Y}, {n14 + 1.7f, V(-.3f, .3f, 0), 11.0f, 20, 13, Y}, {n14 + 3.4f, V(-.7f, .75f, -.2f), 8.0f, 22, 8, Y}, {n15, V(-.5f, .7f, -.3f), 5.4f, 28, 2, Y}}, t, 0, .002f);
      case 4: return camO({{n15 - .6f, V(-.6f, .2f, 0), 9.4f, 4, 14, Y}, {n15f, V(0, .1f, -.2f), 7.6f, 4, 4, Y}, {n16f, V(.1f, .1f, -.4f), 8.6f, 4, -6, Y}, {n17f + 1.2f, V(.1f, .1f, -.4f), 10.2f, 3, -14, Y}}, t, 0, .003f);
      case 5: return camO({{n18 - 2.4f, V(0, .1f, 0), 11.f, 5, 20, Y}, {n18f, V(0, .15f, 0), 8.4f, 5, 10, Y}, {n19 + 2.6f, V(.45f, .55f, .3f), 4.6f, 6, 14, Y}, {n20, V(.35f, .45f, .3f), 4.4f, 5, 4, Y}, {n20f, V(0, .2f, 0), 6.0f, 4, -4, Y}, {n21 + 2.2f, V(0, .1f, -.1f), 7.6f, 4, -8, Y}, {n22 + .3f, V(0, .1f, -.1f), 6.6f, 3, -12, Y}}, t, 0, .003f);
      case 6: return camO({{n22 - .7f, V(0, .1f, 0), 7.0f, 3, 14, Y}, {n22 + 2.4f, V(0, .1f, -.3f), 9.2f, 3, 4, Y}, {n22f, V(0, .1f, -.3f), 9.6f, 3, -2, Y}, {n23 + 1.6f, V(.5f, 0, 0), 6.8f, 3, -5, Y}, {n24, V(.2f, -.2f, 0), 5.6f, 3, -8, Y}}, t, 0, .003f);
      case 7: return camO({{n24 - .6f, V(0, .1f, 0), 11.6f, 17, -12, Y}, {n24f + .4f, V(0, .1f, 0), 9.2f, 14, 4, Y}}, t, 0, .002f);
      case 8: return camO({{n25 - .6f, V(-3.6f, .1f, 0), 9.6f, 6, 20, Y}, {n25f - .6f, V(-3.65f, .0f, 0), 7.4f, 5, 6, Y}, {n26 + .6f, V(-3.5f, .0f, 0), 7.6f, 5, 4, Y}, {n26 + 2.9f, V(3.95f, .15f, 0), 8.6f, 5, 4, Y}, {n27 - 1.8f, V(4.0f, .1f, 0), 7.6f, 4, -8, Y}}, t, 0, .002f);
      case 9: return camO({{n27 - 2.8f, V(-2.3f, .15f, 0), 13.4f, 20, 14, Y}, {n27 + .5f, V(-1.7f, .15f, 0), 12.4f, 19, 11, Y}, {n27 + 2.6f, V(0, .2f, 0), 11.0f, 18, 8, Y}, {n28, V(-.2f, .1f, 0), 9.4f, 14, 2, Y}}, t, 0, .002f);
      case 10: return camO({{n28 - .7f, V(-.3f, .1f, -1.2f), 15.6f, 28, 34, Y}, {n28f, V(0, .1f, -1.f), 13.6f, 25, 24, Y}, {n29f, V(-.2f, .75f, -.4f), 8.2f, 20, 16, Y}, {n30 + 3.f, V(-.1f, .3f, -.3f), 7.6f, 14, 4, Y}, {n31, V(0, .0f, -.4f), 9.6f, 16, -8, Y}}, t, 0, .003f);
      case 11: return camO({{n31 - .8f, V(-.3f, .35f, 0), 9.2f, 14, 4, Y}, {n31 + 2.f, V(-.2f, .30f, 0), 9.4f, 14, 0, Y}, {n32, V(.5f, .12f, 0), 10.8f, 14, -8, Y}, {n32 + 2.6f, V(.7f, .08f, 0), 10.4f, 13, -14, Y}}, t, 0, .002f);
      case 12: return camO({{n32 + FIN32 - .7f, V(-1.25f, .85f, 0), 11.4f, 12, -8, Y}, {n33, V(-1.25f, .85f, 0), 10.2f, 11, 6, Y}}, t, 0, .002f);
      case 13: return camO({{n33 - .7f, V(0, -.25f, 0), 9.8f, 24, 26, Y}, {n34, V(0, -.25f, 0), 8.2f, 16, 10, Y}, {n34 + 4.6f, V(.1f, -.2f, 0), 6.6f, 10, -6, Y}, {n34f + .5f, V(0, -.35f, 0), 7.4f, 14, -22, Y}}, t, 0, .002f);
      case 14: return camO({{n35 - .7f, V(0, .25f, 0), 12.4f, 20, 16, Y}, {n35 + 2.6f, V(0, .45f, 0), 11.0f, 17, 6, Y}, {n36, V(.4f, .45f, 0), 9.4f, 14, -6, Y}}, t, 0, .002f);
      case 15: return camO({{n36 - .7f, V(0, .05f, 0), 10.8f, 24, 18, Y}, {n36 + 3.f, V(0, .1f, 0), 7.8f, 20, 6, Y}, {n37, V(-.5f, -.35f, .3f), 6.4f, 18, -4, Y}}, t, 0, .002f);
      case 16: return camO({{n37 - .7f, V(0, .35f, 0), 11.8f, 14, 18, Y}, {n37f, V(0, .1f, 0), 10.2f, 10, 6, Y}, {n38 + .8f, V(0, -.1f, 0), 9.8f, 14, 0, Y}, {n38f, V(0, -.35f, 0), 7.8f, 18, -14, Y}, {n39 - 1.6f, V(0, -.35f, 0), 7.4f, 18, -18, Y}}, t, 0, .002f);
      case 17: return camO({{n39 - 2.6f, V(-3.0f, .4f, -.4f), 12.5f, 4, -20, Y}, {n39f, V(.4f, .35f, -.4f), 10.6f, 4, 6, Y}, {n40f + .6f, V(1.9f, .2f, -.4f), 6.6f, 5, 16, Y}}, t, 0, .003f);
      case 18: return camO({{n41 - .8f, V(0, .1f, 0), 8.8f, 3, 12, Y}, {n41 + 2.6f, V(0, .2f, .1f), 6.2f, 3, 6, Y}, {n42 + 1.f, V(.2f, .3f, 0), 5.6f, 3, 0, Y}, {n42f, V(.3f, .4f, 0), 6.6f, 3, -6, Y}, {n43 + 1.f, V(1.3f, -.1f, 0), 5.4f, 3, -2, Y}, {n44, V(1.4f, -.2f, 0), 5.0f, 3, -6, Y}}, t, 0, .003f);
      case 19: return camO({{n44 - .7f, V(0, -.05f, 0), 8.0f, 22, 24, Y}, {n44f + .4f, V(0, -.10f, 0), 6.4f, 15, 4, Y}}, t, 0, .002f);
      case 20: return camO({{n45 - .7f, V(-.2f, .1f, 0), 11.f, 8, 14, Y}, {n45f - .6f, V(.4f, .2f, .1f), 6.2f, 7, 6, Y}, {n46f + .6f, V(.55f, .25f, .1f), 3.9f, 6, -8, Y}}, t, 0, .003f);
      case 21: return camO({{n47 - .7f, V(0, 0, -.3f), 10.6f, 8, 14, Y}, {n47 + 2.2f, V(0, 0, 0), 8.8f, 6, 6, Y}, {n48, V(.1f, .1f, 0), 5.0f, 4, 2, Y}, {n48 + 3.4f, V(.35f, .10f, 0), 2.5f, 4, 0, Y}, {n48 + 5.f, V(.35f, .12f, 0), 3.6f, 5, -3, Y}, {n48f, V(0, .05f, 0), 8.2f, 6, -6, Y}, {n49 + 1.2f, V(0, .0f, -.2f), 15.2f, 9, 3, Y}, {n49f + .8f, V(0, .0f, -.2f), 14.6f, 9, 0, Y}}, t, 0, .002f);
      default: return camO({{n50 - 2.f, V(.75f, .42f, .2f), 7.2f, 17, -14, Y}, {n50f, V(.85f, .43f, .2f), 5.6f, 16, 4, Y}, {EDIT, V(.95f, .43f, .22f), 4.9f, 17, 14, Y}}, t, 0, .003f);
    }
  }
  void plan(int k, F t, Layer &l) override {
    using namespace voix; auto an = [&](const char *n, V p) { l.an.push_back({n, p}); };
    if (k == 0 || k == 12 || k == 22) {
      auto s = std::make_unique<Table>(); s->T = t; s->ecart = k == 12 ? 0 : k == 22 ? .34f : .34f * eio(seg01(t, .25f, 1.35f)) * (1 - eio(seg01(t, n02 - .4f, n02 + .6f))) + .40f * eio(seg01(t, n04 + .2f, n04 + 1.4f));
      if (k == 0) for (int i = 0; i < 10; i++) { s->vis[i] = eout(seg01(t, n02 + .25f + .17f * i, n02 + .7f + .17f * i)); s->niv[i] = i == 4 ? 1 : 1 - .985f * eio(seg01(t, n03 + .1f + .07f * i, n03 + 1.5f + .07f * i)); }
      if (k == 12) for (int i = 0; i < 10; i++) { s->vis[i] = 1; s->petit = 1; s->niv[i] = i == 4 ? 0.f : eio(seg01(t, n32 + FIN32 - .1f + .08f * i, n32 + FIN32 + 1.3f + .08f * i)); }
      if (k == 0) for (int i = 0; i < 10; i++) s->vis[i] *= 1 - eio(seg01(t, n04 - .35f + .04f * i, n04 + .45f + .04f * i));
      s->verreK = k == 12 ? 0 : k == 22 ? 1 : 1 - eio(seg01(t, n02 - .15f, n02 + .25f)) + eio(seg01(t, n04 + .7f, n04 + 1.3f));      // le verre laisse la place aux bouteilles, puis revient
      s->formes(); if (!LITE) s->B.build(); lumieres(*s, 1.6f, 1.f); an("meule", V(1.05f, .70f, -.2f)); an("bout", Table::pb(4) + V(0, 1.6f, .3f)); an("petit", Table::pb(3) + V(0, 1.2f, .4f)); an("part", s->cm + s->dep() + V(.22f, .1f, .5f)); l.s = std::move(s); l.eps = 1.6e-3f; l.bg = .85f; l.bgt = V(1.f, .66f, .34f) * .05f; return; }
    if (k == 1) { auto s = std::make_unique<Lait>(); s->setup(t, R01(t, n10 + .5f, n10 + 1.9f), R01(t, n09 + .5f, n09 + 2.4f) * (1 - R01(t, n09f - .2f, n10 + .8f))); lumieres(*s, 2.2f, 1.f); an("gras", s->heroG); an("caseine", s->heroC); an("lactose", s->heroL); l.s = std::move(s); l.bg = .5f; return; }
    if (k == 2) { auto s = std::make_unique<Poilus>(); s->setup(t, n12 + 1.7f); lumieres(*s, 2.f, 1.f); an("poils", s->heroP); an("amas", s->ca + V(-.2f, -.45f, .85f)); l.s = std::move(s); l.bg = .5f; return; }
    if (k == 3 || k == 7 || k == 9 || k == 11) {
      auto s = std::make_unique<Cuve>(); Cuve &C = *s;
      if (k == 3) { C.tourne = 1; C.temp = mix(8, 30, R01(t, n14 - .8f, n14 + 3.f)); C.chauffe = R01(t, n14, n14 + 1.f) * (1 - R01(t, n14 + 3.f, n14 + 4.f)); C.brasse = 1; C.poudre = seg01(t, n14 + 3.4f, n15 + .6f); }
      if (k == 7) { C.tourne = 1 - R01(t, n24 - .5f, n24 + 1.2f); C.gel = R01(t, n24 + .6f, n24 + 3.6f); C.brasse = 1 - R01(t, n24 - .3f, n24 + 1.2f); C.gigue = sst(n24 + 3.7f, n24 + 3.8f, t) * expf(-1.5f * max(0.f, t - n24 - 3.8f)); }
      if (k == 9) { C.gel = 1; C.brasse = 0; C.coupe = mix(-2.75f, 2.75f, eio(seg01(t, n27 + 1.2f, n28 + .2f))); if (t < n27 + 1.2f) C.coupe = -9; }
      if (k == 11) { C.gel = 1; C.brasse = 0; C.coupe = 9; C.temp = mix(30, 39, R01(t, n31 + .2f, n31 + 3.2f)); C.chauffe = R01(t, n31, n31 + 1.f) * (1 - R01(t, n32 - .5f, n32 + .3f)); C.tasse = .25f + .75f * R01(t, n31 + .5f, n32 + .6f); C.coule = R01(t, n32 + .2f, n32 + .7f); C.niveau = mix(.62f, -.20f, seg01(t, n32 + .3f, n32 + 2.7f)); }
      C.setup(t); lumieres(C, 2.4f, 1.35f); an("cadran", C.heroT + V(.1f, 0, .05f)); an("gel", V(.3f, -.3f, 0)); an("caille", V(.2f, -.85f, 0)); an("petitlait", V(3.2f, -1.15f, -.3f)); an("levain", V(-.55f, 1.35f, -.75f)); l.s = std::move(s); return; }
    if (k == 4) { auto s = std::make_unique<Levain>(); s->setup(t, n15 - .3f, 2.6f); lumieres(*s, 2.2f, 1.f); an("bact", s->heroB); an("lac", s->heroL); an("acide", s->heroA); l.s = std::move(s); l.bg = .5f; return; }
    if (k == 5) { auto s = std::make_unique<Ciseaux>(); s->setup(t, n18 - .4f, n19 + 2.6f, n20f + .1f, n21 + .5f); lumieres(*s, 2.f, 1.f); an("enzyme", s->heroE); an("poil", s->heroP); an("nu", s->heroN); l.s = std::move(s); l.bg = .5f; return; }
    if (k == 6) { auto s = std::make_unique<Filet>(); s->formation(t, n22 - .2f, n22 + 3.0f, R01(t, n23 + 1.9f, n23 + 2.8f)); lumieres(*s, 2.2f, 1.f); an("filet", s->heroF); an("grasf", s->heroG); an("eau", s->heroW); l.s = std::move(s); l.bg = .5f; return; }
    if (k == 8) { auto s = std::make_unique<Origine>(); F o = eio(seg01(t, n25 + .7f, n25 + 2.2f)); s->ouvre = o; s->zc = mix(1.5f, .0f, o); if (s->zc > 1.4f) s->zc = 9; s->lev = eout(seg01(t, n26 + 1.2f, n26 + 2.6f)); s->setup(t, n25 + 1.4f, n26 + 3.2f); lumieres(*s, 2.2f, 1.f); if (t > n26 + 1.2f) for (auto &q : s->L) q.c = q.c + V(3.9f, 0, 0) * sst(n26 + .8f, n26 + 2.9f, t); an("caillette", V(-3.4f, -.35f, 0)); an("levure", V(4.9f, .75f, .6f)); an("gene", s->heroY + V(-.1f, -.05f, 0)); l.s = std::move(s); return; }
    if (k == 10) { auto s = std::make_unique<Cubes>(); s->setup(t, n28 - .1f, n28f + .1f, n29 + 1.2f, n30f - .8f, 0); lumieres(*s, 2.4f, 1.35f); an("cube", s->heroC); an("suinte", s->heroW); an("cube2", s->heroC + V(.1f, .1f, 0)); l.s = std::move(s); l.bg = .6f; return; }
    if (k == 13) { auto s = std::make_unique<Tamis>(); s->caille = R01(t, n33 + .2f, n34); s->setup(t, n33 + 1.f); lumieres(*s, 1.5f, 1.05f); an("tamis", V(.62f, -.42f, .50f)); l.s = std::move(s); l.bgt = V(1.f, .6f, .3f) * .04f; return; }
    if (k == 14) { auto s = std::make_unique<Plaques>(); s->soude = R01(t, n35 + .2f, n35 + 2.6f); s->setup(t, n35 + 1.5f); lumieres(*s, 2.2f, 1.f); an("plaque", s->heroP); l.s = std::move(s); return; }
    if (k == 15) { auto s = std::make_unique<Sel>(); s->setup(t, n36 + 1.5f); lumieres(*s, 2.1f, 1.f); an("sel", s->heroS); an("egoutte", s->heroW); l.s = std::move(s); return; }
    if (k == 16) { auto s = std::make_unique<Moule>(); s->presse = R01(t, n37 + 1.7f, n37f + .2f); s->ouvert = eio(seg01(t, n38 - .2f, n38 + 1.6f)); s->zc = mix(0.f, 1.8f, eio(seg01(t, n38 - .5f, n38 + 1.f))); if (s->zc > 1.75f) s->zc = 9; s->setup(t, n37 + 1.6f); lumieres(*s, 2.0f, 1.f); an("moule", V(1.36f, .3f, 0)); an("jeune", V(.5f, .1f, .9f)); l.s = std::move(s); l.bgt = V(1.f, .66f, .34f) * .03f; return; }
    if (k == 17) { auto s = std::make_unique<Cave>(); s->T = t; s->age = seg01(t, n39 + 1.6f, n40f); s->lampes(); { F e = .16f + .84f * sst(n39 - .2f, n39 + 1.9f, t); for (auto &q : s->L) q.e = q.e * e; s->lsum *= e; s->amb = s->amb * e; } an("croute", V(1.95f, .3f, .25f)); l.s = std::move(s); return; }
    if (k == 18) { auto s = std::make_unique<Filet>(); s->affinage(t, n41 - .2f, R01(t, n43 + .3f, n43 + 1.4f)); lumieres(*s, 2.2f, 1.f); an("enzyme2", s->heroE); an("filet2", s->heroF); an("gout", s->heroS); an("gras2", s->heroG); l.s = std::move(s); l.bg = .5f; l.bgt = V(1.f, .62f, .25f) * .05f; return; }
    if (k == 19) { auto s = std::make_unique<Fondue>(); s->T = t; s->fond = R01(t, n44 + 1.1f, n44f + .3f); lumieres(*s, 1.7f, 1.05f); an("fondu", V(.1f, .2f, .9f)); l.s = std::move(s); l.bgt = V(1.f, .6f, .3f) * .06f; return; }
    if (k == 20) { auto s = std::make_unique<Cristaux>(); s->setup(t, n45 + .8f); lumieres(*s, 2.2f, 1.f); an("cristal", s->heroX); l.s = std::move(s); return; }
    auto s = std::make_unique<Trous>(); s->sep = eio(seg01(t, n48f + .1f, n49 + 1.f)); s->setup(t, n47 + 2.2f, n47 + 4.4f, n48 + 3.6f, n48f - .2f, n49); lumieres(*s, 2.4f, 1.f); an("foin", s->heroF); an("gaz", s->heroG); an("trou", s->heroH); an("plus", s->heroR); an("moins", V(s->X(1) + 1.35f, -.65f, 0)); l.s = std::move(s);
  }
  CarteFin fin() override { CarteFin c; for (int k = 0; k < 2; k++) { auto g = std::make_unique<Tomme>(); if (k) g->zmin = .03f; else g->zc = -.03f; c.moitie[k] = std::move(g); } c.ecart = 2.1f; c.haut = .6f; c.zoom = .80f; c.dy = 0; c.tranche = [](V q, V &col, F &th) -> F { return Tomme::lame(q, col, th); }; return c; }
};
Film *creerFilm() { return new Fromage; }
