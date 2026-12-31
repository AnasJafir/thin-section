// Plans 17 (la cave), 19 (le fromage qui fond), 20 (les cristaux), 21 (les trous), et la carte de fin.
#pragma once
#include "commun.h"

// ── plan 17 : la cave. Des étagères en bois, des meules qui dorent avec le temps.
struct Cave : Base {
  F age = 0; static constexpr F PX = 1.95f, PY = 1.55f;
  Cave() { lo = V(-9.f, -3.6f, -2.4f); hi = V(9.f, 4.4f, 1.0f); pas = .85f; dn = .006f; }
  static F ray(F y) { return clampf(roundf((y - .1f) / PY), -2.f, 2.f); } static F col(F x) { return clampf(roundf(x / PX), -4.f, 4.f); }
  static F meules(V p, int &id, V &q) { F r = ray(p.y), c = col(p.x); F d = 9; for (int i = -1; i < 2; i += 2) { F cc = i < 0 ? c : clampf(c + (p.x > c * PX ? 1 : -1), -4.f, 4.f); int k = (int)(cc + 9) + 20 * (int)(r + 4); V o(cc * PX + .10f * (h1(k, 1, 121) - .5f), r * PY + .06f, -.55f + .14f * (h1(k, 2, 121) - .5f)); V w = p - o; F a = atan2f(w.z, w.x), e = cyl(w, .80f + .05f * (h1(k, 3, 121) - .5f) + .008f * vnoise(V(cosf(a) * 3, w.y * 5, sinf(a) * 3 + k)), .43f, .10f); if (e < d) d = e, id = k, q = w; } return d; }
  static F bois(V p) { F r = clampf(roundf((p.y + .53f) / PY + 0.f), -2.f, 3.f); F y = r * PY - .47f; F d = bte(p - V(0, y, -.55f), V(8.9f, .075f, 1.02f), .02f); F xm = clampf(roundf(p.x / 5.85f - .5f) + .5f, -1.5f, 1.5f) * 5.85f; return min(d, bte(p - V(xm, .4f, -.55f), V(.12f, 4.4f, 1.0f), .02f)); }
  static F mur(V p) { F r = floorf((p.y + 9) / .62f); V q(p.x / 1.15f + .5f * fmodf(r, 2.f) + .12f * h1((int)r, 3), (p.y + 9) / .62f, 0); F bx = min(fr(q.x), 1 - fr(q.x)) * 1.15f, by = min(fr(q.y), 1 - fr(q.y)) * .62f; return (p.z + 2.0f - .10f * sst(0, .09f, min(bx, by)) - .05f * fbm(p * 1.7f, 3)) * .8f; }
  F forme(V p) override { int i; V q; F m = p.z > -1.45f ? (p.z + 1.75f) * .8f : mur(p), b = min(bois(p), m); return p.z < -1.55f ? min(b, max(p.z * -1.f - 1.48f, .02f)) : min(b, meules(p, i, q)); }
  void matiere(V p, int face, V n, Mat &m) override { int id; V q; F w = meules(p, id, q), b = bois(p), u = mur(p); if (u < min(w, b)) { F g = fbm(p * 2.f, 4); m.alb = mix(hex(0x3E3832), hex(0x857A6C), clampf(.5f + g)) * .8f; m.rough = .9f; m.f0 = .015f; m.ras = .1f; m.nb = bumpN(n, p, 9, .25f, 3); return; } if (b < w) { F v = fbm(V(p.x * .7f, p.y * 3.f, p.z * 7.f), 4); m.alb = mix(hex(0x3F2714), hex(0x84562F), clampf(.45f + v)); m.rough = .6f; m.f0 = .03f; m.nb = bumpN(n, V(p.x * .3f, p.y * 2, p.z * 3), 8, .06f, 2); return; }
    F a = clampf(age * 1.15f + .22f * (h1(id, 5, 121) - .5f)), g = fbm(q * 3.f + V(id), 4); V j = mix(hex(0xF0D08A), hex(0xFCE8B4), .5f + g), v = mix(hex(0x8F6232), hex(0xC49A5C), clampf(.5f + .9f * g)); v = mix(v, hex(0xC9BFA8), .45f * sst(.0f, .42f, fbm(q * 11.f + V(id + 4), 3)) * sst(.4f, 1.f, a)); m.kind = DIFF; m.alb = mix(j, v, sst(0, 1, a)); m.rough = mix(.34f, .72f, a); m.f0 = .032f; m.ras = .4f; m.nb = bumpN(n, q, mix(6.f, 15.f, a), .04f + .10f * a, 3); }
  void lampes() { L.clear(); lsum = 0; V T0(0, 0, -.5f); light(quad(V(-4.5f, 5.2f, 6.f), T0, 2.6f, 2.0f, V(1.f, .78f, .48f) * 52)); light(quad(V(6.5f, 3.0f, 6.5f), T0, 2.f, 3.f, V(.55f, .72f, 1.f) * 11)); light(quad(V(1.f, -1.5f, 9.f), T0, 3.f, 2.f, V(1.f, .85f, .66f) * 6)); amb = V(.075f, .062f, .050f); }
};

// ── plan 19 : une tranche de fromage affiné qui fond sur du pain
struct Fondue : Base {
  F fond = 0; Fondue() { lo = V(-2.f, -.95f, -1.5f); hi = V(2.f, 1.0f, 1.5f); pas = .72f; dn = .006f; }
  static Grid &G() { static Grid g; return g; } static void prepare() { if (!LITE && !G().nx) G().build(V(-1.9f, -.9f, -1.4f), V(1.9f, .9f, 1.4f), .014f, pain0); }
  static F pain(V p) { return LITE ? 1 : G()(p); }
  static F pain0(V p) { V q = p; F l = q.x * .92f; F d = bte(V(l, q.y + .25f, q.z), V(1.35f, .34f, 1.0f), .22f); d = min(d, smax(len(V((q.x) / 1.42f, 0, (q.z + .25f) / 1.12f)) * 1.12f - 1.12f, fabsf(q.y + .25f) - .34f, .16f)); return d + .012f * fbm(q * 4.f, 3); }
  F from(V p) const { F a = atan2f(p.z, p.x); F t = mix(.16f, .085f, fond); F dalle = bte(p - V(.02f, .20f, .06f), V(1.18f, .11f, .92f), .03f); F bas = .10f - (.18f + .50f * powf(.5f + .5f * vnoise(V(cosf(a) * 3.2f + 2, sinf(a) * 3.2f, 1)), 2.2f) + .14f * vnoise(V(cosf(a) * 7.f, sinf(a) * 7.f, 4))) * fond; F e = pain(p) - t - .03f * fbm(p * 2.f, 2); F co = smax(max(e, -.03f - pain(p)), bas - p.y, .10f); return mix(dalle, co, sst(0, .55f, fond)) * .8f; }
  F forme(V p) override { return min(pain(p), from(p)); }
  void matiere(V p, int face, V n, Mat &m) override { if (from(p) < pain(p)) { F g = fbm(p * 3.f, 3); m.kind = SSS; m.mfp = .07f; m.alb = mix(hex(0xF79A1C), hex(0xFFC04A), .5f + g); m.rough = mix(.38f, .10f, fond); m.f0 = .045f; F id, w = worley(p * 5.f, id); if (id < .16f && n.y > .5f) m.alb = mix(m.alb, hex(0xB5651B), .8f * fond * sst(.0f, .35f, w)); m.nb = bumpN(n, p, 3.5f, .05f + .06f * fond, 2); return; }
    F cr = sst(-.16f, .02f, max(fabsf(p.y + .25f) - .34f, -9.f)) ; F bord = sst(.75f, 1.f, max(fabsf(p.x) / 1.42f, fabsf(p.z + .1f) / 1.1f)); F g = fbm(p * 6.f, 3), id, w = worley(p * V(7, 9, 7), id); bool mie = n.y > .6f; m.alb = mie ? mix(hex(0xE5C08A), hex(0xF7E2B8), .5f + g) * (1 - .35f * sst(.2f, 0, w) * (id < .5f)) : mix(hex(0x8A4E1E), hex(0xC98A44), .5f + g); (void)cr; (void)bord; m.rough = .75f; m.f0 = .025f; m.nb = bumpN(n, p, 11, .22f, 3); }
};

// ── plan 20 : la cassure d'un vieux fromage, et ses cristaux de tyrosine
struct Cristaux : Base {
  V heroX = V(0); Cristaux() { lo = V(-6.f, -4.f, -1.6f); hi = V(6.f, 4.f, .9f); pas = .62f; dn = .012f; }
  static F creux(V p) { static const V C[] = {V(.55f, .25f, .25f), V(-1.75f, -.75f, .2f), V(2.45f, -1.0f, .15f), V(-1.0f, 1.55f, .15f), V(3.6f, 1.5f, .1f), V(-3.7f, .8f, .15f)}; static const F R[] = {.62f, .42f, .46f, .36f, .4f, .42f}; F d = 9; for (int i = 0; i < 6; i++) d = min(d, len(p - C[i]) - R[i]); return d; }
  static F mur(V p) { V w = p + V(vnoise(p * .9f), vnoise(p * .9f + V(5)), 0) * .5f; F id, k = worley(V(w.x * .62f, w.y * .9f, .4f), id); return p.z + .15f + .42f * fbm(w * .75f, 4) + .22f * (id - .5f) * sst(0, .15f, k) - .05f * sst(.0f, .12f, k); }
  static Grid &G() { static Grid g; return g; } static void prepare() { if (!LITE && !G().nx) G().build(V(-6.1f, -4.1f, -1.7f), V(6.1f, 4.1f, 1.f), .035f, [](V p) { return smax(mur(p), -creux(p), .08f); }); }
  F forme(V p) override { return LITE ? 1 : G()(p); }
  void matiere(V p, int face, V n, Mat &m) override { F r; V a = pate(p * .34f, 1, r); m.kind = SSS; m.mfp = .10f; m.alb = a * mix(.80f, 1.05f, sst(-.8f, .3f, p.z)); m.rough = .42f; m.f0 = .04f; m.nb = bumpN(n, p, 5.5f, .20f, 4); }
  void setup(F t, F c0) { T = t; formes(); B.P.clear(); static const F C[][5] = {{.55f, .25f, -.12f, .62f, 150}, {-1.75f, -.75f, -.10f, .40f, 50}, {2.45f, -1.0f, -.15f, .44f, 55}, {-1.0f, 1.55f, -.12f, .33f, 40}, {3.6f, 1.5f, -.2f, .38f, 45}, {-3.7f, .8f, -.15f, .40f, 45}}; int j = 0; for (auto &q : C) { F g = eout(seg01(t, c0 + .35f * j, c0 + 2.6f + .35f * j)); V c(q[0], q[1], q[2]); int n = q[4]; for (int i = 0; i < n; i++) { V d = norm(fib(i, n) + alea(i, 131 + j) * .35f + V(0, 0, .35f)); F L = q[3] * (.55f + .45f * h1(i, j, 132)) * g; if (L < .02f) continue; F s = q[3] * .036f * (.6f + .8f * h1(i, j, 133)) * sqrtf(g); tube(c + d * (.06f * q[3]), c + d * L, s, M_CRIST); } boule(c, q[3] * .20f * g, M_CRIST); j++; } heroX = V(.55f, .25f, .35f); if (!LITE) B.build(); }
};

// ── plan 21 : le fromage à trous. Un brin de foin, le gaz qui s'y rassemble, le trou qui grandit.
struct Trous : Base {
  struct O { V c; F r, k; }; std::vector<O> oe; F sep = 0; V heroF = V(0), heroG = V(0), heroH = V(0), heroR = V(0);
  Trous() { lo = V(-6.2f, -2.1f, -2.6f); hi = V(6.2f, 2.1f, .02f); zc = 0; pas = .85f; dn = .006f; }
  static constexpr F LX = 2.75f, LY = 1.55f, LZ = 2.4f; F X(int s) const { return s ? mix(9.f, 3.05f, sep) : mix(0.f, -3.05f, sep); }
  F bloc(V p, int s) const { return bte(p - V(X(s), 0, -LZ / 2 + .5f), V(LX, LY, LZ / 2 + .5f), .16f); }
  F forme(V p) override { F a = bloc(p, 0), b = sep > 0 ? bloc(p, 1) : 9, d = min(a, b); if (d > .1f) return d; F o = 9; for (auto &q : oe) if (q.r > .01f) o = min(o, len(p - q.c) - q.r); return smax(d, -o, .03f); }
  void matiere(V p, int face, V n, Mat &m) override { F d = min(bloc(p, 0), sep > 0 ? bloc(p, 1) : 9.f); F o = 9; for (auto &q : oe) if (q.r > .01f) o = min(o, len(p - q.c) - q.r); F r, g = fbm(p * 1.8f, 3); V c = mix(hex(0xF8C75C), hex(0xFFE29A), .5f + g); c = mix(c, c * V(.96f, .90f, .74f), .5f + .5f * fbm(p * 6.f, 2)); m.kind = SSS; m.mfp = .07f; m.alb = c; m.f0 = .042f; m.rough = .32f; if (o < .02f && face != COUPE) { m.rough = .12f; m.alb = c * V(1.f, .95f, .82f); m.nb = bumpN(n, p, 3, .03f, 2); return; } if (d > -.07f && face != COUPE) { m.alb = mix(hex(0xB4803A), hex(0xDDB66A), .5f + g); m.rough = .55f; m.nb = bumpN(n, p, 9, .08f, 2); return; } if (d > -.10f) m.alb = mix(m.alb, hex(0xC99A4C), sst(-.10f, -.02f, d)); (void)r; m.nb = bumpN(n, p, 9, .035f, 2); }
  void brin(V c, F L, F a, F r) { V d(cosf(a), sinf(a), .15f); d = norm(d); V u, w; basis(d, u, w); V p = c - d * (L / 2); for (int i = 0; i < 6; i++) { F s = (i + 1) / 6.f; V q = c + d * (L * (s - .5f)) + V(0, .10f * L * sinf(s * PI), 0); Prim pr; tube(p, q, r * (1 - .45f * s), M_FOIN); p = q; } }
  V heroB = V(0); void setup(F t, F b0, F g0, F f0, F f1, F k0) {      // g0 : le gaz ; f0..f1 : le trou grandit ; k0 : la comparaison
    T = t; formes(); B.P.clear(); oe.clear(); F gr = eio(seg01(t, f0, f1)); V H(.35f, .15f, -.10f); static const F E[][3] = {{-1.75f, .75f, .42f}, {1.85f, -.75f, .50f}, {-.95f, -.95f, .36f}, {1.75f, .95f, .30f}, {-2.15f, -.55f, .28f}, {.75f, -1.15f, .24f}, {-.55f, 1.05f, .30f}, {2.4f, .25f, .22f}}; F X0 = X(0);
    F rh = .055f + .67f * gr; oe.push_back({H + V(X0, 0, 0), rh, 1}); for (int i = 0; i < 8; i++) { F u = eio(seg01(t, f0 + .5f + .28f * i, f1 + .9f + .2f * i)); oe.push_back({V(X0 + E[i][0], E[i][1], -.06f - .1f * h1(i, 1, 141)), .03f + E[i][2] * u, 1}); }
    if (sep > 0) { oe.push_back({V(X(1) - .55f, .35f, -.08f), .40f, 1}); oe.push_back({V(X(1) + 1.35f, -.65f, -.05f), .30f, 1}); }
    F ap = R01(t, f0 - 2.f, f0 - 1.2f); if (ap > 0 && sep < .5f) { brin(H + V(X0, -.80f * rh + .02f, -.16f * gr + .10f), .46f * ap, .35f, .034f * ap); for (int i = 0; i < 8; i++) brin(V(X0 + E[i][0], E[i][1] - .7f * oe[i + 1].r, .0f), .22f * ap, i * 1.3f, .018f * ap); } heroF = H + V(X0, -.80f * rh + .04f, .05f); heroH = H + V(X0 + .3f * gr, .2f * gr, 0); heroR = V(X0 - 1.75f, .75f, 0);
    F ga = R01(t, g0, g0 + 1.2f) * (1 - R01(t, k0 - .8f, k0)); if (ga > 0) for (int i = 0; i < 420; i++) { F per = 3.4f + 2.f * h1(i, 1, 142), ph = t / per + h1(i, 2, 142); int cy = (int)floorf(ph); F u = ph - cy; int id = i + 431 * cy; V p((h1(id, 3, 142) - .5f) * 5.1f, (h1(id, 4, 142) - .5f) * 2.8f, .012f); F bd = 9; V bc = H; for (size_t k = 0; k < 9 && k < oe.size(); k++) { V c = oe[k].c - V(X0, 0, 0); F q = len(V(p.x - c.x, p.y - c.y, 0)); if (q < bd) bd = q, bc = c; } F tir = eio(u) * ap; V q = mix(p, V(bc.x, bc.y, .012f), tir * .80f); bool dans = false; for (auto &o : oe) if (len(q + V(X0, 0, 0) - o.c) < o.r) dans = true; if (dans) continue; F s = (.014f + .018f * h1(id, 5, 142)) * sst(0, .15f, u) * sst(1.f, .85f, u) * ga; boule(q + V(X0, 0, 0), s, M_GAZ, .8f); if (i == 7) heroG = q + V(X0, 0, 0); }
    F ba = R01(t, b0, b0 + .8f) * (1 - R01(t, k0 - 1.f, k0 - .2f)); if (ba > 0) for (int i = 0; i < 260; i++) { V p((h1(i, 1, 143) - .5f) * 5.1f, (h1(i, 2, 143) - .5f) * 2.8f, .006f); bool dans = false; for (auto &o : oe) if (len(p + V(X0, 0, 0) - o.c) < o.r + .06f) dans = true; if (dans) continue; F s = .021f * sst(h1(i, 3, 143) * .6f, h1(i, 3, 143) * .6f + .4f, ba), a = TAU * h1(i, 4, 143); V d(cosf(a), sinf(a), 0); for (int j = 0; j < 3; j++) boule(p + V(X0, 0, 0) + d * (s * 1.3f * (j - 1)), s, M_BACT); if (i == 3) heroB = p + V(X0, 0, 0); }      // les bactéries de la pâte, très agrandies
    if (!LITE) B.build(); }
};

// ── carte de fin : un petit fromage en deux moitiés, et sa lame mince (le filet de protéines et ses gouttes de gras)
struct Tomme : SdfScene {
  Tomme() { lo = V(-1.3f, -.75f, -1.3f); hi = V(1.3f, .75f, 1.3f); }
  static F roue(V q) { F a = atan2f(q.z, q.x); return cyl(q, 1.12f + .008f * vnoise(V(cosf(a) * 3, q.y * 4, sinf(a) * 3)), .56f, .13f) + .006f * fbm(q * 6.f, 2); }
  F forme(V p) override { return roue(p); }
  void matiere(V p, int face, V n, Mat &m) override { F e = roue(p); if (e > -.03f) { F g = fbm(p * 3.f, 4); m.alb = mix(hex(0xA87838), hex(0xD9B070), clampf(.5f + .7f * g)); m.rough = .62f; m.f0 = .03f; m.ras = .4f; m.nb = bumpN(n, p, 14, .10f, 2); return; } F r; m.kind = SSS; m.mfp = .035f; V a = pate(p * .8f, .7f, r); m.alb = mix(a, a * V(.86f, .72f, .52f), sst(-.11f, -.03f, e)); m.rough = .36f; m.nb = bumpN(n, p, 10, .05f, 3); }
  static F lame(V q, V &col, F &th) { F e = roue(V(q.x, q.y, 0)); if (e < 0) { V w = V(q.x, q.y, .3f) + V(vnoise(q * 2.2f), vnoise(q * 2.2f + V(5)), 0) * .08f; F i1, i2; F a = worley(w * 5.2f, i1), b = worley(w * 12.f + V(9), i2); F g1 = i1 < .8f ? sst(.10f, .22f, a) : 0, g2 = i2 < .55f ? sst(.14f, .26f, b) : 0, g = max(g1, g2); V prot = mix(hex(0xC9527F), hex(0xE58FB0), .5f + fbm(w * 9.f, 3)); col = mix(prot, hex(0xFFE9A6), g); th = mix(.85f, .22f, g); if (e > -.035f) col = hex(0x8A3A3A), th = .95f; } return e; }
};
