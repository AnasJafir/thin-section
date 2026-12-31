// Moteur de rendu : lancer de chemins (path tracing) sur processeur, écrit de zéro, sans aucune bibliothèque. Rien ici ne dépend d'un film ni de la charte.
#pragma once
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <algorithm>
#include <functional>
#include <thread>
#include <atomic>
#include <string>
#include <array>
using std::min; using std::max;
typedef float F;
inline bool LITE = false;      // vrai quand on ne veut que la position des repères
const F PI = 3.14159265f, TAU = 6.2831853f, INF = 1e20f;

template <class Fn> inline void par(int n, Fn f);
struct V { F x, y, z; V() : x(0), y(0), z(0) {} V(F a) : x(a), y(a), z(a) {} V(F a, F b, F c) : x(a), y(b), z(c) {} F operator[](int i) const { return (&x)[i]; } F &operator[](int i) { return (&x)[i]; } };
inline V operator+(V a, V b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); } inline V operator-(V a, V b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); }
inline V operator*(V a, V b) { return V(a.x * b.x, a.y * b.y, a.z * b.z); } inline V operator/(V a, V b) { return V(a.x / b.x, a.y / b.y, a.z / b.z); }
inline V operator*(V a, F b) { return V(a.x * b, a.y * b, a.z * b); } inline V operator*(F b, V a) { return a * b; } inline V operator/(V a, F b) { return a * (1.f / b); }
inline V operator-(V a) { return V(-a.x, -a.y, -a.z); } inline V &operator+=(V &a, V b) { a = a + b; return a; } inline V &operator*=(V &a, V b) { a = a * b; return a; }
inline F dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; } inline F len(V a) { return sqrtf(dot(a, a)); } inline V norm(V a) { return a / max(len(a), 1e-12f); }
inline V cross(V a, V b) { return V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
inline F lum(V c) { return .2126f * c.x + .7152f * c.y + .0722f * c.z; } inline F mxc(V c) { return max(c.x, max(c.y, c.z)); }
inline F clampf(F x, F a = 0, F b = 1) { return x < a ? a : x > b ? b : x; } inline F mix(F a, F b, F k) { return a + (b - a) * k; } inline V mix(V a, V b, F k) { return a + (b - a) * k; }
inline F sst(F a, F b, F x) { F t = clampf((x - a) / (b - a)); return t * t * (3 - 2 * t); }
inline F smin(F a, F b, F k) { F h = max(k - fabsf(a - b), 0.f) / k; return min(a, b) - h * h * k * .25f; } inline F smax(F a, F b, F k) { return -smin(-a, -b, k); }
inline V hex(unsigned c) { auto f = [](F u) { return u <= .04045f ? u / 12.92f : powf((u + .055f) / 1.055f, 2.4f); }; return V(f(((c >> 16) & 255) / 255.f), f(((c >> 8) & 255) / 255.f), f((c & 255) / 255.f)); }
inline F gauss(F x) { return expf(-x * x); }

// ── hasard, bruit
inline uint32_t hu(uint32_t x) { x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; x ^= x >> 16; return x; }
inline uint32_t hu3(int x, int y, int z) { return hu(x * 73856093u ^ hu(y * 19349663u ^ hu(z * 83492791u + 17u))); }
inline F h1(int a, int b = 0, int c = 0) { return (hu3(a, b, c) >> 8) * (1.f / 16777216.f); }
inline F vnoise(V p) {   // bruit de valeur, -1..1
  F fx = floorf(p.x), fy = floorf(p.y), fz = floorf(p.z); int X = (int)fx, Y = (int)fy, Z = (int)fz; F u = p.x - fx, v = p.y - fy, w = p.z - fz;
  u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); w = w * w * w * (w * (w * 6 - 15) + 10);
  F a = mix(mix(h1(X, Y, Z), h1(X + 1, Y, Z), u), mix(h1(X, Y + 1, Z), h1(X + 1, Y + 1, Z), u), v), b = mix(mix(h1(X, Y, Z + 1), h1(X + 1, Y, Z + 1), u), mix(h1(X, Y + 1, Z + 1), h1(X + 1, Y + 1, Z + 1), u), v);
  return mix(a, b, w) * 2 - 1;
}
inline F fbm(V p, int o = 4) { F s = 0, a = .5f; for (int i = 0; i < o; i++) { s += a * vnoise(p); p = V(p.y * 2.03f + 7.1f, p.z * 2.01f - 3.7f, p.x * 2.05f + 1.3f); a *= .5f; } return s; }
inline V bumpN(V n, V p, F f, F amp, int o = 2) { F e = .25f / f, c = fbm(p * f, o); V g((fbm((p + V(e, 0, 0)) * f, o) - c) / (e * f), (fbm((p + V(0, e, 0)) * f, o) - c) / (e * f), (fbm((p + V(0, 0, e)) * f, o) - c) / (e * f)); g = g - n * dot(g, n); return norm(n - g * amp); }
inline F worley(V p, F &id) { F b = 9, b2 = 9; int X = floorf(p.x), Y = floorf(p.y), Z = floorf(p.z); for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) for (int k = -1; k < 2; k++) { V c(X + i + h1(X + i, Y + j, Z + k), Y + j + h1(X + i + 91, Y + j, Z + k), Z + k + h1(X + i, Y + j + 57, Z + k)); F d = dot(c - p, c - p); if (d < b) { b2 = b; b = d; id = h1(X + i, Y + j, Z + k + 33); } else if (d < b2) b2 = d; } return sqrtf(b2) - sqrtf(b); }

struct Smp {             // suites (0,2) brouillées pour les premières dimensions
  uint32_t px, i, d; Smp(uint32_t p, uint32_t s) : px(p), i(s), d(0) {}
  static uint32_t rev(uint32_t b) { b = (b << 16) | (b >> 16); b = ((b & 0x00ff00ff) << 8) | ((b & 0xff00ff00) >> 8); b = ((b & 0x0f0f0f0f) << 4) | ((b & 0xf0f0f0f0) >> 4); b = ((b & 0x33333333) << 2) | ((b & 0xcccccccc) >> 2); return ((b & 0x55555555) << 1) | ((b & 0xaaaaaaaa) >> 1); }
  void two(F &a, F &b) {
    uint32_t s = hu(px + 0x9e3779b9u * ++d), k = i ^ (hu(s) & 63u), r1 = hu(s ^ 0x51ab), r2 = hu(s ^ 0xc3d7);
    if (d > 14) { uint32_t q = hu(s ^ hu(i + 77)); a = (q >> 8) * (1.f / 16777216.f); b = (hu(q) >> 8) * (1.f / 16777216.f); return; }
    uint32_t x = rev(k) ^ r1, y = r2; for (uint32_t v = 1u << 31, n = k; n; n >>= 1, v ^= v >> 1) if (n & 1) y ^= v;
    a = (x >> 8) * (1.f / 16777216.f); b = (y >> 8) * (1.f / 16777216.f);
  }
  F one() { F a, b; two(a, b); return a; }
};

struct Ray { V o, d; F time; };
enum { DIFF, SSS, GLASS, GEL };
struct Mat { V alb = V(.5f), emis = V(0); F rough = .5f, f0 = .04f; int kind = DIFF; F mfp = .03f; V nb = V(0); F tr = 0; F ras = 1; };  // nb : normale avec relief ; tr : part transmise (cristaux) ; ras : force du reflet rasant (moins de 1 pour la peau, le tissu, la terre)
struct Hit { F t = INF; V p, n; int obj = -1; int sub = -1; int flag = 0; };
struct Light { V c, u, v, n, e; F area, pw; };
inline Light quad(V c, V to, F w, F h, V e, F roll = 0) { Light L; L.c = c; L.n = norm(to - c); V up = fabsf(L.n.y) > .95f ? V(0, 0, 1) : V(0, 1, 0); V a = norm(cross(up, L.n)), b = cross(L.n, a); V ua = a * cosf(roll) + b * sinf(roll), ub = b * cosf(roll) - a * sinf(roll); L.u = ua * (w / 2); L.v = ub * (h / 2); L.e = e; L.area = w * h; L.pw = lum(e) * L.area; return L; }

struct Cam { V p, x, y, z; F f, focus, ap; F ox, oy; };
inline Cam lookCam(V tgt, F d, F el, F az, F fov, F ox, F oy, F ap, F focus = -1) {     // el, az en degrés ; ox, oy décalage image (fraction de la hauteur)
  F E = el * PI / 180, A = az * PI / 180; Cam c; c.p = tgt + V(cosf(E) * sinf(A), sinf(E), cosf(E) * cosf(A)) * d; c.z = norm(tgt - c.p); c.x = norm(cross(c.z, V(0, 1, 0))); c.y = cross(c.x, c.z); c.f = 1 / tanf(fov * PI / 360); c.focus = focus > 0 ? focus : d; c.ap = ap; c.ox = ox; c.oy = oy; return c;
}
struct Fog { V e; F a; };

struct Scene {
  std::vector<Light> L; F lsum = 0; V amb = V(.03f); V bgc = V(1); F fogOn = 0;
  void light(Light l) { L.push_back(l); lsum += l.pw; }
  virtual ~Scene() {}
  virtual void hit(const Ray &r, Hit &h) = 0;
  virtual bool occ(const Ray &r, F tm) { Hit h; h.t = tm; hit(r, h); return h.obj >= 0; }
  virtual F sdf(int obj, int sub, V p, F time) { return 1; }
  virtual V sdfN(int obj, int sub, V p, F time) { F e = .002f; F d = sdf(obj, sub, p, time); return norm(V(sdf(obj, sub, p + V(e, 0, 0), time) - d, sdf(obj, sub, p + V(0, e, 0), time) - d, sdf(obj, sub, p + V(0, 0, e), time) - d)); }
  virtual void shade(const Ray &r, Hit &h, Mat &m) = 0;
  virtual V env(V d) { F k = d.y * .5f + .5f; return amb * (.35f + 1.3f * k); }
  virtual V fog(const Ray &r, F t, F &trans, Smp &s) { trans = 1; return V(0); }
};

struct Px { V c, alb, dif, n; F z = 0, var = 0, id = 0; V spc; F vu = 0; };      // couleur diffuse (avec albédo), albédo, reflets et émission

inline void basis(V n, V &t, V &b) { F s = n.z >= 0 ? 1.f : -1.f, a = -1 / (s + n.z), c = n.x * n.y * a; t = V(1 + s * n.x * n.x * a, s * c, -s * n.x); b = V(c, s + n.y * n.y * a, -n.y); }
inline V cosDir(V n, F u, F v) { V t, b; basis(n, t, b); F r = sqrtf(u), p = TAU * v; return norm(t * (r * cosf(p)) + b * (r * sinf(p)) + n * sqrtf(max(0.f, 1 - u))); }
inline V sphDir(F u, F v) { F z = 1 - 2 * u, r = sqrtf(max(0.f, 1 - z * z)); return V(r * cosf(TAU * v), r * sinf(TAU * v), z); }
inline F fres(F f0, F c) { F k = 1 - clampf(c); return f0 + (1 - f0) * k * k * k * k * k; }
inline V ggx(V wo, V n, F a, F u, F v, F &w) {   // réflexion GGX, normales visibles
  V t, b; basis(n, t, b); V o(dot(wo, t), dot(wo, b), max(dot(wo, n), 1e-3f)); V vh = norm(V(a * o.x, a * o.y, o.z)); V T1, T2; basis(vh, T1, T2);
  F r = sqrtf(u), ph = TAU * v, t1 = r * cosf(ph), t2 = r * sinf(ph), s = .5f * (1 + vh.z); t2 = (1 - s) * sqrtf(max(0.f, 1 - t1 * t1)) + s * t2;
  V nh = T1 * t1 + T2 * t2 + vh * sqrtf(max(0.f, 1 - t1 * t1 - t2 * t2)); V h = norm(V(a * nh.x, a * nh.y, max(0.f, nh.z))); V l = h * (2 * dot(o, h)) - o;
  if (l.z <= 0) { w = 0; return n; } F G = 2 / (1 + sqrtf(1 + a * a * (1 - l.z * l.z) / (l.z * l.z))); w = G; return norm(t * l.x + b * l.y + n * l.z);
}
inline F hitLight(const Light &l, const Ray &r) { F c = dot(r.d, l.n); if (c > -1e-5f) return INF; F t = dot(l.c - r.o, l.n) / c; if (t < 1e-4f) return INF; V q = r.o + r.d * t - l.c; F a = dot(q, l.u) / dot(l.u, l.u), b = dot(q, l.v) / dot(l.v, l.v); if (fabsf(a) > 1 || fabsf(b) > 1) return INF; return t; }
inline V direct(Scene &S, V p, V n, F time, Smp &s, F eps) {
  if (S.L.empty()) return V(0);
  F u, v; s.two(u, v); F k = s.one() * S.lsum; size_t i = 0; for (; i + 1 < S.L.size() && k >= S.L[i].pw; i++) k -= S.L[i].pw; const Light &l = S.L[i];
  V q = l.c + l.u * (2 * u - 1) + l.v * (2 * v - 1), d = q - p; F D = len(d); d = d / D; F c = dot(n, d), cl = -dot(d, l.n); if (c <= 0 || cl <= 0) return V(0);
  Ray r{p + n * eps, d, time}; if (S.occ(r, D * .999f)) return V(0);
  return l.e * (c * cl / (D * D) * l.area / PI * S.lsum / l.pw);
}

inline void trace(Scene &S, Ray r, Smp &s, Px &o, F eps, int maxB = 4) {
  V T(1); bool spec = true, first = true; int chan = 0; V Lc(0); V A(0); bool aov = false; F gz = 0, zc = 0;      // zc : chemin déjà fait à travers les voiles (sinon le débruiteur croit que la profondeur saute)
  V gn(0, 1, 0);
  auto addL = [&](V c) { F m = mxc(c); if (!(m >= 0 && m < 1e9f)) return; F lim = first ? 40.f : 10.f; if (m > lim) c = c * (lim / m); if (chan == 0) o.spc += c; else o.dif += c; };
  for (int b = 0; b < maxB; b++) {
    if (!(dot(r.d, r.d) > .5f && dot(r.d, r.d) < 2 && dot(r.o, r.o) < 1e8f)) break; Hit h; S.hit(r, h); F tl = INF; int li = -1; for (size_t i = 0; i < S.L.size(); i++) { F t = hitLight(S.L[i], r); if (t < tl) tl = t, li = i; }
    if (S.fogOn > 0 && b == 0) { F tr = 1; V e = S.fog(r, min(h.t, 60.f), tr, s); addL(e); T = T * tr; }
    if (li >= 0 && tl < h.t && b > 0) { if (spec) addL(T * S.L[li].e); break; }
    if (h.obj < 0) { if (b == 0) o.z += 1e3f, o.vu += (T.x + T.y + T.z) / 3; else addL(T * S.env(r.d)); break; }
    h.p = r.o + r.d * h.t; Mat m; m.nb = h.n; S.shade(r, h, m); V n = m.nb, wo = -r.d; if (dot(n, wo) < .02f) n = norm(n + wo * (.03f - dot(n, wo)));
    if (mxc(m.emis) > 0) addL(T * m.emis);
    if (!aov && m.kind != GEL) { aov = true; o.n += h.n; o.z += zc + h.t; o.id += h.obj; o.alb += m.kind == GLASS ? V(1) : m.alb; }
    if (m.kind == GLASS) {                                   // cristal : reflet, ou passage avec réfraction
      F c = dot(r.d, h.n); bool in = c < 0; V nn = in ? h.n : -h.n; c = fabsf(c); F eta = in ? 1 / 1.5f : 1.5f, k = 1 - eta * eta * (1 - c * c), Fr = 1; if (k > 0) { F r0 = .04f, cc = in ? c : sqrtf(k); Fr = fres(r0, cc); }
      if (s.one() < Fr) { r.d = r.d + nn * (2 * c); r.o = h.p + nn * eps; } else {
        if (in && s.one() > m.tr) { T *= m.alb; addL(T * direct(S, h.p, nn, r.time, s, eps)); F u, v; s.two(u, v); r.d = cosDir(nn, u, v); r.o = h.p + nn * eps; spec = false; first = false; continue; }
        r.d = norm(r.d * eta + nn * (eta * c - sqrtf(k))); r.o = h.p - nn * eps; T *= mix(V(1), m.alb, .15f); }
      spec = true; continue;
    }
    if (m.kind == GEL) {                                     // voile humide : reflet, un peu de brume, sinon on traverse
      if (b == 0) { gz = h.t; gn = h.n; o.spc += T * m.alb * (direct(S, h.p, n, r.time, s, eps) + S.env(n)) * m.tr; T = T * (1 - m.tr); }      // la brume du voile, sans tirage au sort
      F Fr = dot(r.d, h.n) < 0 ? fres(.03f, dot(n, wo)) : 0;
      if (b == 0) { Ray q{h.p + h.n * eps, r.d + n * (2 * dot(n, wo)), r.time}; F tl = INF; int li = -1; for (size_t i = 0; i < S.L.size(); i++) { F t = hitLight(S.L[i], q); if (t < tl) tl = t, li = i; } o.spc += T * Fr * (li >= 0 ? V(min(S.L[li].e.x, 9.f), min(S.L[li].e.y, 9.f), min(S.L[li].e.z, 9.f)) * (S.occ(q, tl) ? 0.f : 1.f) : S.env(q.d)); T = T * (1 - Fr); }      // le reflet du voile, sans tirage au sort
      else if (s.one() < Fr) { r.d = r.d + n * (2 * dot(n, wo)); r.o = h.p + h.n * eps; spec = true; first = false; continue; }
      zc += h.t + eps * 3; if (b > 0) T *= mix(V(1), m.alb, m.tr);
      r.o = h.p + r.d * (eps * 3); continue; }
    F Fr = fres(m.f0, dot(n, wo)); Fr = m.f0 + (Fr - m.f0) * m.ras; F ps = clampf(Fr * 1.6f + .06f, .06f, .9f); if (m.f0 <= 0) ps = 0, Fr = 0;
    if (s.one() < ps) { F u, v, w; s.two(u, v); F a = max(m.rough * m.rough, .002f); V d = ggx(wo, n, a, u, v, w); if (w <= 0 || dot(d, h.n) <= 0) break; T = T * (Fr * w / ps); r.o = h.p + h.n * eps; r.d = d; spec = true; first = false; if (b > 1 && mxc(T) < .02f) break; continue; }
    T = T * ((1 - Fr) / (1 - ps)); if (chan == 0 && first) chan = 1; first = false;
    V p = h.p, nn = h.n;
    if (m.kind == SSS && b < 2) {                                   // marche aléatoire sous la surface
      V a = m.alb, al(1 - expf(-5.09406f * a.x + 2.61188f * a.x * a.x - 4.31805f * a.x * a.x * a.x), 1 - expf(-5.09406f * a.y + 2.61188f * a.y * a.y - 4.31805f * a.y * a.y * a.y), 1 - expf(-5.09406f * a.z + 2.61188f * a.z * a.z - 4.31805f * a.z * a.z * a.z));
      F u, v; s.two(u, v); V d = cosDir(-nn, u, v); p = p - nn * (eps * 1.5f); bool out = false; V W(1);
      for (int k = 0; k < 40 && !out; k++) {
        F q = -logf(max(1e-6f, 1 - s.one())) * m.mfp, g = 0;
        while (g < q) { F D = -S.sdf(h.obj, h.sub, p, r.time); if (D < eps * .2f && (k || g > m.mfp * .25f)) { out = true; break; } F st = min(max(D * .95f, 0.f) + eps * .5f, q - g); p = p + d * st; g += st; }
        if (out) break; W *= al; F w = mxc(W); if (w < .3f) { if (s.one() * .3f > w) break; W = W * (.3f / w); }
        s.two(u, v); d = sphDir(u, v);
      }
      if (!out) break; T *= W; nn = S.sdfN(h.obj, h.sub, p, r.time); p = p + nn * eps;
      addL(T * direct(S, p, nn, r.time, s, eps * 2));
    } else { T *= m.alb; nn = n; addL(T * direct(S, p, nn, r.time, s, eps * 2)); }
    F u, v; s.two(u, v); r.o = p + h.n * 0.f + nn * (eps * 2); r.d = cosDir(nn, u, v); spec = false;
    if (b >= 1) { F q = clampf(mxc(T) * 1.2f, .05f, 1); if (s.one() > q) break; T = T / q; }
  }
  if (!aov && o.z == 0) { o.z = gz > 0 ? gz : 1e2f; o.n = gn; o.alb = V(.8f); o.id = 2; }
}

// ── grille de distances
struct Grid {
  int nx, ny, nz; V o; F h; std::vector<F> d;
  template <class Fn> void build(V lo, V hi, F step, Fn f) {
    o = lo; h = step; nx = (hi.x - lo.x) / h + 2; ny = (hi.y - lo.y) / h + 2; nz = (hi.z - lo.z) / h + 2; d.resize((size_t)nx * ny * nz);
    std::atomic<int> k{0}; std::vector<std::thread> T; for (unsigned t = 0; t < std::thread::hardware_concurrency(); t++) T.emplace_back([&] { int z; while ((z = k++) < nz) for (int y = 0; y < ny; y++) for (int x = 0; x < nx; x++) d[((size_t)z * ny + y) * nx + x] = f(o + V(x, y, z) * h); }); for (auto &t : T) t.join();
  }
  F operator()(V p) const {
    if (d.empty() || !(dot(p, p) < 1e6f)) return 1; V q = (p - o) / h; F ex = 0; for (int i = 0; i < 3; i++) { F m = (i == 0 ? nx : i == 1 ? ny : nz) - 1.001f; if (q[i] < 0) { ex += q[i] * q[i]; q[i] = 0; } else if (q[i] > m) { ex += (q[i] - m) * (q[i] - m); q[i] = m; } }
    int x = q.x, y = q.y, z = q.z; F u = q.x - x, v = q.y - y, w = q.z - z; const F *a = &d[((size_t)z * ny + y) * nx + x], *b = a + (size_t)nx * ny;
    F r = mix(mix(mix(a[0], a[1], u), mix(a[nx], a[nx + 1], u), v), mix(mix(b[0], b[1], u), mix(b[nx], b[nx + 1], u), v), w); return ex > 0 ? max(r, 0.f) + sqrtf(ex) * h : r;
  }
};

// ── primitives et arbre de boîtes
enum { SPH, POLY };
struct Shape { std::vector<V> n; std::vector<F> d; F rad; };
struct Prim { int type = SPH; V c, vel; F r = 1; V ax = V(1, 0, 0), ay = V(0, 1, 0), az = V(0, 0, 1); V sc = V(1); int shape = 0, mat = 0; F seed = 0, k = 0; };
struct Bvh {
  std::vector<Prim> P; std::vector<Shape> S; struct N { V lo, hi; int a, b; }; std::vector<N> n; std::vector<int> ix;
  void bounds(const Prim &p, V &lo, V &hi) { F R = p.type == SPH ? p.r : p.r * S[p.shape].rad * mxc(p.sc); V e(fabsf(p.vel.x) * .5f + R, fabsf(p.vel.y) * .5f + R, fabsf(p.vel.z) * .5f + R); lo = p.c - e; hi = p.c + e; }
  int rec(int a, int b) {
    int me = n.size(); n.push_back({}); V lo(INF), hi(-INF); for (int i = a; i < b; i++) { V l, h; bounds(P[ix[i]], l, h); for (int k = 0; k < 3; k++) lo[k] = min(lo[k], l[k]), hi[k] = max(hi[k], h[k]); }
    n[me].lo = lo; n[me].hi = hi; if (b - a <= 3) { n[me].a = -a - 1; n[me].b = b; return me; }
    V e = hi - lo; int k = e.x > e.y ? (e.x > e.z ? 0 : 2) : (e.y > e.z ? 1 : 2); int m = (a + b) / 2; std::nth_element(ix.begin() + a, ix.begin() + m, ix.begin() + b, [&](int i, int j) { return P[i].c[k] < P[j].c[k]; });
    rec(a, m); int R = rec(m, b); n[me].a = me + 1; n[me].b = R; return me;
  }
  void build() { n.clear(); ix.resize(P.size()); for (size_t i = 0; i < P.size(); i++) ix[i] = i; if (P.size()) rec(0, P.size()); }
  V loc(const Prim &p, V q) const { return V(dot(q, p.ax) / p.sc.x, dot(q, p.ay) / p.sc.y, dot(q, p.az) / p.sc.z) / p.r; }
  bool isect(const Prim &p, const Ray &r, F &t, V &nn) const {
    V c = p.c + p.vel * r.time, q = r.o - c;
    if (p.type == SPH) { F b = dot(q, r.d), D = b * b - dot(q, q) + p.r * p.r; if (D < 0) return false; D = sqrtf(D); F u = -b - D; if (u < 1e-4f) u = -b + D; if (u < 1e-4f || u >= t) return false; t = u; nn = (q + r.d * u) / p.r; return true; }
    V o = loc(p, q), d = loc(p, r.d); F t0 = -INF, t1 = INF; int i0 = -1, i1 = -1; const Shape &s = S[p.shape];
    for (size_t i = 0; i < s.n.size(); i++) { F a = dot(s.n[i], d), b = s.d[i] - dot(s.n[i], o); if (fabsf(a) < 1e-9f) { if (b < 0) return false; continue; } F u = b / a; if (a < 0) { if (u > t0) t0 = u, i0 = i; } else if (u < t1) t1 = u, i1 = i; if (t0 > t1) return false; }
    F u = t0; int i = i0; if (u < 1e-4f) u = t1, i = i1; if (u < 1e-4f || u >= t || i < 0) return false; t = u; V m = s.n[i]; nn = norm(p.ax * (m.x / p.sc.x) + p.ay * (m.y / p.sc.y) + p.az * (m.z / p.sc.z)); return true;
  }
  bool hit(const Ray &r, Hit &h, int obj, bool any = false) const {
    if (n.empty()) return false; V iv(1 / (fabsf(r.d.x) > 1e-9f ? r.d.x : 1e-9f), 1 / (fabsf(r.d.y) > 1e-9f ? r.d.y : 1e-9f), 1 / (fabsf(r.d.z) > 1e-9f ? r.d.z : 1e-9f)); int st[64], sp = 0; st[sp++] = 0; bool f = false;
    auto bx = [&](const N &m) { F t0 = 0, t1 = h.t; for (int k = 0; k < 3; k++) { F a = (m.lo[k] - r.o[k]) * iv[k], b = (m.hi[k] - r.o[k]) * iv[k]; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); } return t0 <= t1 ? t0 : INF; };
    while (sp) { const N &m = n[st[--sp]]; if (bx(m) >= INF) continue; if (m.a < 0) { for (int i = -m.a - 1; i < m.b; i++) { V nn; if (isect(P[ix[i]], r, h.t, nn)) { h.n = nn; h.obj = obj; h.sub = ix[i]; f = true; if (any) return true; } } } else { F a = bx(n[m.a]), b = bx(n[m.b]); if (a < b) { if (b < INF) st[sp++] = m.b; st[sp++] = m.a; } else { if (a < INF) st[sp++] = m.a; if (b < INF) st[sp++] = m.b; } } }
    return f;
  }
  F sdf(int i, V p, F time) const { const Prim &q = P[i]; V d = p - q.c - q.vel * time; if (q.type == SPH) return len(d) - q.r; V o = loc(q, d); F m = -INF; const Shape &s = S[q.shape]; for (size_t k = 0; k < s.n.size(); k++) m = max(m, dot(s.n[k], o) - s.d[k]); return m * q.r * min(q.sc.x, min(q.sc.y, q.sc.z)); }
};
inline void rotP(Prim &p, F a, F b, F c) { F ca = cosf(a), sa = sinf(a), cb = cosf(b), sb = sinf(b), cc = cosf(c), sc = sinf(c); p.ax = V(cb * cc, sa * sb * cc + ca * sc, -ca * sb * cc + sa * sc); p.ay = V(-cb * sc, -sa * sb * sc + ca * cc, ca * sb * sc + sa * cc); p.az = V(sb, -sa * cb, ca * cb); }
inline Shape crystal(int seed) {     // un grain de sucre : prisme allongé aux arêtes biseautées
  Shape s; auto add = [&](V n, F d) { s.n.push_back(norm(n)); s.d.push_back(d); }; F j = .06f; int q = 0; auto r = [&] { return (h1(seed, q++, 5) - .5f) * 2 * j; };
  for (int i = -1; i < 2; i += 2) { add(V(i, r(), r()), .8f + r()); add(V(r(), i, r()), .62f + r()); add(V(r(), r(), i), 1.f + r()); }
  for (int i = -1; i < 2; i += 2) for (int k = -1; k < 2; k += 2) { add(V(i, k + r(), r()), .88f + r()); add(V(r(), i + r(), k), 1.02f + r()); } s.rad = 1.5f; return s;
}
template <class Fn> inline void par(int n, Fn f) { std::atomic<int> k{0}; std::vector<std::thread> T; for (unsigned i = 0; i < std::thread::hardware_concurrency(); i++) T.emplace_back([&] { int y; while ((y = k++) < n) f(y); }); for (auto &t : T) t.join(); }

// ── le temps : passages, départs et arrivées doux
inline F seg01(F t, F a, F b) { return clampf((t - a) / (b - a)); } inline F R01(F t, F a, F b) { return sst(a, b, t); }
inline F eout(F u) { return 1 - (1 - u) * (1 - u) * (1 - u); } inline F eio(F u) { return u < .5f ? 4 * u * u * u : 1 - powf(-2 * u + 2, 3) / 2; }
// caméra à étapes : instant, cible, distance, hauteur et tour en degrés, décalage de l'image
struct CK { F t; V tg; F d, el, az, oy; };
inline Cam camKeys(const std::vector<CK> &K, F t, F ap = .005f, F fov = 26) { size_t i = 0; while (i + 2 < K.size() && t > K[i + 1].t) i++; const CK &a = K[i], &b = K[min(i + 1, K.size() - 1)]; F u = sst(0, 1, seg01(t, a.t, b.t)); if (K.size() == 2) u = seg01(t, a.t, b.t) * .6f + u * .4f; F d = expf(mix(logf(a.d), logf(b.d), u)); return lookCam(mix(a.tg, b.tg, u), d, mix(a.el, b.el, u), mix(a.az, b.az, u), fov, 0, mix(a.oy, b.oy, u), ap * d); }
// une image PPM, pour les étiquettes imprimées
struct Img { int w = 0, h = 0; std::vector<unsigned char> d; bool load(const char *f) { FILE *p = fopen(f, "rb"); if (!p) return false; if (fscanf(p, "P6 %d %d 255", &w, &h) != 2) { fclose(p); return false; } fgetc(p); d.resize(w * h * 3); size_t n = fread(d.data(), 1, d.size(), p); fclose(p); return n == d.size(); } V at(F u, F v) const { F x = clampf(u) * (w - 1.001f), y = clampf(v) * (h - 1.001f); int i = x, j = y; auto g = [&](int a, int b) { const unsigned char *q = &d[(b * w + a) * 3]; return V(powf(q[0] / 255.f, 2.2f), powf(q[1] / 255.f, 2.2f), powf(q[2] / 255.f, 2.2f)); }; return mix(mix(g(i, j), g(i + 1, j), x - i), mix(g(i, j + 1), g(i + 1, j + 1), x - i), y - j); } };
