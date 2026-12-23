// Charte « Thin Section », carte de fin : le sujet est tranché deux fois, la lame se pose sur le verre et s'éclaire par derrière.
// Le film fournit ses deux moitiés et sa lame mince (Film::fin). Repère de la lame : x -1.2..1.2, y -3.1..3.1.
#pragma once
struct FinScene : Scene {
  CarteFin C; V pos[2]; F ry[2]; V sp; F rot = -.3f; F on = 0; Img lab; F slice = 0; V X, Z; F vis = 1;
  static constexpr F W = 1.2f, H = 3.1f, D = .05f, LY = -1.42f;
  void frame() { X = V(cosf(rot), 0, -sinf(rot)); Z = V(sinf(rot), 0, cosf(rot)); }
  static V ty(V p, F a) { F c = cosf(a), s = sinf(a); return V(p.x * c - p.z * s, p.y, p.x * s + p.z * c); }      // monde vers objet
  Ray vers(const Ray &r, int k) const { return Ray{ty(r.o - pos[k], ry[k]), ty(r.d, ry[k]), r.time}; }
  V loc(V p) const { V q = p - sp; return V(dot(q, X), q.y, dot(q, Z)); } V dir(V d) const { return V(dot(d, X), d.y, dot(d, Z)); } V back(V d) const { return X * d.x + V(0, 1, 0) * d.y + Z * d.z; }
  void hit(const Ray &r, Hit &h) override {
    if (vis > 0) { V o = loc(r.o), d = dir(r.d); F t0 = -INF, t1 = INF; int a0 = 0, a1 = 0; V e(W, H, D); bool ok = true; for (int k = 0; k < 3; k++) { F iv = 1 / (fabsf(d[k]) > 1e-9f ? d[k] : 1e-9f), a = (-e[k] - o[k]) * iv, b = (e[k] - o[k]) * iv; if (a > b) std::swap(a, b); if (a > t0) t0 = a, a0 = k; if (b < t1) t1 = b, a1 = k; } ok = t0 <= t1; if (ok) { F t = t0; int a = a0; if (t < 1e-3f) t = t1, a = a1; if (t > 1e-3f && t < h.t) { h.t = t; h.obj = 3; h.flag = a; V n(0); n[a] = d[a] > 0 ? -1 : 1; if (t == t1) n = -n; h.n = back(n); } } }
    for (int k = 0; k < 2; k++) if (C.moitie[k]) { Hit g; g.t = h.t; Ray q = vers(r, k); C.moitie[k]->hit(q, g); if (g.obj >= 0) { h.t = g.t; h.obj = 4 + k + 2 * g.obj; h.sub = g.sub; h.flag = g.flag; h.n = ty(g.n, -ry[k]); } }
  }
  bool occ(const Ray &r, F tm) override { for (int k = 0; k < 2; k++) if (C.moitie[k] && C.moitie[k]->occ(vers(r, k), tm)) return true; return false; }
  F sdf(int o, int s, V p, F t) override { int k = o - 4; if (k < 0) return 1; return C.moitie[k & 1]->sdf(k >> 1, s, ty(p - pos[k & 1], ry[k & 1]), t); }
  V sdfN(int o, int s, V p, F t) override { int k = o - 4; if (k < 0) return Z; return ty(C.moitie[k & 1]->sdfN(k >> 1, s, ty(p - pos[k & 1], ry[k & 1]), t), -ry[k & 1]); }
  void shade(const Ray &r, Hit &h, Mat &m) override {
    if (h.obj >= 4) { int k = (h.obj - 4) & 1; Hit g = h; g.obj = (h.obj - 4) >> 1; g.p = ty(h.p - pos[k], ry[k]); g.n = ty(h.n, ry[k]); m.nb = g.n; C.moitie[k]->shade(vers(r, k), g, m); m.nb = ty(m.nb, -ry[k]); return; }
    V p = loc(h.p); m.kind = DIFF; m.rough = .06f; m.f0 = .045f; m.nb = h.n; m.alb = V(0);
    if (h.flag != 2) { m.emis = hex(0xA9E6D6) * (.10f + .55f * on); m.alb = hex(0x9FD8CB) * .5f; m.rough = .2f; return; }
    if (p.y < LY) { F u = (p.x + W) / (2 * W), v = (LY - p.y) / (LY + H); m.alb = lab.w ? lab.at(u, v) : V(.8f); m.rough = .5f; m.f0 = .03f; m.emis = m.alb * .02f; return; }
    F ex = W - fabsf(p.x); F edge = gauss(ex / .03f) + gauss((H - p.y) / .03f); V g = mix(hex(0x10161A), hex(0x1B262A), .5f); F bl = on * expf(-(p.x * p.x + (p.y - .85f) * (p.y - .85f) * .55f) * .55f); V L = hex(0xFFE3AE) * (.95f * bl);
    F cx = fabsf(fabsf(p.x) - 1.05f), cy = fabsf(fabsf(p.y - .85f) - 1.85f); F cov = (fabsf(p.x) < 1.07f && fabsf(p.y - .85f) < 1.87f) ? max(gauss(cx / .012f), gauss(cy / .012f)) : 0;
    V T(1); V q(p.x / C.zoom, (p.y - .85f) / C.zoom - C.dy, 0); V amb(0);        // la tranche, en lumière transmise
    if (slice > .001f && C.tranche) { V c(.8f); F th = 1; F s = C.tranche(q, c, th); F cv = sst(.006f, -.006f, s) * slice; if (cv > 0) { V tr(powf(c.x, 1.7f * th), powf(c.y, 2.0f * th), powf(c.z, 2.3f * th)); F ed = gauss(s / .02f); tr = tr * (1.05f - .45f * ed); T = mix(T, tr * 1.45f, cv); amb = c * (.055f * cv); } }
    m.emis = L * T + g * (.35f * (1 - .6f * on)) + amb + hex(0xBFEFE4) * (edge * (.12f + .5f * on)) + V(.8f, .9f, .88f) * (cov * (.07f + .16f * on)); m.f0 = .06f; m.rough = .04f;
  }
};
inline Cam finCam(F u) { F k = eout(clampf(u / 7)); bool large = FORMAT_L > FORMAT_H; return lookCam(V(0, 0, 0), (large ? 19.5f : 28.8f) - 1.5f * k, 2, 0, 26, large ? .36f : 0, 0.f, .02f); }      // 16:9 : la lame passe à droite, le nom à gauche
inline void finPlan(Film &f, F t0, Layer &l) {
  l.cam = [](F q) { return finCam(q - EDIT); }; F u = t0; auto m = std::make_unique<FinScene>(); if (!LITE) m->C = f.fin(); F ys = m->C.haut, X = m->C.ecart;
  F c1 = eout(seg01(u, .5f, 1.5f)), c2 = eout(seg01(u, .68f, 1.7f)), dr = .06f * u;
  m->pos[0] = V(mix(0, -X, c1), ys, mix(-1.2f, -.9f, c1)); m->ry[0] = mix(-.45f, -.62f - dr * .5f, c1); m->pos[1] = V(mix(0, X, c2), ys, mix(-1.2f, -.9f, c2)); m->ry[1] = mix(-.45f, -PI + .62f + dr * .5f, c2);
  m->rot = -.30f + .05f * u * .5f; F in = eout(seg01(u, .55f, 1.5f)); m->sp = V(0, 0.f - 9.f * (1 - in), 0); m->vis = u > .5f; m->slice = sst(.75f, 1.2f, u); m->on = sst(.92f, 1.9f, u); if (!m->lab.load("label.ppm") && !LITE) { fprintf(stderr, "label.ppm introuvable : lancer outils/preparer.py, et le film depuis construit/\n"); exit(3); } m->frame();
  V T(0, 0, 0); m->light(quad(V(-5, 6, 7), T, 4, 3, V(1.f, .94f, .86f) * 12)); m->light(quad(V(6, 3, -6), T, 2, 7, V(.72f, .86f, 1.f) * 14)); m->light(quad(V(3, 1, 9), T, 2, 4, V(1.f) * 2.5f)); m->amb = V(.09f, .09f, .10f); l.bg = .55f; l.bgt = V(1.f, .78f, .46f) * (.30f * m->on); l.s = std::move(m);
}
