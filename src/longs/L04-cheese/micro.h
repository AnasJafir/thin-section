// Plans 1, 2, 4, 5, 6 et 18 : l'intérieur du lait, puis de la pâte. Tailles très agrandies, proportions simplifiées.
#pragma once
#include "commun.h"

// ── plan 1 : dans une goutte de lait. Grosses gouttes de gras, amas de caséine bien plus petits, lactose.
struct Lait : Base {
  V heroG = V(0), heroC = V(0), heroL = V(0);
  struct G { V c; F r; }; static std::vector<G> &gras() { static std::vector<G> L; if (L.empty()) { L = {{V(-1.9f, .35f, 0), 1.15f}, {V(2.35f, -.55f, -.7f), .95f}}; for (int i = 0; i < 900 && L.size() < 30; i++) { V c = alea(i, 21) * V(9.f, 5.f, 5.f) - V(0, 0, 3.2f); F r = .30f + .75f * powf(h1(i, 4, 21), 2.f); bool ok = c.z < 1.2f; for (auto &g : L) if (len(g.c - c) < g.r + r + .25f) ok = false; if (ok) L.push_back({c, r}); } } return L; }
  void setup(F t, F lac, F blanc) {
    T = t; formes(); B.P.clear(); int i = 0; for (auto &g : gras()) { V c = g.c + flotte(i, t * .25f, .22f); if (i == 0) heroG = c + V(.1f, .3f, g.r * .9f); boule(c, g.r, M_GRAS); i++; }
    F bh = 9; for (int k = 0; k < 2100; k++) { V c = alea(k, 22) * V(8.5f, 5.f, 4.6f) - V(0, 0, 2.6f) + flotte(k + 50, t * .5f, .25f); F r = .055f + .045f * h1(k, 4, 22); bool ok = c.z < 2.2f; int j = 0; for (auto &g : gras()) { if (j++ > 30) break; F d = len(c - g.c); if (d < g.r + r + .28f) { ok = false; break; } } if (!ok) continue; boule(c, r, M_CAS, 1); F q = len(c - V(.25f, .75f, 1.2f)); if (q < bh) bh = q, heroC = c; }
    bh = 9; if (lac > .01f) for (int k = 0; k < 420; k++) { V c = alea(k, 23) * V(7.f, 4.f, 3.6f) - V(0, 0, 1.6f) + flotte(k + 900, t * .6f, .3f); F e = sst(h1(k, 7, 23) * .6f, h1(k, 7, 23) * .6f + .4f, lac); bool ok = c.z < 1.9f; for (int j = 0; j < 14; j++) if (len(c - gras()[j].c) < gras()[j].r + .32f) ok = false; if (!ok || e <= 0) continue; lactose(c, .085f * e, k, t, .5f); F q = len(c - V(.5f, -.55f, 1.3f)); if (q < bh) bh = q, heroL = c; }
    brume(mix(V(.030f, .060f, .115f), V(.62f, .64f, .66f), blanc), mix(.055f, .15f, blanc), 22); if (!LITE) B.build(); }
};

// un amas de caséine : petites boules serrées ; les poils sont des tiges fines, courbées, qui ondulent
inline void dessineMicelle(Base &S, V c, F r, F t, int id, int nb, int np, const std::function<F(int, V)> &reste, F rotation = 0, F longueur = 1) {
  for (int i = 0; i < nb; i++) { V d = rotY(fib(i, nb), rotation); F e = .80f + .13f * h1(i, id, 31); S.boule(c + d * (r * e), r * (.17f + .07f * h1(i, id, 32)), M_CAS, .6f); } S.boule(c, r * .84f, M_CAS, .3f);
  for (int i = 0; i < np; i++) { V d = norm(fib(i, np) + alea(i, 33 + id) * .10f); d = rotY(d, rotation); F k = reste(i, d); if (k <= .02f) continue; V a = c + d * (r * .93f), u, w; basis(d, u, w); F L = r * .52f * k * longueur * (.8f + .4f * h1(i, id, 35)); F p1 = 1.1f * vnoise(V(t * .9f, i * 1.7f, id)), p2 = 1.1f * vnoise(V(t * .9f, i * 2.3f, id + 40)); for (int j = 0; j < 4; j++) { F q = (j + 1) / 4.f; V b = c + d * (r * .93f + L * q) + (u * p1 + w * p2) * (L * .42f * q * q); S.tube(a, b, r * (.017f - .0022f * j), M_POIL); a = b; } } }

// ── plan 2 : les poils tiennent les amas à distance
struct Poilus : Base {
  V heroP = V(0), ca = V(0);
  void setup(F t, F choc) {      // choc : le temps de la rencontre ; deux amas s'approchent, les poils se touchent, ils repartent
    T = t; formes(); B.P.clear(); auto tout = [](int, V) { return 1.f; }; F u = t - choc, ap = expf(-u * u / 1.6f); F d = 1.95f - .52f * ap + .5f * sst(1.2f, 5.f, u);
    ca = V(-d, .0f, 0) + flotte(1, t * .3f, .08f); V cb = V(d, .1f, -.1f) + flotte(2, t * .3f, .08f); dessineMicelle(*this, ca, 1.f, t, 1, 210, 460, tout, .12f * t); dessineMicelle(*this, cb, .95f, t, 2, 210, 440, tout, -.10f * t);
    static const F A[][4] = {{-4.6f, 1.9f, -3.4f, .9f}, {4.9f, -1.7f, -3.0f, 1.f}, {.5f, 3.0f, -4.2f, .85f}, {-1.4f, -3.1f, -3.6f, .9f}, {6.4f, 2.6f, -6.f, 1.f}, {-7.2f, -1.6f, -6.f, 1.f}, {2.6f, -3.9f, -6.5f, .95f}}; int i = 3; for (auto &q : A) { dessineMicelle(*this, V(q[0], q[1], q[2]) + flotte(i, t * .3f, .3f), q[3], t, i, 120, 220, tout, .1f * t); i++; }
    heroP = ca + norm(V(.25f, .93f, .35f)) * 1.30f; brume(V(.030f, .060f, .115f), .060f, 22); if (!LITE) B.build(); }
};

// ── plan 4 : les bactéries du levain mangent le lactose et rendent de l'acide lactique
struct Levain : Base {
  V heroB = V(0), heroA = V(0), heroL = V(0);
  void setup(F t, F t0, F acideT) {
    T = t; formes(); B.P.clear(); static const F C[][5] = {{-1.5f, .35f, 0, .5f, 3}, {1.7f, -.35f, -.6f, -.4f, 2}, {.3f, 1.7f, -2.2f, .2f, 4}, {-3.6f, -1.3f, -2.4f, .9f, 2}, {4.1f, 1.4f, -2.8f, -.8f, 3}, {-.6f, -2.0f, -2.6f, .1f, 3}, {-5.2f, 1.7f, -4.6f, .3f, 3}, {3.2f, -2.6f, -4.f, .5f, 4}, {6.6f, -.8f, -5.2f, 1.2f, 2}}; std::vector<V> cel; int i = 0;
    for (auto &q : C) { V o = V(q[0], q[1], q[2]) + flotte(i, t * .35f, .25f); F a = q[3] + .3f * vnoise(V(t * .25f, i * 3.f, 5)); V d(cosf(a), sinf(a), .25f * sinf(i * 2.f)); d = norm(d); int n = q[4]; for (int k = 0; k < n; k++) { V c = o + d * ((k - (n - 1) / 2.f) * .86f) + V(0, .08f * sinf(k * 2.1f + i), 0); Prim &p = boule(c, .5f, M_BACT); p.seed = i * 10 + k; cel.push_back(c); if (i == 0 && k == 1) heroB = c + V(0, .2f, .45f); } i++; }
    F bl = 9, ba = 9; for (int k = 0; k < 300; k++) {      // le lactose arrive, entre dans une bactérie ; l'acide en sort
      const V &c = cel[(k * 7) % cel.size()]; F per = 3.2f + 1.6f * h1(k, 1, 41), ph = (t - t0 + 9) / per + h1(k, 2, 41); int cy = (int)floorf(ph); F u = ph - cy; int id = k + 311 * cy; V d = norm(alea(id, 42) + V(0, 0, .25f)); F R = .44f + 2.3f * (1 - u); V p = c + d * R + flotte(id, t * .7f, .25f) * (1 - u); F s = sst(0, .12f, u) * sst(1.f, .93f, u); if (p.z < 2.4f) { lactose(p, .105f * s, id, t, .5f); F q = len(p - V(-.2f, 1.1f, .9f)); if (q < bl && s > .9f) bl = q, heroL = p; }
      F te = (t - t0) - acideT; if (te < 0) continue; ph = te / per + h1(k, 3, 41) - 1 + .25f * min(te, 3.f); cy = (int)floorf(ph); if (cy < 0) continue; u = ph - cy; id = k + 311 * cy + 5000; d = norm(alea(id, 43) + V(0, 0, .2f)); p = c + d * (.46f + 2.8f * eout(u)) + flotte(id, t * .7f, .3f) * u; s = sst(0, .08f, u) * sst(1.f, .8f, u); if (p.z < 2.6f) { acide(p, .105f * s, id); F q = len(p - V(1.2f, .9f, .8f)); if (q < ba && s > .9f) ba = q, heroA = p; } }
    F ac = sst(acideT, acideT + 9.f, t - t0); if (ac > 0) for (int k = 0; k < 260; k++) { V p = alea(k, 44) * V(7.f, 4.f, 4.f) - V(0, 0, 2.6f) + flotte(k, t * .5f, .4f); F s = sst(h1(k, 5, 44) * .8f, h1(k, 5, 44) * .8f + .2f, ac); if (s <= 0 || p.z > 1.8f) continue; bool ok = true; for (auto &c : cel) if (len(c - p) < .62f) ok = false; if (ok) acide(p, .09f * s, k); }
    brume(mix(V(.030f, .060f, .115f), V(.12f, .055f, .050f), .55f * ac), .060f, 22); if (!LITE) B.build(); }
};

// ── plan 5 : la présure coupe les poils ; les amas nus se collent
struct Ciseaux : Base {
  V heroE = V(0), heroP = V(0), heroN = V(0); static const int NP = 460, NE = 7;
  static V trajet(int m, int e, F u) { F a = TAU * h1(e, m, 51) + (e & 1 ? 1 : -1) * (6.2f * u), y = -.92f + 1.84f * fr(h1(e, m, 52) * .35f + (F)e / NE + .62f * u); if (m == 0 && e == 0) { a = 1.35f - 5.5f * u; y = .30f + .55f * sinf(u * 5.f); } F r = sqrtf(max(0.f, 1 - y * y)); return V(r * sinf(a), y, r * cosf(a)); }
  static std::vector<F> &coupeT(int m) { static std::vector<F> C[3]; auto &c = C[m]; if (c.empty()) { c.assign(NP, 9); for (int i = 0; i < NP; i++) { V d = norm(fib(i, NP) + alea(i, 34 + m) * .10f); for (int k = 0; k <= 120 && c[i] > 1; k++) for (int e = 0; e < NE; e++) if (dot(trajet(m, e, k / 120.f), d) > .93f) { c[i] = k / 120.f; break; } if (c[i] > 1) c[i] = .80f + .2f * h1(i, m, 53); } } return c; }
  void setup(F t, F e0, F c0, F c1, F s0) {      // e0 : arrivée des enzymes ; c0..c1 : la coupe ; s0 : les amas se collent
    T = t; formes(); B.P.clear(); F u = seg01(t, c0, c1), ar = eout(seg01(t, e0, e0 + 1.6f)), de = R01(t, c1 - .6f, c1 + 1.4f), co = eio(seg01(t, s0, s0 + 3.2f));
    static const V P0[3] = {V(-.2f, .1f, 0), V(3.55f, .9f, -1.4f), V(-3.5f, -1.0f, -1.5f)}, P1[3] = {V(-.15f, .05f, 0), V(1.52f, .62f, -.25f), V(-1.72f, -.62f, -.30f)}; static const F R[3] = {1.f, .95f, .92f};
    for (int m = 0; m < 3; m++) { V c = mix(P0[m], P1[m], co) + flotte(m, t * .35f, .10f * (1 - .8f * co)); auto &ct = coupeT(m); F v = m ? clampf(u * 1.15f - .04f * m) : u;
      dessineMicelle(*this, c, R[m], t, m + 1, 210, NP, [&](int i, V d) { return v < ct[i] ? 1.f : .07f; });
      for (int i = 0; i < NP; i++) { F a = (v - ct[i]) * (c1 - c0) + max(0.f, t - c1); if (v < ct[i] || a > 3.4f) continue; V d = norm(fib(i, NP) + alea(i, 34 + m) * .10f), q = norm(d + alea(i, 55) * .5f); V o = c + d * (R[m] * 1.0f) + q * (.62f * a) + flotte(i, t * .6f, .3f) * min(a, 1.f); V ax = norm(d + alea(i, 56) * a); F k = sst(3.4f, 1.8f, a), L = R[m] * .46f * (.8f + .4f * h1(i, m + 1, 35)), g = R[m] * .015f * k; V x, y; basis(ax, x, y); V pr = o; for (int j = 0; j < 3; j++) { F s = (j + 1) / 3.f; V b = o + ax * (L * s) + x * (L * .35f * s * s); tube(pr, b, g, M_POIL); pr = b; } if (m == 0 && i % 9 == 0 && a > .3f && a < 1.2f && dot(d, norm(V(.5f, .6f, .6f))) > .6f) heroP = o + ax * (L * .5f); }
      for (int e = 0; e < NE; e++) { V d = trajet(m, e, v), loin = norm(d + V(0, .9f, .3f)) * 4.5f; V q = c + d * (R[m] * 1.24f) + loin * (1 - ar) + loin * (.9f * de); F r = .17f * (1 + .10f * sinf(t * 9 + e * 2)); enzyme(q, r, -d); if (m == 0 && e == 0) heroE = q; } }
    static const F A[][4] = {{-5.2f, 2.5f, -5.f, .9f}, {5.6f, -2.2f, -4.6f, 1.f}, {.9f, 3.5f, -5.4f, .9f}, {1.2f, -3.4f, -4.8f, .95f}, {-6.8f, -2.8f, -7.f, 1.f}}; int i = 5; for (auto &q : A) { dessineMicelle(*this, V(q[0], q[1], q[2]) * mix(1.f, .80f, co) + flotte(i, t * .3f, .3f), q[3], t, i, 110, 200, [&](int j, V) { return u > h1(j, i, 57) ? .07f : 1.f; }); i++; }
    heroN = V(.75f, .40f, .55f); brume(V(.030f, .060f, .115f), .055f, 22); if (!LITE) B.build(); }
};

// ── plans 6 et 18 : le filet de caséine. D'abord il se forme et enferme le gras et l'eau ; pendant l'affinage, les enzymes le défont.
struct Filet : Base {
  struct Noeud { V p, p0; F r, tri; int brin; }; struct G { V c; F r; }; static std::vector<Noeud> &noeuds() { static std::vector<Noeud> N; if (N.empty()) genere(N); return N; } static std::vector<G> &gras() { static std::vector<G> L; return L; }
  static void genere(std::vector<Noeud> &N) {
    auto &L = gras(); L = {{V(-1.55f, .55f, .1f), .78f}, {V(1.75f, -.35f, .0f), .92f}, {V(.15f, -1.75f, -.6f), .6f}, {V(.35f, 1.75f, -.7f), .62f}}; for (int i = 0; i < 3000 && L.size() < 26; i++) { V c = alea(i, 61) * V(7.6f, 4.4f, 3.f) - V(0, 0, 2.f); F r = .34f + .5f * h1(i, 4, 61); bool ok = c.z < .5f; for (auto &g : L) if (len(g.c - c) < g.r + r + .55f) ok = false; if (ok) L.push_back({c, r}); }
    std::vector<V> K; for (int i = 0; i < 9000 && K.size() < 230; i++) { V c = alea(i, 62) * V(8.2f, 4.9f, 3.2f) - V(0, 0, 1.9f); bool ok = c.z < 1.1f; for (auto &g : L) if (len(g.c - c) < g.r + .24f) ok = false; for (auto &k : K) if (len(k - c) < .92f) ok = false; if (ok) K.push_back(c); }
    int brin = 0; for (size_t i = 0; i < K.size(); i++) { std::vector<std::pair<F, int>> D; for (size_t j = 0; j < K.size(); j++) if (j != i) D.push_back({len(K[i] - K[j]), (int)j}); std::sort(D.begin(), D.end()); for (int k = 0; k < 4; k++) { int j = D[k].second; if (j < (int)i && k < 3) { bool deja = false; std::vector<std::pair<F, int>> E; for (size_t q = 0; q < K.size(); q++) if ((int)q != j) E.push_back({len(K[j] - K[q]), (int)q}); std::sort(E.begin(), E.end()); for (int q = 0; q < 4; q++) if (E[q].second == (int)i) deja = true; if (deja) continue; }
          V a = K[i], b = K[j]; F l = len(b - a); int n = max(2, (int)(l / .145f)); V co = alea(brin, 63) * .22f; for (int s = 0; s < n; s++) { F u = (s + .5f) / n; V p = mix(a, b, u) + co * (4 * u * (1 - u)); for (auto &g : L) { V d = p - g.c; F q = len(d); if (q < g.r + .15f) p = g.c + d * ((g.r + .15f) / max(q, .01f)); } int fo = 1 + (h1(brin, 5, 63) < .55f); for (int f = 0; f < fo; f++) { int id = N.size(); Noeud w; w.p = p + alea(id, 64) * (f ? .13f : .035f); w.r = .088f + .045f * h1(id, 4, 64); w.p0 = w.p + alea(id, 65) * 1.5f; for (auto &g : L) { V d = w.p0 - g.c; F q = len(d); if (q < g.r + .2f) w.p0 = g.c + d * ((g.r + .2f) / max(q, .01f)); } w.tri = h1(id, 6, 64); w.brin = brin; N.push_back(w); } } brin++; } } }
  V heroF = V(0), heroG = V(0), heroE = V(0), heroS = V(0), heroW = V(0); static const int NE = 16;
  static V vol(int e, F t) { V p = V(-5.5f + 11.f * h1(e, 1, 66), -2.8f + 5.6f * h1(e, 2, 66), .55f - 2.2f * h1(e, 3, 66)); if (e == 0) p = V(-.1f, .25f, .75f); if (e == 1) p = V(1.1f, 1.2f, .5f); return p + V(vnoise(V(t * .16f, e * 3.f, 1)), vnoise(V(t * .16f, e * 5.f, 2)), .4f * vnoise(V(t * .16f, e * 7.f, 3))) * 2.3f; }
  void formation(F t, F f0, F f1, F eau) {
    T = t; formes(); B.P.clear(); auto &N = noeuds(); int i = 0; F best = 9; for (auto &n : N) { F ce = len(n.p * V(.12f, .2f, .15f)), a = f0 + (f1 - f0) * clampf(.62f * ce + .25f * n.tri), u = eio(seg01(t, a, a + 1.5f)); V c = mix(n.p0 + flotte(i, t * .5f, .35f), n.p, u) + flotte(i, t * .5f, .02f); boule(c, n.r, M_CAS, .7f); if (i % 3 == 0) { F q = len(c - V(.0f, .35f, .75f)); if (q < best) best = q, heroF = c; } i++; }
    i = 0; for (auto &g : gras()) { V c = g.c + flotte(i, t * .3f, .12f * (1 - R01(t, f0, f1))); boule(c, g.r, M_GRAS); if (i == 1) heroG = c + V(.1f, .25f, g.r * .85f); i++; }
    if (eau > .01f) { best = 9; for (int k = 0; k < 520; k++) { V c = alea(k, 67) * V(6.5f, 3.8f, 2.6f) - V(0, 0, 1.2f) + flotte(k, t * .6f, .16f); F s = sst(h1(k, 5, 67) * .6f, h1(k, 5, 67) * .6f + .4f, eau); bool ok = c.z < .95f; for (int j = 0; j < 16; j++) if (len(c - gras()[j].c) < gras()[j].r + .14f) ok = false; if (!ok || s <= 0) continue; boule(c, .060f * s, M_EAU); F q = len(c - V(-.1f, -.75f, .7f)); if (q < best) best = q, heroW = c; } }
    brume(V(.030f, .060f, .115f), .055f, 22); if (!LITE) B.build(); }
  static std::vector<F> &rupture() { static std::vector<F> R; if (R.empty()) { auto &N = noeuds(); R.assign(N.size(), 99); for (size_t i = 0; i < N.size(); i++) for (int k = 0; k <= 100 && R[i] > 90; k++) for (int e = 0; e < NE; e++) if (len(vol(e, k * .2f) - N[i].p) < .46f) { R[i] = k * .2f; break; } } return R; }
  void affinage(F t, F a0, F gg) {      // a0 : début ; gg : le gras se défait à son tour
    T = t; formes(); B.P.clear(); auto &N = noeuds(); auto &R = rupture(); F s = t - a0; int i = 0; F best = 9; heroS = V(.6f, .9f, .8f);
    for (auto &n : N) { F a = s - R[i]; V c = n.p + flotte(i, t * .4f, .02f); if (a < 0) { boule(c, n.r, M_CAS, .3f); if (i % 3 == 0) { F q = len(c - V(-.5f, -.55f, .7f)); if (q < best) best = q, heroF = c; } i++; continue; }
      bool gout = h1(i, 7, 68) < .30f; for (int k = 0; k < 3; k++) { V d = norm(alea(i * 3 + k, 69)); V p = c + d * (.10f * min(a * 2, 1.f) + .16f * min(a, 6.f)) + flotte(i * 3 + k, t * .5f, .25f) * min(a, 1.f); for (int j = 0; j < 14; j++) { auto &g = gras()[j]; V q = p - g.c; F l = len(q); if (l < g.r + .06f) p = g.c + q * ((g.r + .06f) / max(l, .01f)); } bool o = gout && k == 0; boule(p, n.r * mix(1.f, o ? .62f : .46f, sst(0, .4f, a)), o ? M_GOUT : M_CAS, o ? sst(.3f, 1.2f, a) : .3f); if (o && a > 1 && len(p - V(.6f, .9f, .8f)) < len(heroS - V(.6f, .9f, .8f)) + (heroS.z == .8f ? 9 : 0)) heroS = p; } i++; }
    i = 0; for (auto &g : gras()) { boule(g.c, g.r * (1 - .10f * gg), M_GRAS); if (gg > .01f) for (int k = 0; k < 16; k++) { F ph = s * .22f + h1(k, i, 70); int cy = (int)floorf(ph); F u = ph - cy; V d = norm(alea(k + 17 * i + 400 * cy, 74) + V(0, 0, .5f)); bool o = h1(k, i, 75) < .5f; boule(g.c + d * (g.r * .95f + .75f * u), (.055f + .03f * h1(k, i, 76)) * gg * sst(0, .1f, u) * sst(1.f, .7f, u), o ? M_GOUT : M_GRAS, .8f); } if (i == 1) heroG = g.c + V(.1f, .25f, g.r * .85f); i++; }
    for (int e = 0; e < NE; e++) { V p = vol(e, s), q = vol(e, s + .1f); enzyme(p, .20f * (1 + .08f * sinf(t * 8 + e)), norm(q - p + V(1e-4f, 0, 0))); if (e == 0) heroE = p; }
    brume(V(.105f, .070f, .028f), .060f, 22); if (!LITE) B.build(); }
};
