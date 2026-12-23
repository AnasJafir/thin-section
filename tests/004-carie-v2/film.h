// Le film : plans, caméras, lumières, rendu, débruitage, étalonnage.
#pragma once
#include "jaw.h"
#include "micro.h"
#include "slide.h"
#include <memory>
#include <chrono>
const F EDIT = 60.2917f, TOTAL = 67.2917f, FPS = 24;
struct CK { F t; V tg; F d, el, az, oy; };
inline Cam camKeys(const std::vector<CK> &K, F t, F ap = .005f, F fov = 26) { size_t i = 0; while (i + 2 < K.size() && t > K[i + 1].t) i++; const CK &a = K[i], &b = K[min(i + 1, K.size() - 1)]; F u = sst(0, 1, seg01(t, a.t, b.t)); if (K.size() == 2) u = seg01(t, a.t, b.t) * .6f + u * .4f; F d = expf(mix(logf(a.d), logf(b.d), u)); return lookCam(mix(a.tg, b.tg, u), d, mix(a.el, b.el, u), mix(a.az, b.az, u), fov, 0, mix(a.oy, b.oy, u), ap * d); }
inline void jawLights(JawScene &S, int kind) {
  S.L.clear(); S.lsum = 0; V T(0, .3f, 0);
  if (kind == 0) { S.light(quad(V(-3.6f, 4.6f, 2.6f), T, 2.6f, 2.0f, V(1.f, .92f, .80f) * 19)); S.light(quad(V(4.6f, 2.8f, -2.8f), T, .8f, 3.4f, V(.72f, .86f, 1.f) * 15)); S.light(quad(V(1.4f, 3.4f, 6.f), T, 1.6f, 1.6f, V(1.f, .94f, .86f) * 3.f)); S.amb = V(.115f, .112f, .12f); }
  else { S.light(quad(V(-3.4f, 3.0f, 5.4f), T, 2.6f, 2.6f, V(1.f, .94f, .85f) * 14)); S.light(quad(V(4.4f, 3.2f, -1.6f), T, .9f, 3.4f, V(.72f, .86f, 1.f) * 13)); S.light(quad(V(3.8f, 0.4f, 5.f), T, 1.6f, 2.4f, V(1.f, .93f, .86f) * 3.2f)); S.amb = V(.10f, .10f, .115f); }
}
struct Layer { std::unique_ptr<Scene> s; std::function<Cam(F)> cam; F w; F bg = 1; V bgt = V(0); std::vector<std::pair<std::string, V>> an; };
inline F beat(F t) { if (t < 51.15f) return 0; F u = fmodf(t - 51.2f + 6.2f, .62f); return max(expf(-u / .10f), .6f * expf(-fabsf(u - .22f) / .07f)); }
inline F hz(F x) { return x; }

inline Cam camOf(int sh, F t) {
  V P(PX, JD.ytop + .02f, PZ);
  switch (sh) {
    case 0: return camKeys({{0, P + V(.03f, 0, 0), 4.5f, 63, 12, -.172f}, {3.6f, P + V(.05f, -.04f, 0), 5.8f, 57, 24, -.165f}}, t, .0035f);
    case 1: return camKeys({{3.1f, V(0, -.12f, .1f), 9.4f, 13, 26, -.02f}, {4.4f, V(0, -.10f, .1f), 9.0f, 9, 15, -.02f}, {7.9f, V(0, -.06f, .1f), 8.2f, 5, 4, -.02f}, {8.75f, V(-.665f, .46f, PZ), .5f, 2, 0, 0}}, t, .003f);
    case 2: return camKeys({{8.2f, V(.3f, -1.6f, 0), 15.f, 12, -34, -.02f}, {12.7f, V(.2f, -1.2f, 0), 20.f, 21, -20, -.02f}, {13.5f, V(0, -.3f, -1.2f), 21.f, 33, -12, -.02f}, {17.9f, V(0, -.1f, -1.2f), 19.f, 29, -4, -.02f}, {18.8f, V(.2f, .2f, -.8f), 17.5f, 24, 2, -.02f}, {22.6f, V(.4f, .25f, -.8f), 13.5f, 20, 9, -.02f}, {24.0f, V(.2f, -.15f, -.5f), 13.f, 17, 8, -.02f}, {28.2f, V(.1f, -.3f, -.5f), 11.6f, 19, 2, -.02f}, {31.9f, V(0, -.3f, -.4f), 12.2f, 20, -3, -.02f}, {35.2f, V(0, -.3f, -.4f), 11.8f, 19, -6, -.02f}, {36.4f, V(.1f, -.5f, -.7f), 15.5f, 27, -4, -.02f}, {40.2f, V(.1f, -1.0f, -.7f), 13.5f, 30, 6, -.02f}}, t, .0035f);
    case 3: return camKeys({{39.4f, P + V(.02f, 0, 0), 4.5f, 68, -8, -.02f}, {44.f, P + V(.02f, -.03f, 0), 3.5f, 60, 10, -.02f}}, t, .0035f);
    case 4: return camKeys({{43.5f, V(PX + .06f, .36f, PZ), 6.2f, 5, 7, -.02f}, {49.1f, V(PX + .06f, .34f, PZ), 5.3f, 3, 1, -.02f}, {50.2f, V(-.03f, .06f, PZ), 6.6f, 3, 0, -.02f}, {54.4f, V(-.03f, .04f, PZ), 6.0f, 3, -4, -.02f}}, t, .003f);
    case 5: return camKeys({{53.8f, V(.1f, .2f, 0), 12.5f, 27, -36, -.02f}, {57.f, V(.02f, .3f, 0), 8.2f, 45, -10, -.03f}, {60.3f, P + V(.03f, 0, 0), 4.3f, 63, 12, -.06f}}, t, .0035f);
    default: { F u = t - EDIT; F k = eout(clampf(u / 7)); return lookCam(V(0, 0, 0), 28.8f - 1.5f * k, 2, 0, 26, 0, 0.f, .02f); }
  }
}
inline void addLayer(std::vector<Layer> &O, int sh, F t, F w) {
  if (w <= .001f) return; Layer l; l.w = w; l.cam = [sh](F q) { return camOf(sh, q); }; V P(PX, JD.ytop, PZ);
  if (sh == 2) {
    auto m = std::make_unique<MicroScene>(); m->setup(t); V T(0, -.5f, -1); m->light(quad(V(-8, 8.5f, 11), T, 6, 5, V(1.f, .92f, .82f) * 12)); m->light(quad(V(9, 5, -10), T, 3, 9, V(.70f, .84f, 1.f) * 10)); m->light(quad(V(10, 2, 8), T, 4, 8, V(.86f, .92f, 1.f) * 3.2f)); m->amb = V(.11f, .11f, .125f); l.bg = .9f;
    l.an.push_back({"rods", V(1.0f, -2.3f, .75f)}); l.an.push_back({"plaque", V(-1.15f, m->gelH(-1.15f, -1.6f), -1.6f)}); l.an.push_back({"smutans", m->bacHero}); l.an.push_back({"ca", m->ionHero[0]}); l.an.push_back({"po", m->ionHero[1]}); l.s = std::move(m);
  } else if (sh == 6) {
    auto m = std::make_unique<SlideScene>(); F u = t - EDIT; for (int k = 0; k < 2; k++) { JawScene &h = m->half[k]; h.onlyTooth = true; h.D = {1, 1, 1, 1, 0}; h.fine = true; h.prep(); }
    F c1 = eout(seg01(u, .5f, 1.5f)), c2 = eout(seg01(u, .68f, 1.7f)); m->half[0].zc = PZ - .035f; m->half[1].zmin = PZ + .035f; F ys = 1.1f; (void)c2;
    F dr = .06f * u; m->pos[0] = V(mix(0, -2.12f, c1), ys, mix(-1.2f, -.9f, c1)); m->ry[0] = mix(-.45f, -.62f - dr * .5f, c1); m->pos[1] = V(mix(0, 2.12f, c2), ys, mix(-1.2f, -.9f, c2)); m->ry[1] = mix(-.45f, -PI + .62f + dr * .5f, c2);
    m->rot = -.30f + .05f * u * .5f; F in = eout(seg01(u, .55f, 1.5f)); m->sp = V(0, 0.f - 9.f * (1 - in), 0); m->vis = u > .5f; m->slice = sst(.75f, 1.2f, u); m->on = sst(.92f, 1.9f, u); m->lab.load("label.ppm"); m->frame();
    V T(0, 0, 0); m->light(quad(V(-5, 6, 7), T, 4, 3, V(1.f, .94f, .86f) * 12)); m->light(quad(V(6, 3, -6), T, 2, 7, V(.72f, .86f, 1.f) * 14)); m->light(quad(V(3, 1, 9), T, 2, 4, V(1.f) * 2.5f)); m->amb = V(.09f, .09f, .10f); l.bg = .55f; l.bgt = V(1.f, .78f, .46f) * (.30f * m->on); l.s = std::move(m);
  } else {
    auto m = std::make_unique<JawScene>(); JawScene &S = *m;
    if (sh == 0) { S.D = {1, 1, 1, 0, 0}; jawLights(S, 0); sugarOn(S, 460, t, .2f, 3.6f, 21); }
    if (sh == 1) { S.zc = mix(1.35f, PZ, eio(seg01(t, 4.4f, 5.5f))); if (t < 4.4f) S.zc = 9; S.tint = R01(t, 5.5f, 6.1f) * (1 - R01(t, 7.6f, 8.1f)); S.fine = true; jawLights(S, 1); l.an.push_back({"enamel", V(-.545f, .55f, PZ)}); }
    if (sh == 3) { S.D.ws = R01(t, 40.0f, 41.3f); S.D.hole = t < 41.88f ? 0 : .55f * eout(seg01(t, 41.88f, 42.05f)) + .45f * R01(t, 42.05f, 43.2f); jawLights(S, 0); S.ivory = .62f; for (auto &q : S.L) q.e = q.e * .85f, q.pw *= .85f; S.lsum *= .85f; l.an.push_back({"white", V(PX + .11f, JD.ytop + .10f, PZ - .02f)}); l.an.push_back({"cavity", V(PX, JD.ytop, PZ - .03f)}); }
    if (sh == 4) { S.zc = PZ; F k = R01(t, 44.4f, 48.9f); S.D = {1, 1, mix(.12f, 1.f, k), R01(t, 49.7f, 51.1f), 0}; S.D.pain = R01(t, 51.0f, 51.6f) * (.30f + .9f * beat(t)); jawLights(S, 1); l.an.push_back({"dentin", V(.47f, .12f, PZ)}); l.an.push_back({"pulp", V(.12f, .02f, PZ)}); }
    if (sh == 5) { S.D = {1, 1, 1, 1, 0}; jawLights(S, 0); sugarOn(S, 460, t - 60.2917f, -.0f, .0f, 21); }
    S.prep(); l.s = std::move(m);
  }
  O.push_back(std::move(l));
}
inline std::vector<Layer> layers(F t) {
  static const F C[] = {0, 3.35f, 8.52f, 39.70f, 43.80f, 54.20f, EDIT, 99}, X[] = {0, .36f, .34f, .36f, .34f, .36f, 0, 0}; std::vector<Layer> O;    // instant et durée de chaque fondu
  for (int k = 0; k < 7; k++) { F a = C[k], b = C[k + 1]; F w = (k == 0 ? 1.f : X[k] > 0 ? sst(a - X[k] / 2, a + X[k] / 2, t) : t >= a ? 1.f : 0.f) * (X[k + 1] > 0 ? 1 - sst(b - X[k + 1] / 2, b + X[k + 1] / 2, t) : t < b ? 1.f : 0.f); addLayer(O, k, t, w); }
  return O;
}
typedef std::vector<V> Buf;
inline void blur(Buf &a, int w, int h, F s) { int r = ceilf(s * 2.5f); std::vector<F> k(r + 1); F q = 0; for (int i = 0; i <= r; i++) { k[i] = expf(-.5f * i * i / (s * s)); q += k[i] * (i ? 2 : 1); } for (auto &x : k) x /= q; Buf b(a.size()); par(h, [&](int y) { for (int x = 0; x < w; x++) { V c(0); for (int i = -r; i <= r; i++) c += a[y * w + min(w - 1, max(0, x + i))] * k[abs(i)]; b[y * w + x] = c; } }); par(h, [&](int y) { for (int x = 0; x < w; x++) { V c(0); for (int i = -r; i <= r; i++) c += b[min(h - 1, max(0, y + i)) * w + x] * k[abs(i)]; a[y * w + x] = c; } }); }

inline void atrous(Buf &c, std::vector<F> &var, const std::vector<Px> &G, int w, int h, int it, F sl, F nn) {   // filtre "à trous", guidé par normales, profondeur et variance
  for (int k = 0; k < it; k++) { int st = 1 << k; Buf o(c.size()); std::vector<F> ov(var.size()); static const F K[3] = {.375f, .25f, .0625f};
    par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; const Px &g = G[i]; F v = 0, vw = 0; for (int b = -1; b < 2; b++) for (int a = -1; a < 2; a++) { int X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; F q = (a ? 1 : 2) * (b ? 1 : 2); v += q * var[Y * w + X]; vw += q; } F sd = sl * sqrtf(v / vw) + 1e-4f, li = lum(c[i]); V s(0); F sw = 0, sv = 0;
      for (int b = -2; b < 3; b++) for (int a = -2; a < 3; a++) { int X = x + a * st, Y = y + b * st; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; int j = Y * w + X; const Px &q = G[j]; F nd = max(0.f, dot(g.n, q.n)); F e = K[abs(a)] * K[abs(b)]; if (i != j) { e *= powf(nd, nn) * expf(-fabsf(g.z - q.z) / (.012f * g.z * st / 4 + .004f * g.z + 1e-4f) - fabsf(lum(c[j]) - li) / sd - fabsf(g.id - q.id) * 4); } s += c[j] * e; sv += var[j] * e * e; sw += e; } o[i] = s / sw; ov[i] = sv / (sw * sw); } }); c.swap(o); var.swap(ov); }
}
inline V tone(V c) {     // courbe de film : pied doux, épaule longue, légère désaturation des hautes lumières
  F m = lum(c); c = mix(c, V(m), .18f * sst(.6f, 6.f, m)); auto f = [](F x) { x *= .92f; return clampf((x * (2.51f * x + .03f)) / (x * (2.43f * x + .59f) + .14f)); }; return V(f(c.x), f(c.y), f(c.z)); }
inline void renderLayer(Layer &l, F t, int w, int h, int spp, Buf &out) {
  Scene &S = *l.s; std::vector<Px> G(w * h); Cam c0 = l.cam(t - .2f / FPS), c1 = l.cam(t + .2f / FPS), cm = l.cam(t); F eps = 2.5e-4f * cm.focus / 4; bool micro = cm.focus > 9.9f && dynamic_cast<MicroScene *>(&S); if (micro) eps = 1.6e-3f; else eps = clampf(eps, 5e-4f, 1.2e-3f); uint32_t fs = hu((uint32_t)(t * 24 + .5f) + 991);
  par((h + 7) / 8, [&](int B) { for (int y = B * 8; y < min(h, B * 8 + 8); y++) for (int x = 0; x < w; x++) { Px &o = G[y * w + x]; memset(&o, 0, sizeof o); F m1 = 0, m2 = 0; uint32_t ps = hu(hu(y * w + x) ^ fs);
    for (int i = 0; i < spp; i++) { Smp s(ps, i); F a, b, u, v; s.two(a, b); s.two(u, v); F tm = s.one() - .5f; F k = tm + .5f; Cam c = c0; c.p = mix(c0.p, c1.p, k); c.x = norm(mix(c0.x, c1.x, k)); c.y = norm(mix(c0.y, c1.y, k)); c.z = norm(mix(c0.z, c1.z, k)); c.oy = mix(c0.oy, c1.oy, k); c.focus = mix(c0.focus, c1.focus, k); c.ap = c0.ap;
      a = a < .5f ? sqrtf(2 * a) - 1 : 1 - sqrtf(2 - 2 * a); b = b < .5f ? sqrtf(2 * b) - 1 : 1 - sqrtf(2 - 2 * b); F px = ((x + .5f + a * .62f) / h * 2 - (F)w / h), py = 1 - (y + .5f + b * .62f) / h * 2; py -= c.oy * 2; V d = c.z * c.f + c.x * px + c.y * py; V q = c.p + d * (c.focus / c.f); F r = c.ap * sqrtf(u), ph = TAU * v; V o2 = c.p + c.x * (r * cosf(ph)) + c.y * (r * sinf(ph));
      Px z; memset(&z, 0, sizeof z); trace(S, Ray{o2, norm(q - o2), tm * .3f / FPS}, s, z, eps); if (!(z.z >= 0 && z.z < 1e9f && mxc(z.alb) < 1e6f && dot(z.n, z.n) < 1e6f && lum(z.dif) < 1e9f && lum(z.spc) < 1e9f)) { z = Px(); z.alb = V(.5f); z.n = V(0, 0, 1); z.z = o.z / max(i, 1); z.id = o.id / max(i, 1); } o.dif += z.dif; o.spc += z.spc; o.alb += z.alb; o.n += z.n; o.z += z.z; o.id += z.id; F L = lum(z.dif); m1 += L; m2 += L * L; F Q = lum(z.spc); o.c.x += Q; o.c.y += Q * Q; if (z.z >= 1e3f) o.c.z += 1; }
    F iv = 1.f / spp; o.dif = o.dif * iv; o.spc = o.spc * iv; o.alb = o.alb * iv; o.n = o.n * iv; o.z *= iv; o.id *= iv; m1 *= iv; m2 *= iv; o.var = max(0.f, m2 - m1 * m1) * iv; o.c.x *= iv; o.c.y = max(0.f, o.c.y * iv - o.c.x * o.c.x) * iv; o.c.z *= iv; } });
  Buf D(w * h), P(w * h); std::vector<F> vd(w * h), vs(w * h); std::vector<F> cov(w * h);
  par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; Px &o = G[i]; V a = o.alb + V(.02f); if (!(mxc(o.dif) < 1e9f)) o.dif = V(0); if (!(mxc(o.spc) < 1e9f)) o.spc = V(0); if (!(o.var < 1e12f)) o.var = 0; if (!(o.c.y < 1e12f)) o.c.y = 0; D[i] = o.dif / a; F la = lum(a); vd[i] = o.var / (la * la); P[i] = o.spc; vs[i] = o.c.y; cov[i] = o.c.z; o.n = norm(o.n + V(0, 0, 1e-5f)); } });
  atrous(D, vd, G, w, h, 5, 4.f, 48); atrous(P, vs, G, w, h, 4, 2.6f, 96);
  out.assign(w * h, V(0)); V ctr(.5f, .47f, 0); par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; F X = (x + .5f) / w - .5f, Y = (y + .5f) / h - .47f; F r = sqrtf(X * X * .75f + Y * Y * 1.6f) * 1.25f; V bg = mix(V(.030f, .033f, .040f), V(.0032f, .0035f, .0042f), sst(0, .95f, r)) * l.bg; if (mxc(l.bgt) > 0) bg += l.bgt * (expf(-(X * X * .32f + (Y + .02f) * (Y + .02f)) * 34) * .55f); out[i] = D[i] * (G[i].alb + V(.02f)) + P[i] + bg * cov[i]; } });
}
inline void renderFrame(F t, int w, int h, int spp, std::vector<unsigned char> &px) {
  auto O = layers(t); Buf acc(w * h, V(0)); F sw = 0; for (auto &l : O) { Buf b; int n = spp; if (O.size() > 1) n = max(8, spp / 2); renderLayer(l, t, w, h, n, b); for (size_t i = 0; i < b.size(); i++) acc[i] += b[i] * l.w; sw += l.w; } for (auto &c : acc) c = c / max(sw, .001f);
  Buf bl(w * h); for (size_t i = 0; i < bl.size(); i++) { F m = mxc(acc[i]); bl[i] = acc[i] * (min(1.f, max(0.f, m - .85f)) / max(m, 1e-4f)); } int hw = w / 2, hh = h / 2; Buf b2(hw * hh); for (int y = 0; y < hh; y++) for (int x = 0; x < hw; x++) b2[y * hw + x] = (bl[2 * y * w + 2 * x] + bl[2 * y * w + 2 * x + 1] + bl[(2 * y + 1) * w + 2 * x] + bl[(2 * y + 1) * w + 2 * x + 1]) * .25f; Buf b3 = b2; F q = h / 1920.f; blur(b2, hw, hh, 5 * q); blur(b3, hw, hh, 24 * q);
  F fade = 1; fade = min(fade, 1 - sst(EDIT - .30f, EDIT - .04f, t) * (t < EDIT ? 1 : 0)); if (t >= EDIT) fade = sst(EDIT - .02f, EDIT + .40f, t); V stage(.0032f, .0035f, .0042f);
  px.resize(w * h * 3); uint32_t fs = hu((uint32_t)(t * 24 + .5f) * 7 + 3); par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; F fx = min(hw - 1.001f, max(0.f, x * .5f - .25f)), fy = min(hh - 1.001f, max(0.f, y * .5f - .25f)); int X = fx, Y = fy; auto S = [&](Buf &b) { return mix(mix(b[Y * hw + X], b[Y * hw + X + 1], fx - X), mix(b[(Y + 1) * hw + X], b[(Y + 1) * hw + X + 1], fx - X), fy - Y); };
    V c = acc[i] + S(b2) * .16f + S(b3) * .12f; F vx = (x + .5f) / w - .5f, vy = (y + .5f) / h - .5f; c = c * (1 - .42f * sst(.25f, 1.f, (vx * vx * 1.3f + vy * vy * 1.5f) * 1.9f)); c = mix(stage, c, fade); c = tone(c); F g = (h1(x, y, fs & 0xffff) + h1(x, y, (fs >> 8) & 0xffff) - 1); for (int k = 0; k < 3; k++) { F v = c[k] <= .0031308f ? 12.92f * c[k] : 1.055f * powf(c[k], 1 / 2.4f) - .055f; v = v * 255 + g * (.8f + .9f * (1 - fabsf(2 * v - 1))) ; px[i * 3 + k] = clampf(v + .5f, 0, 255); } } });
}
inline void project(const Cam &c, V p, int w, int h, F &x, F &y) { V q = p - c.p; F z = dot(q, c.z); x = (dot(q, c.x) * c.f / z + (F)w / h) * h / 2; y = (1 - (dot(q, c.y) * c.f / z + c.oy * 2)) * h / 2; }
int main(int n, char **a) {
  auto T0 = std::chrono::steady_clock::now(); auto el = [&] { return std::chrono::duration<double>(std::chrono::steady_clock::now() - T0).count(); }; JD.build(); fprintf(stderr, "grilles %.1f s, fond du sillon y=%.3f\n", el(), JD.ytop); std::string mode = a[1]; 
  if (mode == "anchors") { LITE = true; int A = n > 2 ? atoi(a[2]) : 0, Z = n > 3 ? atoi(a[3]) : (int)(TOTAL * FPS + .5f); printf("{"); for (int f = A; f < Z; f++) { F t = f / FPS; auto O = layers(t); printf("%s\"%d\":{", f > A ? "," : "", f); bool c = false; for (auto &l : O) { Cam cm = l.cam(t); for (auto &q : l.an) { F x, y; project(cm, q.second, 1080, 1920, x, y); printf("%s\"%s\":[%.1f,%.1f]", c ? "," : "", q.first.c_str(), x, y); c = true; } } printf("}"); } printf("}\n"); return 0; }
  // still <dossier> <largeur> <spp> t1 t2 ... | film <largeur> <spp> <image de début> <image de fin> (rgb brut sur la sortie)
  std::vector<unsigned char> px; if (mode == "still") { int w = atoi(a[3]), h = w * 16 / 9, spp = atoi(a[4]); for (int i = 5; i < n; i++) { double s = el(); F t = roundf(atof(a[i]) * FPS) / FPS; renderFrame(t, w, h, spp, px); char fn[256]; snprintf(fn, 256, "%s/f_%06.3f.ppm", a[2], t); FILE *p = fopen(fn, "wb"); fprintf(p, "P6\n%d %d\n255\n", w, h); fwrite(px.data(), 1, px.size(), p); fclose(p); fprintf(stderr, "t=%.2f  %.1f s\n", t, el() - s); } return 0; }
  int w = atoi(a[2]), h = w * 16 / 9, spp = atoi(a[3]), f0 = atoi(a[4]), f1 = atoi(a[5]); for (int f = f0; f < f1; f++) { double s = el(); renderFrame(f / FPS, w, h, spp, px); fwrite(px.data(), 1, px.size(), stdout); fflush(stdout); fprintf(stderr, "image %d  %.1f s\n", f, el() - s); } return 0;
}
