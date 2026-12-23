// Un terrain : une carte de hauteurs, creusée par des gouttes d'eau (ravines, éboulis), avec une forêt en option. Sert de forme() : (p.y - R(p.x, p.z)) * .5f
#pragma once
#include "engine.h"
struct Relief {
  int nx = 0, nz = 0; F x0, z0, h; std::vector<F> H, E, W; std::vector<F> veg;      // hauteurs, creusé (+) ou déposé (-), eau passée, forêt (0 à 1)
  template <class Fn> void build(F xa, F za, F xb, F zb, F pas, Fn f) { x0 = xa; z0 = za; h = pas; nx = (xb - xa) / h + 2; nz = (zb - za) / h + 2; H.resize((size_t)nx * nz); par(nz, [&](int z) { for (int x = 0; x < nx; x++) H[(size_t)z * nx + x] = f(x0 + x * h, z0 + z * h); }); E.assign(H.size(), 0); W.assign(H.size(), 0); veg.assign(H.size(), 0); }
  F lit(const std::vector<F> &a, F x, F z) const { F u = clampf((x - x0) / h, 0, nx - 1.001f), v = clampf((z - z0) / h, 0, nz - 1.001f); int i = u, j = v; u -= i; v -= j; const F *p = &a[(size_t)j * nx + i]; return mix(mix(p[0], p[1], u), mix(p[nx], p[nx + 1], u), v); }
  F operator()(F x, F z) const { return lit(H, x, z); }
  V normale(F x, F z) const { F e = h * 1.2f; return norm(V((*this)(x - e, z) - (*this)(x + e, z), 2 * e, (*this)(x, z - e) - (*this)(x, z + e))); }
  // n gouttes, qui descendent la pente, arrachent, transportent et déposent ; force : profondeur des ravines ; ou(x, z) : où l'érosion agit (0 à 1)
  template <class Fn> void erode(int n, F force, int graine, Fn ou) { const int R = 2; F inv = 1 / h; uint32_t q = 1234567u + graine * 7919u; auto rnd = [&] { q = hu(q + 0x9e3779b9u); return (q >> 8) * (1.f / 16777216.f); };
    for (int k = 0; k < n; k++) { F x = 2 + rnd() * (nx - 5), z = 2 + rnd() * (nz - 5), dx = 0, dz = 0, v = 1, eau = 1, sed = 0; F f0 = ou(x0 + x * h, z0 + z * h); if (f0 <= rnd()) continue;
      for (int s = 0; s < 64; s++) { int i = x, j = z; F u = x - i, w = z - j; F *p = &H[(size_t)j * nx + i]; F gx = mix(p[1] - p[0], p[nx + 1] - p[nx], w) * inv, gz = mix(p[nx] - p[0], p[nx + 1] - p[1], u) * inv, y = mix(mix(p[0], p[1], u), mix(p[nx], p[nx + 1], u), w) * inv; dx = dx * .12f - gx * .88f; dz = dz * .12f - gz * .88f; F l = sqrtf(dx * dx + dz * dz); if (l < 1e-5f) break; dx /= l; dz /= l; F X = x + dx, Z = z + dz; if (X < 2 || Z < 2 || X > nx - 4 || Z > nz - 4) break;
        int I = X, J = Z; F U = X - I, O = Z - J; F *P = &H[(size_t)J * nx + I]; F y2 = mix(mix(P[0], P[1], U), mix(P[nx], P[nx + 1], U), O) * inv, dy = y2 - y; F cap = max(-dy, .01f) * v * eau * 3.5f; size_t c = (size_t)j * nx + i; W[c] += eau;
        if (sed > cap || dy > 0) { F de = dy > 0 ? min(dy, sed) : (sed - cap) * .25f; sed -= de; F g = de * h; p[0] += g * (1 - u) * (1 - w); p[1] += g * u * (1 - w); p[nx] += g * (1 - u) * w; p[nx + 1] += g * u * w; E[c] -= de; }
        else { F er = min((cap - sed) * .25f * force * f0, -dy); sed += er; F tot = 0; for (int b = -R; b <= R; b++) for (int a = -R; a <= R; a++) tot += max(0.f, R + .5f - sqrtf(a * a + b * b)); for (int b = -R; b <= R; b++) for (int a = -R; a <= R; a++) { F m = max(0.f, R + .5f - sqrtf(a * a + b * b)); if (m > 0) H[(size_t)(j + b) * nx + i + a] -= er * h * m / tot; } E[c] += er; }
        v = sqrtf(max(.05f, v * v - dy * .8f)); eau *= .985f; x = X; z = Z; } } }
  // la forêt : des houppiers serrés, posés là où le masque le permet
  template <class Fn> void foret(F maille, F haut, Fn ou) { par(nz, [&](int z) { for (int x = 0; x < nx; x++) { F X = x0 + x * h, Z = z0 + z * h, m = ou(X, Z); if (m <= 0) continue; F u = X / maille, v = Z / maille; int i = floorf(u), j = floorf(v); F b = 0; for (int a = -1; a < 2; a++) for (int c = -1; c < 2; c++) { if (h1(i + a, j + c, 7) > m) continue; F cx = i + a + .2f + .6f * h1(i + a, j + c, 1), cz = j + c + .2f + .6f * h1(i + a, j + c, 2), r = .52f + .25f * h1(i + a, j + c, 3), d = sqrtf((cx - u) * (cx - u) + (cz - v) * (cz - v)) / r; if (d < 1) b = max(b, sqrtf(1 - d) * r * 1.5f); } size_t k = (size_t)z * nx + x; veg[k] = b; } }); for (size_t k = 0; k < H.size(); k++) H[k] += veg[k] * haut; }
};
