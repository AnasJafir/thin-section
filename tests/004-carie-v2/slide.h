// La carte de fin : la molaire est tranchée deux fois, la lame se pose sur le verre et s'éclaire par derrière.
#pragma once
#include "jaw.h"
struct Img { int w = 0, h = 0; std::vector<unsigned char> d; bool load(const char *f) { FILE *p = fopen(f, "rb"); if (!p) return false; if (fscanf(p, "P6 %d %d 255", &w, &h) != 2) { fclose(p); return false; } fgetc(p); d.resize(w * h * 3); size_t n = fread(d.data(), 1, d.size(), p); fclose(p); return n == d.size(); } V at(F u, F v) const { F x = clampf(u) * (w - 1.001f), y = clampf(v) * (h - 1.001f); int i = x, j = y; auto g = [&](int a, int b) { const unsigned char *q = &d[(b * w + a) * 3]; return V(powf(q[0] / 255.f, 2.2f), powf(q[1] / 255.f, 2.2f), powf(q[2] / 255.f, 2.2f)); }; return mix(mix(g(i, j), g(i + 1, j), x - i), mix(g(i, j + 1), g(i + 1, j + 1), x - i), y - j); } };
struct SlideScene : Scene {        // repère de la lame : x -1.25..1.25, y -3.75..3.75, z -.05..0.05 ; tournée autour de y
  JawScene half[2]; V pos[2]; F ry[2]; V sp; F rot = -.3f; F on = 0; Img lab; F slice = 0; V X, Z; F vis = 1;
  static constexpr F W = 1.2f, H = 3.1f, D = .05f, LY = -1.42f;
  void frame() { X = V(cosf(rot), 0, -sinf(rot)); Z = V(sinf(rot), 0, cosf(rot)); }
  static V ty(V p, F a) { F c = cosf(a), s = sinf(a); return V(p.x * c - p.z * s, p.y, p.x * s + p.z * c); }      // monde vers objet
  V loc(V p) const { V q = p - sp; return V(dot(q, X), q.y, dot(q, Z)); } V dir(V d) const { return V(dot(d, X), d.y, dot(d, Z)); } V back(V d) const { return X * d.x + V(0, 1, 0) * d.y + Z * d.z; }
  void hit(const Ray &r, Hit &h) override {
    if (vis > 0) { V o = loc(r.o), d = dir(r.d); F t0 = -INF, t1 = INF; int a0 = 0, a1 = 0; V e(W, H, D); bool ok = true; for (int k = 0; k < 3; k++) { F iv = 1 / (fabsf(d[k]) > 1e-9f ? d[k] : 1e-9f), a = (-e[k] - o[k]) * iv, b = (e[k] - o[k]) * iv; if (a > b) std::swap(a, b); if (a > t0) t0 = a, a0 = k; if (b < t1) t1 = b, a1 = k; } ok = t0 <= t1; if (ok) { F t = t0; int a = a0; if (t < 1e-3f) t = t1, a = a1; if (t > 1e-3f && t < h.t) { h.t = t; h.obj = 3; h.flag = a; V n(0); n[a] = d[a] > 0 ? -1 : 1; if (t == t1) n = -n; h.n = back(n); } } }
    for (int k = 0; k < 2; k++) { Ray q{ty(r.o - pos[k], ry[k]), ty(r.d, ry[k]), r.time}; F t; int w; if (k == 0) { if (half[0].march(q, h.t, t, w)) { h.t = t; h.obj = 4; h.sub = 0; h.flag = w; h.n = ty(half[0].sdfN(0, 0, q.o + q.d * t, 0), -ry[k]); } } else { if (half[1].march(q, h.t, t, w)) { h.t = t; h.obj = 5; h.sub = 0; h.flag = w; h.n = ty(half[1].sdfN(0, 0, q.o + q.d * t, 0), -ry[k]); } } }
  }
  bool occ(const Ray &r, F tm) override { for (int k = 0; k < 2; k++) { Ray q{ty(r.o - pos[k], ry[k]), ty(r.d, ry[k]), r.time}; F t; int w; if (half[k].march(q, tm, t, w)) return true; } return false; }
  F sdf(int o, int s, V p, F t) override { int k = o - 4; if (k < 0) return 1; int w; return half[k].map(ty(p - pos[k], ry[k]), w); }
  V sdfN(int o, int s, V p, F t) override { int k = o - 4; if (k < 0) return Z; return ty(half[k].sdfN(0, 0, ty(p - pos[k], ry[k]), t), -ry[k]); }
  void shade(const Ray &r, Hit &h, Mat &m) override {
    if (h.obj >= 4) { int k = h.obj - 4; Hit g = h; g.obj = 0; g.p = ty(h.p - pos[k], ry[k]); g.n = ty(h.n, ry[k]); Ray q{ty(r.o - pos[k], ry[k]), ty(r.d, ry[k]), r.time}; half[k].shade(q, g, m); m.nb = ty(m.nb, -ry[k]); return; }
    V p = loc(h.p); m.kind = DIFF; m.rough = .06f; m.f0 = .045f; m.nb = h.n; m.alb = V(0);
    if (h.flag != 2) { m.emis = hex(0xA9E6D6) * (.10f + .55f * on); m.alb = hex(0x9FD8CB) * .5f; m.rough = .2f; return; }
    if (p.y < LY) { F u = (p.x + W) / (2 * W), v = (LY - p.y) / (LY + H); m.alb = lab.w ? lab.at(u, v) : V(.8f); m.rough = .5f; m.f0 = .03f; m.emis = m.alb * .02f; return; }
    F ex = W - fabsf(p.x), ey = min(H - p.y, p.y - LY); F edge = gauss(ex / .03f) + gauss((H - p.y) / .03f); V g = mix(hex(0x10161A), hex(0x1B262A), .5f); F bl = on * expf(-(p.x * p.x + (p.y - .85f) * (p.y - .85f) * .55f) * .55f); V L = hex(0xFFE3AE) * (.95f * bl); (void)ey;
    F cx = fabsf(fabsf(p.x) - 1.05f), cy = fabsf(fabsf(p.y - .85f) - 1.85f); F cov = (fabsf(p.x) < 1.07f && fabsf(p.y - .85f) < 1.87f) ? max(gauss(cx / .012f), gauss(cy / .012f)) : 0;
    V T(1); F k = 1.18f; V q(p.x / k, (p.y - .85f) / k - .28f, 0); q.z = PZ; V amb(0);        // la tranche, en lumière transmise
    if (slice > .001f) { F a = slice; const JawScene &J = half[0]; F t = JD.tooth(q); if (fabsf(q.x) < .8f && q.y > -1.7f && q.y < 1.2f) { F s = max(t, -J.hd(q)); F cv = sst(.006f, -.006f, s) * a; if (cv > 0) { Mat s2; V nn; s2.nb = Z; half[0].section(q, s2, nn); V c = s2.alb; F th = JD.dent(q) < 0 || JD.pulp(q) < 0 ? 1.f : .55f; V tr(powf(c.x, 1.7f * th), powf(c.y, 2.0f * th), powf(c.z, 2.3f * th)); F ed = gauss(s / .02f); tr = tr * (1.05f - .45f * ed); T = mix(T, tr * 1.45f, cv); amb = c * (.055f * cv); } } }
    m.emis = L * T + g * (.35f * (1 - .6f * on)) + amb + hex(0xBFEFE4) * (edge * (.12f + .5f * on)) + V(.8f, .9f, .88f) * (cov * (.07f + .16f * on)); m.f0 = .06f; m.rough = .04f;
  }
};
