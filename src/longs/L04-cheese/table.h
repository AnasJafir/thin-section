// Plans 0, 12 et 22 : la table. Une meule d'un kilo et sa part, un verre de lait, dix bouteilles d'un kilo de lait. 1 unité = 10 cm, tout est à l'échelle.
#pragma once
#include "commun.h"
struct Table : Base {
  F ecart = 0, vis[10], niv[10], petit = 0, meuleK = 1, verreK = 1, age = .75f; V cm = V(1.05f, .34f, 0), cv = V(-.35f, 0, .62f);
  enum { VERRE = 3, FOND = 4 }; static constexpr F A0 = .42f, DEMI = .46f;      // axe et demi-angle de la part
  Table() { for (int i = 0; i < 10; i++) vis[i] = 0, niv[i] = 1; lo = V(-5.4f, -.32f, -1.9f); hi = V(3.2f, 2.75f, 2.1f); pas = .85f; }
  static V pb(int i) { return V(-4.45f + .98f * (i % 5) + (i / 5) * .30f, 0, .55f - 1.15f * (i / 5)); }
  static F Rb(F y) { static const F P[][2] = {{0, .39f}, {.08f, .42f}, {.9f, .42f}, {1.45f, .42f}, {1.68f, .385f}, {1.92f, .27f}, {2.10f, .205f}, {2.28f, .20f}, {2.36f, .235f}, {2.48f, .235f}}; if (y <= 0) return .39f; for (int i = 1; i < 10; i++) if (y <= P[i][0]) { F u = (y - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return mix(P[i - 1][1], P[i][1], u * u * (3 - 2 * u)); } return .235f; }
  static F bout(V q) { return smax(max((lxz(q) - Rb(q.y)) * .8f, q.y - 2.48f), .02f - q.y, .05f); }
  static F gob(V q) { return smax(max((lxz(q) - (.29f + .055f * q.y)) * .97f, q.y - 1.12f), .012f - q.y, .05f); }      // le gobelet
  F verres(V p) const {      // l'extérieur de tout ce qui est en verre
    F d = 9; if (verreK > .02f) { V q = p - cv; F r = lxz(q) - .5f; d = r > .3f ? r : gob(q / verreK) * verreK; } for (int i = 0; i < 10; i++) if (vis[i] > .01f) { V q = p - pb(i); F r = lxz(q) - .5f; if (r > .25f) { d = min(d, r); continue; } d = min(d, bout(q / vis[i]) * vis[i]); } return d; }
  F laits(V p) const { F d = 9; if (verreK > .02f) { V q = p - cv; F r = lxz(q) - .5f; q = q / verreK; d = r > .3f ? r : max(gob(q) + .030f, q.y - .92f) * verreK; } for (int i = 0; i < 10; i++) if (vis[i] > .01f && niv[i] > .01f) { V q = p - pb(i); F r = lxz(q) - .5f; if (r > .25f) { d = min(d, r); continue; } q = q / vis[i]; d = min(d, max(bout(q) + .034f, q.y - mix(.06f, 1.92f, niv[i])) * vis[i]); } return d; }
  F caps(V p) const { F d = 9; for (int i = 0; i < 10; i++) if (vis[i] > .01f) { V q = p - pb(i); if (lxz(q) > .7f) { d = min(d, lxz(q) - .4f); continue; } q = q / vis[i] - V(0, 2.49f, 0); d = min(d, cyl(q, .262f + .006f * sinf(atan2f(q.z, q.x) * 24) * sst(.02f, -.04f, q.y), .055f, .03f) * vis[i]); } return d; }
  static Grid &G() { static Grid g; return g; } static void prepare() { if (!LITE && !G().nx) G().build(V(-.84f, -.44f, -.84f), V(.84f, .44f, .84f), .0085f, roue0); }
  static F roue(V q) { return LITE ? 1 : G()(q); }
  static F roue0(V q) { F a = atan2f(q.z, q.x); return cyl(q, .74f + .006f * vnoise(V(cosf(a) * 3, q.y * 4, sinf(a) * 3)), .34f, .075f) + .004f * fbm(q * 7.f, 2); }
  static V n1() { return V(-sinf(A0 + DEMI), 0, cosf(A0 + DEMI)); } static V n2() { return V(sinf(A0 - DEMI), 0, -cosf(A0 - DEMI)); }
  V dep() const { return V(cosf(A0), 0, sinf(A0)) * ecart + V(.0f, 0, 0); }
  F meule(V p, bool &part) const { V q = (p - cm) / meuleK; F d0 = lxz(q) - 1.6f; if (d0 > .4f) { part = false; return d0; } F sec = max(dot(q, n1()), dot(q, n2())); F a = max(roue(q), -sec - .0015f); V r = q - dep(); F s2 = max(dot(r, n1()), dot(r, n2())); F b = smax(roue(r), s2 + .0015f, .012f); part = b < a; return min(a, b) * meuleK; }
  static F bois(V p) { return bte(p - V(-1.1f, -.15f, .08f), V(4.15f, .15f, 1.75f), .05f); }
  F forme(V p) override { bool k; F b = bois(p); if (p.x > .40f) return min(b, min(meule(p, k), p.x - .2f)); F g = min(laits(p), caps(p)); return p.x < .1f ? min(b, min(g, .28f - p.x)) : min(b, min(g, meule(p, k))); }      // à droite la meule, à gauche les verres
  void hit(const Ray &r, Hit &h) override { Base::hit(r, h); F t0 = 1e-3f, t1 = h.t; V a = lo, b = hi; a.y = 0; b.x = .22f; if (vis[0] < .01f && vis[9] < .01f) a.x = -.8f, b.y = 1.2f; for (int k = 0; k < 3; k++) { F iv = 1 / (fabsf(r.d[k]) > 1e-9f ? r.d[k] : 1e-9f), u = (a[k] - r.o[k]) * iv, v = (b[k] - r.o[k]) * iv; t0 = max(t0, min(u, v)); t1 = min(t1, max(u, v)); } if (t0 >= t1) return;
    F t = t0; auto bord = [&](V p) { V q = (p - cv) / max(verreK, .02f); return verreK > .02f && q.y > 1.09f && q.y < 1.15f && lxz(q) < .322f; };      // le gobelet est ouvert en haut
    auto quitte = [&]() { for (int i = 0; i < 60 && t < t1 && fabsf(verres(r.o + r.d * t)) < 1.8e-3f; i++) t += .0025f; return verres(r.o + r.d * t) < 0 ? -1.f : 1.f; };      // on s'écarte de la paroi avant de dire dedans ou dehors
    F sg = quitte(); for (int i = 0; i < 180 && t < t1; i++) { V p = r.o + r.d * t; F d = sg * verres(p); if (d < 8e-4f) { if (bord(p)) { sg = quitte(); continue; } h.t = t; h.obj = sg > 0 ? VERRE : FOND; F e = .003f; h.n = norm(V(verres(p + V(e, 0, 0)) - verres(p - V(e, 0, 0)), verres(p + V(0, e, 0)) - verres(p - V(0, e, 0)), verres(p + V(0, 0, e)) - verres(p - V(0, 0, e)))); if (sg < 0) h.n = -h.n; return; } t += max(d * .9f, .0015f); } }
  void shade(const Ray &r, Hit &h, Mat &m) override { if (h.obj == VERRE || h.obj == FOND) { m.kind = GEL; m.alb = hex(0xC9DDE4); F c = clampf(-dot(h.n, r.d)); m.tr = h.obj == VERRE ? .02f + .34f * powf(1 - c, 2.8f) : .06f; m.nb = h.n; return; } Base::shade(r, h, m); }
  void croute(V q, V n, Mat &m) const { F a = atan2f(q.z, q.x), g = fbm(q * 4.f, 4), t = sinf(q.y * 150) * sinf(a * 110); m.kind = DIFF; m.alb = mix(hex(0xA87838), hex(0xD9B070), clampf(.5f + .7f * g + .08f * t)); m.alb = mix(m.alb, hex(0xE6D6B4), .30f * sst(.05f, .4f, fbm(q * 14.f + V(4), 3))); m.rough = .62f; m.f0 = .03f; m.ras = .4f; m.nb = bumpN(n, q, 18, .10f, 2); }
  void matiere(V p, int face, V n, Mat &m) override {
    bool k; F b = bois(p), l = laits(p), w = meule(p, k), c = caps(p); m.f0 = .04f;
    if (c < min(b, min(l, w))) { m.alb = V(.62f, .60f, .55f); m.f0 = .5f; m.rough = .28f; return; }
    if (b < min(l, w)) { F v = fbm(V(p.x * .7f, p.y * 2.f + 3, p.z * 5.5f), 4), g = fbm(V(p.x * 3.f, 1, p.z * 46.f), 2); m.alb = mix(hex(0x4A2C17), hex(0x8E5D33), clampf(.45f + v + .35f * g)); F jo = fabsf(fr((p.z + 4) / .86f) - .5f); m.alb = m.alb * (1 - .55f * sst(.487f, .497f, jo)); m.rough = .48f; m.f0 = .035f; m.nb = bumpN(n, V(p.x * .3f, p.y, p.z * 3.f), 9, .05f, 2); return; }
    if (l < w) { m.kind = SSS; m.mfp = .05f; m.rough = .06f; m.f0 = .03f; bool tasse = verreK > .02f && lxz(p - cv) < .5f; m.alb = tasse ? V(.95f, .94f, .89f) : mix(V(.95f, .94f, .89f), hex(0xEBD67A), petit); if (petit > .5f && !tasse) m.mfp = .14f; return; }
    V q = (p - cm) / meuleK; if (k) q = q - dep(); F e = roue(q); if (e > -.022f) { croute(q, n, m); return; } F rel, r2; V al = pate(q * 1.0f + V(3), age, rel); pate(q + V(.006f, .006f, 0) + V(3), age, r2); m.kind = SSS; m.mfp = .03f; m.alb = mix(al, al * V(.86f, .72f, .52f), sst(-.075f, -.02f, e)); m.rough = .36f; m.f0 = .04f; m.nb = bumpN(n, q, 13, .05f, 3); }
};
