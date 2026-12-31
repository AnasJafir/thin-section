// Une main droite vue de dos, doigts vers le haut (modèle en volumes simples, 1 unité = 1 cm). Le poignet est en bas, le pouce à gauche.
#pragma once
#include "outils.h"
enum { M_ONDE = 1, M_TUBE, M_CABLE, M_POINT, M_TIC, M_TICB, M_GAZB };
struct Main : Base {
  struct Doigt { V a[4]; F r[4]; };
  static const Doigt *doigts() { static Doigt D[5]; static bool ok = [] { const V J[] = {V(-2.75f, .1f, .1f), V(-.75f, .65f, .30f), V(1.20f, .30f, .20f), V(3.0f, -.75f, -.05f)}; const F L[4][3] = {{4.5f, 2.6f, 2.0f}, {5.0f, 3.0f, 2.1f}, {4.7f, 2.8f, 2.1f}, {3.6f, 2.0f, 1.9f}}, fa[] = {-7, -1, 5, 13}, R[] = {.98f, 1.0f, .95f, .82f}, cu[] = {.9f, .7f, .9f, 1.2f}; const F fl[] = {9, 17, 10};
      for (int i = 0; i < 4; i++) { V p = J[i]; D[i].a[0] = p; F e = 0; for (int k = 0; k < 3; k++) { e += fl[k] * cu[i] * PI / 180; F f = fa[i] * PI / 180; p = p + V(sinf(f) * cosf(e), cosf(f) * cosf(e), -sinf(e)) * L[i][k]; D[i].a[k + 1] = p; } D[i].r[0] = R[i]; D[i].r[1] = R[i] * .93f; D[i].r[2] = R[i] * .80f; D[i].r[3] = R[i] * .66f; }
      D[4].a[0] = V(-2.3f, -7.0f, -.7f); D[4].a[1] = V(-4.7f, -3.9f, -1.2f); D[4].a[2] = V(-6.1f, -1.2f, -1.5f); D[4].a[3] = V(-6.6f, .9f, -1.7f); D[4].r[0] = 1.45f; D[4].r[1] = 1.10f; D[4].r[2] = 1.0f; D[4].r[3] = .80f; return true; }(); (void)ok; return D; }
  static F forme0(V p) {
    const Doigt *D = doigts(); F d = 1e3f; for (int i = 0; i < 4; i++) { const Doigt &q = D[i]; F e = capr(p, q.a[0], q.a[1], q.r[0], q.r[1] * .90f); e = smin(e, capr(p, q.a[1], q.a[2], q.r[1] * .93f, q.r[2] * .92f), .12f); e = smin(e, capr(p, q.a[2], q.a[3], q.r[2] * .95f, q.r[3]), .12f); e = smin(e, len(p - q.a[1]) - q.r[1] * 1.02f, .30f); e = smin(e, len(p - q.a[2]) - q.r[2] * 1.02f, .25f); d = i ? smin(d, e, .16f) : e; }
    F m = 1e3f; const F bx[] = {-1.5f, -.45f, .55f, 1.45f}; for (int i = 0; i < 4; i++) m = smin(m, capr(p, V(bx[i], -8.6f, -.1f), D[i].a[0] + V(0, -.5f, -.15f), 1.35f, 1.12f - .08f * (i == 3)), 1.1f); m = smin(m, ell(p - V(-.1f, -4.4f, -.9f), V(3.5f, 4.4f, 1.15f)), .8f);
    for (int i = 0; i < 4; i++) m = smin(m, len(p - D[i].a[0] - V(0, -.05f, .30f)) - .82f, .45f);      // les têtes des métacarpiens, sous la peau
    d = smin(d, m, .55f); F po = capr(p, D[4].a[0], D[4].a[1], 1.6f, 1.12f); po = smin(po, capr(p, D[4].a[1], D[4].a[2], 1.10f, .95f), .25f); po = smin(po, capr(p, D[4].a[2], D[4].a[3], 1.0f, .78f), .15f); d = smin(d, po, 1.1f); V w = p - V(0, clampf(p.y, -48.f, -9.4f), -.15f); F el = 1 + .42f * sst(-12.f, -34.f, p.y); F pg = (len(V(w.x / (2.75f * el), w.y / 2.2f, w.z / (1.85f * el))) - 1) * 1.85f; d = smin(d, pg, 1.5f);
    for (int i = 0; i < 4; i++) { V a(bx[i] * .7f, -7.5f, 1.0f), b = D[i].a[0] + V(0, -.6f, .85f); d -= .07f * gauss((capr(p, a, b, 0, 0)) / .22f) * (p.z > 0); } return d; }
  static Grid &G() { static Grid g; return g; } static void prepare() { if (!LITE && !G().nx) G().build(V(-8.4f, -36.5f, -4.2f), V(5.7f, 11.6f, 2.7f), .095f, forme0); }
  V dec = V(0); F mir = 1, tire = 0, tire2 = 0, eclat = 0, eclat2 = 0; int mode = 0;      // dec : place ; mir -1 : main gauche ; tire : étirement de l'index ; mode 1 : pierre sombre pour le scanner
  Main() { cadre(); } void cadre() { lo = V(-8.2f, -36.f, -4.f); hi = V(5.6f, 11.4f + max(tire, tire2), 2.6f); if (mir < 0) { F a = lo.x; lo.x = -hi.x; hi.x = -a; } lo = lo + dec; hi = hi + dec; pas = .80f; fin = .003f; dn = .035f; }
  V loc(V p) const { p = p - dec; p.x *= mir; F lg = -1.75f - .07f * max(p.y, 0.f), ld = .23f + .035f * max(p.y, 0.f); if (tire > 0 && p.x < lg && p.y > -.2f) p.y -= tire * sst(-.2f, 1.6f, p.y); if (tire2 > 0 && p.x > lg && p.x < ld && p.y > .3f) p.y -= tire2 * sst(.3f, 2.1f, p.y); return p; }
  F forme(V p) override { V q = loc(p); return LITE ? forme0(q) : G()(q); }
  static V jointure(int i) { return doigts()[i].a[0] + V(0, .05f, 1.12f); }
  void matiere(V p, int face, V n, Mat &m) override {
    V q = loc(p); n.x *= mir; const Doigt *D = doigts(); F v = fbm(q * .55f, 4), w = fbm(q * 2.6f, 3); m.kind = SSS; m.mfp = .09f; m.rough = .42f; m.f0 = .032f; m.ras = .5f; V c = mix(hex(0xC98F6E), hex(0xE9BC9C), clampf(.5f + .8f * v + .3f * w)); F rouge = 0, pli = 0; int ng = -1; V nq;
    for (int i = 0; i < 5; i++) for (int k = i < 4 ? 0 : 1; k < 4; k++) { F e = len(q - D[i].a[k]); F r = D[i].r[k]; rouge += (k == 3 ? .5f : .34f) * gauss(e / (r * 1.25f)); if (k > 0 && k < 3 && n.z > -.1f) { V ax = norm(D[i].a[k + 1] - D[i].a[k - 1]); F s = dot(q - D[i].a[k], ax), l = len(q - D[i].a[k] - ax * s); if (l < r * 1.35f) pli += gauss(s / .42f) * (.5f + .5f * cosf(s * 17.f + 1.4f * vnoise(q * 2.2f))) * sst(-.1f, .5f, n.z); } }
    for (int i = 0; i < 5; i++) { V a = D[i].a[3], u = norm(a - D[i].a[2]); F r = D[i].r[3]; V dz = norm(V(0, 0, 1) - u * u.z); if (i == 4) dz = norm(dz + V(-.25f, 0, 0)); V x = cross(u, dz), e = q - a - u * (.06f * r); F X = dot(e, x) / (r * .74f), Y = dot(e, u) / (r * .98f), Z = dot(e, dz); if (Z > .15f && powf(fabsf(X), 3.f) + powf(fabsf(Y), 3.f) < 1) { ng = i; nq = V(X, Y, Z); } }
    c = mix(c, hex(0xC9705A), min(.20f, .18f * rouge)); c = c * (1 - .30f * min(1.f, pli)); F ve = sst(.055f, .0f, fabsf(vnoise(V(q.x * .42f + .3f * vnoise(q * .8f), q.y * .16f, 5)))) * sst(-1.5f, -3.f, q.y) * sst(.2f, .8f, n.z); c = mix(c, hex(0x8C8A86), .28f * ve); m.alb = c; F id, cel = worley(q * 5.5f, id); V nn = bumpN(n, q, 5.f, .035f, 3); m.nb = norm(nn + V(0, .28f * pli * sinf(q.y * 17.f), 0)); m.rough = .40f + .06f * cel;
    if (ng >= 0) { F lu = sst(-.55f, -.80f, nq.y); m.alb = mix(hex(0xE3A491), hex(0xF1D9CB), .75f * lu + .8f * sst(.80f, .95f, nq.y)); m.rough = .16f; m.f0 = .05f; m.nb = n; F b = powf(fabsf(nq.x), 3.f) + powf(fabsf(nq.y), 3.f); m.alb = m.alb * (1 - .30f * sst(.86f, 1.f, b)); }
    if (eclat > 0) { F e = len(q - jointure(0)); m.emis = hex(0xFF7A3C) * (eclat * (.55f * gauss(e / 1.0f))); }
    if (eclat2 > 0) m.emis += hex(0xFF7A3C) * (eclat2 * .55f * gauss(len(q - jointure(1)) / 1.0f));  }
  void obj(const Prim &q, V p, V n, V vue, Mat &m) override { switch (q.mat) {
      case M_ONDE: m.alb = hex(0xFFB066); m.emis = hex(0xFF8A3C) * (1.3f * q.k); return;
      case M_TUBE: { m.alb = mix(hex(0x2E6FB5), hex(0x7FB6E8), h1((int)q.seed, 3)); m.rough = .5f; return; }
      case M_CABLE: m.alb = V(.75f, .78f, .82f); m.rough = .35f; return;
      case M_POINT: m.alb = hex(0xFFB066); m.emis = hex(0xFF8A3C) * (.9f * q.k); return;
      default: m.alb = V(.8f); return; } }
  void onde(V c, F r, F k, F ep = .05f) { if (k <= .01f) return; V a = c; for (int i = 0; i <= 64; i++) { F u = TAU * i / 64; V b = c + V(cosf(u), sinf(u), 0) * r; if (i) tube(a, b, ep, M_ONDE, k, S_CYL); a = b; } }
};
