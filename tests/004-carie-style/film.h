// Le film, style « bloc au soleil » : plans, caméras, lumières, rendu, débruitage, étalonnage.
#pragma once
#include "jaw.h"
#include "micro.h"
#include <memory>
#include <chrono>
const F EDIT = 60.2917f, TOTAL = 67.2917f, FPS = 24;
struct CK { F t; V tg; F d, el, az, oy; };
inline Cam camKeys(const std::vector<CK> &K, F t, F ap = .005f, F fov = 26) { size_t i = 0; while (i + 2 < K.size() && t > K[i + 1].t) i++; const CK &a = K[i], &b = K[min(i + 1, K.size() - 1)]; F u = sst(0, 1, seg01(t, a.t, b.t)); if (K.size() == 2) u = seg01(t, a.t, b.t) * .6f + u * .4f; F d = expf(mix(logf(a.d), logf(b.d), u)); return lookCam(mix(a.tg, b.tg, u), d, mix(a.el, b.el, u), mix(a.az, b.az, u), fov, 0, mix(a.oy, b.oy, u), ap * d); }
// le décor : une couleur par série, qui change quand l'histoire bascule (attaque acide, douleur). Haut puis bas, en valeurs d'écran.
struct Sky { V a, b; }; inline V srgb(unsigned c) { return V(((c >> 16) & 255) / 255.f, ((c >> 8) & 255) / 255.f, (c & 255) / 255.f); } inline V lin(V c) { auto f = [](F u) { return u <= .04045f ? u / 12.92f : powf((u + .055f) / 1.055f, 2.4f); }; return V(f(c.x), f(c.y), f(c.z)); }
inline Sky skyAt(F t) {
  static const Sky BODY{srgb(0x1F6FD0), srgb(0x6FB6F2)}, ACID{srgb(0xE07A1E), srgb(0xF7BE62)}, PAIN{srgb(0xD23A34), srgb(0xF58A6E)};
  F a = max(sst(22.7f, 24.0f, t) * (1 - sst(32.0f, 33.2f, t)), sst(35.6f, 36.9f, t) * (1 - sst(39.52f, 39.88f, t))), p = sst(51.15f, 51.7f, t) * (1 - sst(54.02f, 54.38f, t));
  auto via = [&](V x, V m, V y) { return x * ((1 - a) * (1 - a)) + m * (2 * a * (1 - a)) + y * (a * a); }; Sky s{via(BODY.a, srgb(0xCF4AA8), ACID.a), via(BODY.b, srgb(0xF58CC0), ACID.b)};      // du bleu à l'ambre en passant par le rose, comme un couchant : jamais de gris
  s.a = mix(s.a, PAIN.a, p); s.b = mix(s.b, PAIN.b, p); return s; }
inline void sun(Scene &S, F t, V T, V dir, F D, F size, F e, F gy) {      // un soleil, petit et dur, et le ciel de la couleur du décor
  S.L.clear(); S.lsum = 0; dir = norm(dir); S.light(quad(T + dir * D, T, size, size, V(1.f, .93f, .80f) * (e * D * D / (size * size)))); S.light(quad(T + norm(V(-.30f, .62f, 1.f)) * D * 1.3f, T, D * .42f, D * .30f, V(1.f, .985f, .95f) * 9.f)); Sky k = skyAt(t); V a = lin(k.a), b = lin(k.b); S.gcol = b; S.gy = gy; S.amb = mix(V(.29f), mix(a, b, .6f) * .8f, .40f); CHALK = mix(a, b, .35f); S.scol = mix(a, b, .5f); }
struct Layer { std::unique_ptr<Scene> s; std::function<Cam(F)> cam; F w; };
inline F beat(F t) { if (t < 51.15f) return 0; F u = fmodf(t - 51.2f + 6.2f, .62f); return max(expf(-u / .10f), .6f * expf(-fabsf(u - .22f) / .07f)); }
inline F hz(F x) { return x; }

inline Cam camOf(int sh, F t) {
  V P(PX, JD.ytop + .02f, PZ);
  switch (sh) {
    case 0: return camKeys({{0, P + V(.03f, -.02f, 0), 4.9f, 46, -16, -.165f}, {3.6f, P + V(.03f, -.05f, 0), 5.6f, 41, -4, -.158f}}, t, .0025f);
    case 1: return camKeys({{3.1f, V(0, -.62f, .2f), 13.6f, 15, -34, -.040f}, {4.5f, V(0, -.62f, .2f), 12.6f, 12, -24, -.040f}, {7.8f, V(0, -.50f, .1f), 11.4f, 8, -10, -.040f}, {8.75f, V(-.62f, .5f, PZ), .8f, 3, 0, 0}}, t, .0022f);
    case 2: return camKeys({{8.2f, V(0, -2.7f, -1.6f), 27.f, 15, -40, -.075f}, {12.9f, V(0, -2.3f, -1.6f), 24.f, 19, -27, -.075f}, {14.0f, V(0, -.6f, -1.6f), 19.f, 17, -22, -.085f}, {17.9f, V(0, -.4f, -1.4f), 16.5f, 13, -14, -.085f}, {22.6f, V(.1f, -.1f, -1.f), 14.5f, 11, -4, -.085f}, {24.0f, V(.1f, -.4f, -.8f), 13.6f, 9, 0, -.085f}, {28.2f, V(.1f, -.5f, -.6f), 11.6f, 11, 7, -.085f}, {31.9f, V(0, -.3f, -.5f), 12.0f, 11, 3, -.085f}, {35.2f, V(0, -.2f, -.6f), 13.2f, 10, -7, -.085f}, {36.6f, V(0, -.5f, -1.f), 16.f, 14, -13, -.085f}, {40.2f, V(0, -.9f, -.9f), 13.5f, 17, 2, -.085f}}, t, .0025f);
    case 3: return camKeys({{39.4f, P + V(.02f, 0, 0), 5.2f, 44, -14, -.13f}, {44.f, P + V(.02f, -.02f, 0), 4.0f, 48, 4, -.11f}}, t, .0025f);
    case 4: return camKeys({{43.5f, V(PX + .05f, .02f, PZ), 8.6f, 7, -20, -.075f}, {49.1f, V(PX + .05f, .10f, PZ), 6.9f, 5, -7, -.075f}, {54.4f, V(0, .0f, PZ), 6.7f, 4, 7, -.075f}}, t, .0022f);
    case 5: return camKeys({{53.8f, V(0, -.55f, .1f), 13.8f, 18, 32, -.075f}, {57.f, V(.02f, .0f, .1f), 9.4f, 34, 8, -.10f}, {60.3f, P + V(.03f, -.02f, 0), 4.9f, 46, -12, -.16f}}, t, .0025f);
    default: { F u = t - EDIT; F k = eout(clampf(u / 7)); return lookCam(V(0, .15f, 0), 22.6f - .8f * k, 11, 34 - 8 * k, 26, 0, .035f, .02f); }
  }
}
inline void addLayer(std::vector<Layer> &O, int sh, F t, F w) {
  if (w <= .001f) return; Layer l; l.w = w; l.cam = [sh](F q) { return camOf(sh, q); };
  if (sh == 2) {
    auto m = std::make_unique<MicroScene>(); m->setup(t); sun(*m, t, V(0, -1, -1.5f), V(-.62f, .85f, .62f), 26, 2.6f, 3.5f, MicroScene::MY); l.s = std::move(m);
  } else {
    auto m = std::make_unique<JawScene>(); JawScene &S = *m; V dir(-.60f, .80f, .62f);
    if (sh == 0) { S.D = {1, 1, 1, 0, 0}; S.ivory = .7f; sugarOn(S, 420, t, .2f, 3.6f, 21); }
    if (sh == 1) { F k = eio(seg01(t, 4.15f, 5.5f)); if (t > 4.1f) S.pc = {{-9, PZ, V(0)}, {PZ, 9, V(3.9f * k * k, 0, .55f * sst(0, .35f, k))}}; if (t > 5.5f) S.pc.pop_back(); F q = R01(t, 5.55f, 6.0f); S.ck = {0, 0, q, q, q}; }
    if (sh == 3) { S.D.ws = R01(t, 40.0f, 41.3f); S.D.hole = t < 41.88f ? 0 : .55f * eout(seg01(t, 41.88f, 42.05f)) + .45f * R01(t, 42.05f, 43.2f); S.ivory = 1.25f; }
    if (sh == 4) { S.pc = {{-9, PZ, V(0)}}; F k = R01(t, 44.4f, 48.9f); S.D = {1, 1, mix(.12f, 1.f, k), R01(t, 49.7f, 51.1f), 0}; S.D.pain = R01(t, 51.0f, 51.6f) * (.30f + .9f * beat(t)); F q = R01(t, 44.9f, 45.4f), q2 = R01(t, 49.15f, 49.7f); S.ck = {0, q, q2, q * (1 - q2), q}; dir = V(-.62f, .62f, .80f); }
    if (sh == 5) { S.D = {1, 1, 1, 1, 0}; S.ivory = .7f; sugarOn(S, 420, t - 60.2917f, -.0f, .0f, 21); }
    if (sh == 6) { S.D = {1, 1, 1, 1, 0}; F u = t - EDIT, k = eio(seg01(u, .35f, 2.0f)), g = R01(u, .05f, .55f); S.pc = {{-9, PZ - .13f, V(0, 0, -.05f * g)}, {PZ - .13f, PZ, V(0, 1.72f * k, 0)}, {PZ, 9, V(0, 0, .05f * g)}}; }
    sun(S, t, V(0, -.2f, 0), dir, 14, sh == 0 || sh == 3 ? 1.1f : 1.5f, 3.5f, BY); S.prep(); l.s = std::move(m);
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
    par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; const Px &g = G[i]; F v = 0, vw = 0; for (int b = -1; b < 2; b++) for (int a = -1; a < 2; a++) { int X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; F q = (a ? 1 : 2) * (b ? 1 : 2); v += q * var[Y * w + X]; vw += q; } F gz = 1 / max(g.nv, .05f), sd = sl * sqrtf(v / vw) + 1e-4f, li = lum(c[i]); V s(0); F sw = 0, sv = 0;
      for (int b = -2; b < 3; b++) for (int a = -2; a < 3; a++) { int X = x + a * st, Y = y + b * st; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; int j = Y * w + X; const Px &q = G[j]; F nd = max(0.f, dot(g.n, q.n)); F e = K[abs(a)] * K[abs(b)]; if (i != j) { e *= powf(nd, nn) * expf(-fabsf(g.z - q.z) / ((.012f * g.z * st / 4 + .004f * g.z + 1e-4f) * gz) - fabsf(lum(c[j]) - li) / sd - fabsf(g.id - q.id) * 4); } s += c[j] * e; sv += var[j] * e * e; sw += e; } o[i] = s / sw; ov[i] = sv / (sw * sw); } }); c.swap(o); var.swap(ov); }
}
inline V tone(V c) {     // courbe de film : pied doux, épaule longue, légère désaturation des hautes lumières
  F m = lum(c); c = mix(c, V(m), .18f * sst(.6f, 6.f, m)); auto f = [](F x) { x *= .92f; return clampf((x * (2.51f * x + .03f)) / (x * (2.43f * x + .59f) + .14f)); }; return V(f(c.x), f(c.y), f(c.z)); }
inline void renderLayer(Layer &l, F t, int w, int h, int spp, Buf &out, std::vector<F> &cov) {
  Scene &S = *l.s; std::vector<Px> G(w * h); Cam c0 = l.cam(t - .2f / FPS), c1 = l.cam(t + .2f / FPS), cm = l.cam(t); F eps = 2.5e-4f * cm.focus / 4; bool micro = cm.focus > 9.9f && dynamic_cast<MicroScene *>(&S); if (micro) eps = 1.6e-3f; else eps = clampf(eps, 5e-4f, 1.2e-3f); uint32_t fs = hu((uint32_t)(t * 24 + .5f) + 991);
  par((h + 7) / 8, [&](int B) { for (int y = B * 8; y < min(h, B * 8 + 8); y++) for (int x = 0; x < w; x++) { Px &o = G[y * w + x]; memset(&o, 0, sizeof o); F m1 = 0, m2 = 0; uint32_t ps = hu(hu(y * w + x) ^ fs);
    for (int i = 0; i < spp; i++) { Smp s(ps, i); F a, b, u, v; s.two(a, b); s.two(u, v); F tm = s.one() - .5f; F k = tm + .5f; Cam c = c0; c.p = mix(c0.p, c1.p, k); c.x = norm(mix(c0.x, c1.x, k)); c.y = norm(mix(c0.y, c1.y, k)); c.z = norm(mix(c0.z, c1.z, k)); c.oy = mix(c0.oy, c1.oy, k); c.focus = mix(c0.focus, c1.focus, k); c.ap = c0.ap;
      a = a < .5f ? sqrtf(2 * a) - 1 : 1 - sqrtf(2 - 2 * a); b = b < .5f ? sqrtf(2 * b) - 1 : 1 - sqrtf(2 - 2 * b); F px = ((x + .5f + a * .62f) / h * 2 - (F)w / h), py = 1 - (y + .5f + b * .62f) / h * 2; py -= c.oy * 2; V d = c.z * c.f + c.x * px + c.y * py; V q = c.p + d * (c.focus / c.f); F r = c.ap * sqrtf(u), ph = TAU * v; V o2 = c.p + c.x * (r * cosf(ph)) + c.y * (r * sinf(ph));
      Px z; memset(&z, 0, sizeof z); trace(S, Ray{o2, norm(q - o2), tm * .3f / FPS}, s, z, eps); if (!(z.z >= 0 && z.z < 1e9f && mxc(z.alb) < 1e6f && dot(z.n, z.n) < 1e6f && lum(z.dif) < 1e9f && lum(z.spc) < 1e9f)) { z = Px(); z.alb = V(.5f); z.n = V(0, 0, 1); z.z = o.z / max(i, 1); z.id = o.id / max(i, 1); } o.cv += z.cv; o.gf += z.gf; o.gs += z.gs; o.nv += z.nv; o.dif += z.dif; o.spc += z.spc; o.alb += z.alb; o.n += z.n; o.z += z.z; o.id += z.id; F L = lum(z.dif); m1 += L; m2 += L * L; F Q = lum(z.spc); o.c.x += Q; o.c.y += Q * Q; }
    F iv = 1.f / spp; o.dif = o.dif * iv; o.spc = o.spc * iv; o.alb = o.alb * iv; o.n = o.n * iv; o.z *= iv; o.id *= iv; o.nv = o.nv > 0 ? o.nv * iv : 1; m1 *= iv; m2 *= iv; o.var = max(0.f, m2 - m1 * m1) * iv; o.c.x *= iv; o.c.y = max(0.f, o.c.y * iv - o.c.x * o.c.x) * iv; o.c.z *= iv; } });
  F iv0 = 1.f / spp; Buf D(w * h), P(w * h); std::vector<F> vd(w * h), vs(w * h); cov.assign(w * h, 0);
  par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; Px &o = G[i]; V a = o.alb + V(.02f); if (!(mxc(o.dif) < 1e9f)) o.dif = V(0); if (!(mxc(o.spc) < 1e9f)) o.spc = V(0); if (!(o.var < 1e12f)) o.var = 0; if (!(o.c.y < 1e12f)) o.c.y = 0; D[i] = o.dif / a; F la = lum(a); vd[i] = o.var / (la * la); P[i] = o.spc; vs[i] = o.c.y; cov[i] = o.cv * iv0; o.n = norm(o.n + V(0, 0, 1e-5f)); } });
  atrous(D, vd, G, w, h, 5, 4.f, 48); atrous(P, vs, G, w, h, 4, 3.2f, 40);
  // l'ombre portée au sol, lissée à part
  std::vector<F> gf(w * h), gs(w * h), g2(w * h); for (int i = 0; i < w * h; i++) gf[i] = G[i].gf * iv0, gs[i] = G[i].gs * iv0;
  for (int k = 0; k < 4; k++) { int st = 1 << k; F tol = .5f / (1 + k * .8f); par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; if (gf[i] <= 0) { g2[i] = 0; continue; } F a = gs[i] / gf[i], s = 0, q = 0; for (int b = -2; b < 3; b++) for (int c = -2; c < 3; c++) { int X = x + c * st, Y = y + b * st; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; int j = Y * w + X; if (gf[j] <= 0) continue; F e = gf[j] * expf(-(b * b + c * c) * .35f) * expf(-fabsf(gs[j] / gf[j] - a) / tol); s += gs[j] / gf[j] * e; q += e; } g2[i] = s / max(q, 1e-6f) * gf[i]; } }); gs.swap(g2); }
  V sh = lin(skyAt(t).a) * .10f; out.assign(w * h, V(0)); par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; out[i] = D[i] * (G[i].alb + V(.02f)) + P[i] + sh * gs[i]; cov[i] += gf[i] - gs[i]; } });
}
// image : en haut la scène prémultipliée (valeurs d'écran), en bas la part de décor visible. text.py pose le décor et les mots derrière la scène.
inline void renderFrame(F t, int w, int h, int spp, std::vector<unsigned char> &px) {
  auto O = layers(t); Buf acc(w * h, V(0)); std::vector<F> cv(w * h, 0); F sw = 0; for (auto &l : O) { Buf b; std::vector<F> c; int n = spp; if (O.size() > 1) n = max(8, spp / 2); renderLayer(l, t, w, h, n, b, c); for (size_t i = 0; i < b.size(); i++) acc[i] += b[i] * l.w, cv[i] += c[i] * l.w; sw += l.w; } for (int i = 0; i < w * h; i++) acc[i] = acc[i] / max(sw, .001f), cv[i] = clampf(cv[i] / max(sw, .001f));
  px.resize(w * h * 6); uint32_t fs = hu((uint32_t)(t * 24 + .5f) * 7 + 3); par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; F a = max(1 - cv[i], min(1.f, mxc(acc[i]))); V c = a > 1e-4f ? tone(acc[i] / a) : V(0); F g = (h1(x, y, fs & 0xffff) + h1(x, y, (fs >> 8) & 0xffff) - 1) * .8f;
    for (int k = 0; k < 3; k++) { F v = c[k] <= .0031308f ? 12.92f * c[k] : 1.055f * powf(c[k], 1 / 2.4f) - .055f; px[i * 3 + k] = clampf(v * a * 255 + g * a + .5f, 0, 255); px[(w * h + i) * 3 + k] = clampf(cv[i] * 255 + .5f, 0, 255); } } });
}
int main(int n, char **a) {
  auto T0 = std::chrono::steady_clock::now(); auto el = [&] { return std::chrono::duration<double>(std::chrono::steady_clock::now() - T0).count(); }; std::string mode = n > 1 ? a[1] : ""; if (mode != "sky") JD.build(); fprintf(stderr, "grilles %.1f s, fond du sillon y=%.3f\n", el(), JD.ytop);
  if (mode == "sky") { printf("["); int N = (int)(TOTAL * FPS + .5f); for (int f = 0; f < N; f++) { Sky k = skyAt(f / FPS); printf("%s[%.4f,%.4f,%.4f,%.4f,%.4f,%.4f]", f ? "," : "", k.a.x, k.a.y, k.a.z, k.b.x, k.b.y, k.b.z); } printf("]\n"); return 0; }
  // still <dossier> <largeur> <spp> t1 t2 ... | film <largeur> <spp> <image de début> <image de fin> (rgb brut sur la sortie)
  std::vector<unsigned char> px; if (mode == "still") { int w = atoi(a[3]), h = w * 16 / 9, spp = atoi(a[4]); for (int i = 5; i < n; i++) { double s = el(); F t = roundf(atof(a[i]) * FPS) / FPS; renderFrame(t, w, h, spp, px); char fn[256]; snprintf(fn, 256, "%s/f_%06.3f.ppm", a[2], t); FILE *p = fopen(fn, "wb"); fprintf(p, "P6\n%d %d\n255\n", w, h * 2); fwrite(px.data(), 1, px.size(), p); fclose(p); fprintf(stderr, "t=%.2f  %.1f s\n", t, el() - s); } return 0; }
  int w = atoi(a[2]), h = w * 16 / 9, spp = atoi(a[3]), f0 = atoi(a[4]), f1 = atoi(a[5]); for (int f = f0; f < f1; f++) { double s = el(); renderFrame(f / FPS, w, h, spp, px); fwrite(px.data(), 1, px.size(), stdout); fflush(stdout); fprintf(stderr, "image %d  %.1f s\n", f, el() - s); } return 0;
}
