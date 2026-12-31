// Modèle de film : un galet, coupé pendant qu'on le regarde. À remplacer scène par scène.
// Repères de temps : voix::n02 (début de la phrase n02), voix::n02f (sa fin), EDIT (début de la carte de fin).
#pragma once
#include "scene_sdf.h"
struct Galet : SdfScene {
  Galet() { lo = V(-1.6f, -1.2f, -1.2f); hi = V(1.6f, 1.2f, 1.2f); }
  static F noyau(V p) { return (len(V(p.x / 1.35f, p.y / .95f, p.z / 1.0f)) - 1) * .95f + .05f * fbm(p * 1.6f, 3); }      // 0 à la surface, négatif vers le centre
  F forme(V p) override { return noyau(p); }
  void matiere(V p, int face, V n, Mat &m) override {
    if (face == DEHORS) { m.alb = mix(hex(0x8A8378), hex(0xB7AD9C), .5f + .8f * fbm(p * 5.f, 4)); m.rough = .55f; m.nb = bumpN(n, p, 9, .22f, 3); return; }
    F d = -noyau(p) + .012f * fbm(p * 9.f, 3), a = floorf(d * 16), r = h1((int)a, 3); m.kind = SSS; m.mfp = .05f; m.rough = .12f; m.f0 = .05f; m.nb = norm(n + V(.03f * vnoise(p * 30.f), .03f * vnoise(p * 30.f + V(9)), 0));
    V c = r < .3f ? hex(0xF0E6D6) : r < .55f ? hex(0xC9793E) : r < .8f ? hex(0x8D8AC4) : hex(0xE9C9A0); m.alb = mix(c, hex(0xF4F0EC), .8f * sst(.62f, .8f, d)) * (.9f + .2f * fbm(p * 14.f, 2)); if (d < .05f) m.alb = hex(0x9B8F7E); }
};
struct MonFilm : Film {
  std::vector<Coupe> coupes() override { return {{0, 0}, {voix::n03 - .3f, .36f}}; }      // plan 0 : le galet ; plan 1 : les anneaux de près
  Cam cam(int k, F t) override {
    if (k == 0) return camKeys({{0, V(0, .05f, 0), 10.4f, 24, 24, -.10f}, {voix::n02, V(0, 0, 0), 10.0f, 14, 14, -.02f}, {voix::n03, V(0, 0, 0), 9.0f, 6, 4, -.02f}}, t, .003f);      // instant, cible, distance, hauteur°, tour°, décalage vertical ; dernier nombre : flou de profondeur
    return camKeys({{voix::n03 - .5f, V(.35f, .1f, 0), 4.6f, 6, 10, -.02f}, {EDIT, V(.15f, 0, 0), 4.0f, 3, -4, -.02f}}, t, .002f); }
  void plan(int k, F t, Layer &l) override {
    auto s = std::make_unique<Galet>(); s->zc = k == 0 ? mix(1.3f, 0.f, eio(seg01(t, voix::n02 + .3f, voix::n02 + 1.4f))) : 0.f; studio(*s);
    if (k == 1) l.an.push_back({"anneau", V(.55f, .42f, 0)});      // point montré par l'étiquette « anneau »
    l.s = std::move(s); }
  CarteFin fin() override {      // deux moitiés du sujet, et sa lame mince : distance au bord, couleur, épaisseur optique
    CarteFin c; for (int k = 0; k < 2; k++) { auto g = std::make_unique<Galet>(); if (k) g->zmin = .03f; else g->zc = -.03f; c.moitie[k] = std::move(g); } c.ecart = 2.3f; c.haut = .6f; c.zoom = .72f; c.dy = 0;
    c.tranche = [](V q, V &col, F &th) -> F { static Galet g; F s = Galet::noyau(q); if (s < 0) { Mat m; g.matiere(q, SdfScene::COUPE, V(0, 0, 1), m); col = m.alb; th = .8f; } return s; };
    return c; }
};
Film *creerFilm() { return new MonFilm; }
