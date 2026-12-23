// La carie (No. 004), exemple complet : une mâchoire coupée, l'émail très agrandi, la carte de fin. Les instants suivent la voix du No. 004.
#pragma once
#include "jaw.h"
#include "micro.h"
JawData JD;
inline void jawLights(JawScene &S, int kind) {
  S.L.clear(); S.lsum = 0; V T(0, .3f, 0);
  if (kind == 0) { S.light(quad(V(-3.6f, 4.6f, 2.6f), T, 2.6f, 2.0f, V(1.f, .92f, .80f) * 19)); S.light(quad(V(4.6f, 2.8f, -2.8f), T, .8f, 3.4f, V(.72f, .86f, 1.f) * 15)); S.light(quad(V(1.4f, 3.4f, 6.f), T, 1.6f, 1.6f, V(1.f, .94f, .86f) * 3.f)); S.amb = V(.115f, .112f, .12f); }
  else { S.light(quad(V(-3.4f, 3.0f, 5.4f), T, 2.6f, 2.6f, V(1.f, .94f, .85f) * 14)); S.light(quad(V(4.4f, 3.2f, -1.6f), T, .9f, 3.4f, V(.72f, .86f, 1.f) * 13)); S.light(quad(V(3.8f, 0.4f, 5.f), T, 1.6f, 2.4f, V(1.f, .93f, .86f) * 3.2f)); S.amb = V(.10f, .10f, .115f); }
}
inline F beat(F t) { if (t < 51.15f) return 0; F u = fmodf(t - 51.2f + 6.2f, .62f); return max(expf(-u / .10f), .6f * expf(-fabsf(u - .22f) / .07f)); }
struct Carie : Film {
  void prepare() override { JD.build(); }
  std::vector<Coupe> coupes() override { return {{0, 0}, {3.35f, .36f}, {8.52f, .34f}, {39.70f, .36f}, {43.80f, .34f}, {54.20f, .36f}}; }
  Cam cam(int k, F t) override {
    V P(PX, JD.ytop + .02f, PZ);
    switch (k) {
      case 0: return camKeys({{0, P + V(.03f, 0, 0), 4.5f, 63, 12, -.172f}, {3.6f, P + V(.05f, -.04f, 0), 5.8f, 57, 24, -.165f}}, t, .0035f);
      case 1: return camKeys({{3.1f, V(0, -.12f, .1f), 9.4f, 13, 26, -.02f}, {4.4f, V(0, -.10f, .1f), 9.0f, 9, 15, -.02f}, {7.9f, V(0, -.06f, .1f), 8.2f, 5, 4, -.02f}, {8.75f, V(-.665f, .46f, PZ), .5f, 2, 0, 0}}, t, .003f);
      case 2: return camKeys({{8.2f, V(.3f, -1.6f, 0), 15.f, 12, -34, -.02f}, {12.7f, V(.2f, -1.2f, 0), 20.f, 21, -20, -.02f}, {13.5f, V(0, -.3f, -1.2f), 21.f, 33, -12, -.02f}, {17.9f, V(0, -.1f, -1.2f), 19.f, 29, -4, -.02f}, {18.8f, V(.2f, .2f, -.8f), 17.5f, 24, 2, -.02f}, {22.6f, V(.4f, .25f, -.8f), 13.5f, 20, 9, -.02f}, {24.0f, V(.2f, -.15f, -.5f), 13.f, 17, 8, -.02f}, {28.2f, V(.1f, -.3f, -.5f), 11.6f, 19, 2, -.02f}, {31.9f, V(0, -.3f, -.4f), 12.2f, 20, -3, -.02f}, {35.2f, V(0, -.3f, -.4f), 11.8f, 19, -6, -.02f}, {36.4f, V(.1f, -.5f, -.7f), 15.5f, 27, -4, -.02f}, {40.2f, V(.1f, -1.0f, -.7f), 13.5f, 30, 6, -.02f}}, t, .0035f);
      case 3: return camKeys({{39.4f, P + V(.02f, 0, 0), 4.5f, 68, -8, -.02f}, {44.f, P + V(.02f, -.03f, 0), 3.5f, 60, 10, -.02f}}, t, .0035f);
      case 4: return camKeys({{43.5f, V(PX + .06f, .36f, PZ), 6.2f, 5, 7, -.02f}, {49.1f, V(PX + .06f, .34f, PZ), 5.3f, 3, 1, -.02f}, {50.2f, V(-.03f, .06f, PZ), 6.6f, 3, 0, -.02f}, {54.4f, V(-.03f, .04f, PZ), 6.0f, 3, -4, -.02f}}, t, .003f);
      default: return camKeys({{53.8f, V(.1f, .2f, 0), 12.5f, 27, -36, -.02f}, {57.f, V(.02f, .3f, 0), 8.2f, 45, -10, -.03f}, {60.3f, P + V(.03f, 0, 0), 4.3f, 63, 12, -.06f}}, t, .0035f);
    }
  }
  void plan(int k, F t, Layer &l) override {
    V P(PX, JD.ytop, PZ);
    if (k == 2) {
      auto m = std::make_unique<MicroScene>(); m->setup(t); V T(0, -.5f, -1); m->light(quad(V(-8, 8.5f, 11), T, 6, 5, V(1.f, .92f, .82f) * 12)); m->light(quad(V(9, 5, -10), T, 3, 9, V(.70f, .84f, 1.f) * 10)); m->light(quad(V(10, 2, 8), T, 4, 8, V(.86f, .92f, 1.f) * 3.2f)); m->amb = V(.11f, .11f, .125f); l.bg = .9f;
      l.an.push_back({"rods", V(1.0f, -2.3f, .75f)}); l.an.push_back({"plaque", V(-1.15f, m->gelH(-1.15f, -1.6f), -1.6f)}); l.an.push_back({"smutans", m->bacHero}); l.an.push_back({"ca", m->ionHero[0]}); l.an.push_back({"po", m->ionHero[1]}); l.s = std::move(m);
      if (cam(2, t).focus > 9.9f) l.eps = 1.6e-3f; return; }
    auto m = std::make_unique<JawScene>(); JawScene &S = *m;
    if (k == 0) { S.D = {1, 1, 1, 0, 0}; jawLights(S, 0); sugarOn(S, 460, t, .2f, 3.6f, 21); }
    if (k == 1) { S.zc = mix(1.35f, PZ, eio(seg01(t, 4.4f, 5.5f))); if (t < 4.4f) S.zc = 9; S.tint = R01(t, 5.5f, 6.1f) * (1 - R01(t, 7.6f, 8.1f)); S.fine = true; jawLights(S, 1); l.an.push_back({"enamel", V(-.545f, .55f, PZ)}); }
    if (k == 3) { S.D.ws = R01(t, 40.0f, 41.3f); S.D.hole = t < 41.88f ? 0 : .55f * eout(seg01(t, 41.88f, 42.05f)) + .45f * R01(t, 42.05f, 43.2f); jawLights(S, 0); S.ivory = .62f; for (auto &q : S.L) q.e = q.e * .85f, q.pw *= .85f; S.lsum *= .85f; l.an.push_back({"white", V(PX + .11f, JD.ytop + .10f, PZ - .02f)}); l.an.push_back({"cavity", V(PX, JD.ytop, PZ - .03f)}); }
    if (k == 4) { S.zc = PZ; F q = R01(t, 44.4f, 48.9f); S.D = {1, 1, mix(.12f, 1.f, q), R01(t, 49.7f, 51.1f), 0}; S.D.pain = R01(t, 51.0f, 51.6f) * (.30f + .9f * beat(t)); jawLights(S, 1); l.an.push_back({"dentin", V(.47f, .12f, PZ)}); l.an.push_back({"pulp", V(.12f, .02f, PZ)}); }
    if (k == 5) { S.D = {1, 1, 1, 1, 0}; jawLights(S, 0); sugarOn(S, 460, t - 60.2917f, -.0f, .0f, 21); }
    S.prep(); l.s = std::move(m);
  }
  CarteFin fin() override {
    CarteFin c; JawScene *h0 = nullptr; for (int k = 0; k < 2; k++) { auto h = std::make_unique<JawScene>(); h->onlyTooth = true; h->D = {1, 1, 1, 1, 0}; h->fine = true; h->prep(); if (k) h->zmin = PZ + .035f; else h->zc = PZ - .035f, h0 = h.get(); c.moitie[k] = std::move(h); }
    c.tranche = [h0](V q, V &col, F &th) -> F { q.z = PZ; if (!(fabsf(q.x) < .8f && q.y > -1.7f && q.y < 1.2f)) return 1; F s = max(JD.tooth(q), -h0->hd(q)); if (s > .01f) return s; Mat m; V n; h0->section(q, m, n); col = m.alb; th = JD.dent(q) < 0 || JD.pulp(q) < 0 ? 1.f : .55f; return s; };
    return c;
  }
};
Film *creerFilm() { return new Carie; }
