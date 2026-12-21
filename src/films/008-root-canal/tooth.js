// Thin Section No. 004 (used again in No. 008) — the molar: one signed-distance shape (JS for the mesh, GLSL for the cut face), so the section always matches the model.
// A teaching model of a lower molar: four cusps, two roots; enamel on the crown, dentin, the pulp with its horns and two canals.
// Units: 1 ≈ 9 mm of a real tooth. The neck (where enamel stops) is at y = 0; the crown rises to ≈ .78, the roots reach ≈ −1.3.
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
function roundBox(x, y, z, bx, by, bz, r) {
  const qx = Math.abs(x) - bx + r, qy = Math.abs(y) - by + r, qz = Math.abs(z) - bz + r;
  return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, Math.max(qy, qz)), 0) - r;
}
function roundCone(px, py, pz, ax, ay, az, bx, by, bz, r1, r2) {     // Inigo Quilez's round cone between two points
  const bax = bx - ax, bay = by - ay, baz = bz - az, l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = px - ax, pay = py - ay, paz = pz - az, y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const xx = pax * l2 - bax * y, xy = pay * l2 - bay * y, xz = paz * l2 - baz * y, x2 = xx * xx + xy * xy + xz * xz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
const CUSPS = [[-.25, .5, -.19], [.26, .5, -.2], [-.24, .49, .2], [.26, .48, .19]];
export function toothSDF(x, y, z) {
  const w = .84 + .16 * sstep(-.08, .36, y) - .05 * sstep(.45, .8, y);           // the crown bulges at mid height and narrows to the neck
  let c = roundBox(x / w, y - .3, z / w, .54, .3, .48, .24) * w;
  for (const [cx, cy, cz] of CUSPS) c = smin(c, len3(x - cx, y - cy, z - cz) - .22, .1);
  const g1 = roundCone(x, y, z, -.36, .71, 0, .36, .71, 0, .06, .06), g2 = roundCone(x, y, z, .02, .71, -.34, .02, .71, .34, .05, .05);
  c = smax(c, -Math.min(g1, g2), .05);                                            // the fissures between the cusps
  const zr = z * 1.25;                                                             // roots: wider cheek-to-tongue than front-to-back
  const trunk = roundBox(x, y + .05, zr, .42, .22, .4, .2);
  const r1 = roundCone(x, y, zr, -.27, .1, 0, -.35, -1.25, 0, .25, .07), r2 = roundCone(x, y, zr, .27, .1, 0, .22, -1.22, 0, .24, .07);
  return smin(c, smin(trunk, smin(r1, r2, .1), .16), .12);
}
export function pulpSDF(x, y, z) {
  let p = roundBox(x, y - .2, z, .19, .1, .16, .08);
  for (const [cx, , cz] of CUSPS) p = smin(p, len3(x - cx * .7, y - .33, z - cz * .6) - .055, .07);
  const zr = z * 1.25;
  const c1 = roundCone(x, y, zr, -.25, .12, 0, -.34, -1.17, 0, .055, .014), c2 = roundCone(x, y, zr, .25, .12, 0, .225, -1.15, 0, .055, .014);
  return smin(p, Math.min(c1, c2), .07);
}
export const enamelT = y => .012 + .1 * sstep(-.03, .3, y) + .08 * sstep(.4, .65, y);
export const LES = { x: .02, z: 0, top: .66 };       // the decay starts in the central fissure, on the cut plane

// The same shapes in GLSL, for the cut face
export const TOOTH_GLSL = `
float t_ss(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
float t_smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float t_smax(float a, float b, float k){ return -t_smin(-a, -b, k); }
float t_box(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float t_cone(vec3 p, vec3 a, vec3 b, float r1, float r2){
  vec3 ba = b - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1. / l2;
  vec3 pa = p - a; float y = dot(pa, ba), z = y - l2; vec3 xv = pa * l2 - ba * y; float x2 = dot(xv, xv), y2 = y * y * l2, z2 = z * z * l2;
  float k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
float toothSDF(vec3 p){
  float w = .84 + .16 * t_ss(-.08, .36, p.y) - .05 * t_ss(.45, .8, p.y);
  float c = t_box(vec3(p.x / w, p.y - .3, p.z / w), vec3(.54, .3, .48), .24) * w;
  c = t_smin(c, length(p - vec3(-.25, .5, -.19)) - .22, .1); c = t_smin(c, length(p - vec3(.26, .5, -.2)) - .22, .1);
  c = t_smin(c, length(p - vec3(-.24, .49, .2)) - .22, .1); c = t_smin(c, length(p - vec3(.26, .48, .19)) - .22, .1);
  float g = min(t_cone(p, vec3(-.36, .71, 0.), vec3(.36, .71, 0.), .06, .06), t_cone(p, vec3(.02, .71, -.34), vec3(.02, .71, .34), .05, .05));
  c = t_smax(c, -g, .05);
  vec3 q = vec3(p.x, p.y, p.z * 1.25);
  float trunk = t_box(q + vec3(0., .05, 0.), vec3(.42, .22, .4), .2);
  float r1 = t_cone(q, vec3(-.27, .1, 0.), vec3(-.35, -1.25, 0.), .25, .07), r2 = t_cone(q, vec3(.27, .1, 0.), vec3(.22, -1.22, 0.), .24, .07);
  return t_smin(c, t_smin(trunk, t_smin(r1, r2, .1), .16), .12);
}
float pulpSDF(vec3 p){
  float d = t_box(p - vec3(0., .2, 0.), vec3(.19, .1, .16), .08);
  d = t_smin(d, length(p - vec3(-.175, .33, -.114)) - .055, .07); d = t_smin(d, length(p - vec3(.182, .33, -.12)) - .055, .07);
  d = t_smin(d, length(p - vec3(-.168, .33, .12)) - .055, .07); d = t_smin(d, length(p - vec3(.182, .33, .114)) - .055, .07);
  vec3 q = vec3(p.x, p.y, p.z * 1.25);
  float c = min(t_cone(q, vec3(-.25, .12, 0.), vec3(-.34, -1.17, 0.), .055, .014), t_cone(q, vec3(.25, .12, 0.), vec3(.225, -1.15, 0.), .055, .014));
  return t_smin(d, c, .07);
}
float enamelT(float y){ return .012 + .1 * t_ss(-.03, .3, y) + .08 * t_ss(.4, .65, y); }
`;

// The outer surface: marching cubes over the shape. Returns a plain BufferGeometry in tooth units, with colours: enamel on the crown, cementum on the roots.
export function toothGeometry(N = 150) {
  const S = 1.36, OY = -.25;                                 // the grid spans x, z ∈ [−1.36, 1.36], y ∈ [−1.61, 1.11]
  const mc = new MarchingCubes(N, new THREE.MeshBasicMaterial(), false, false, 600000);
  mc.isolation = 0;
  const f = mc.field, h = N / 2;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++)
    f[i + j * N + k * N * N] = -toothSDF((i - h) / h * S, (j - h) / h * S + OY, (k - h) / h * S);
  mc.update();
  const n = mc.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const EN = new THREE.Color('#f1eee6'), CE = new THREE.Color('#dcc795'), c = new THREE.Color();
  for (let v = 0; v < n; v++) {
    const x = mc.positionArray[v * 3] * S, y = mc.positionArray[v * 3 + 1] * S + OY, z = mc.positionArray[v * 3 + 2] * S;
    pos.set([x, y, z], v * 3);
    const nx = mc.normalArray[v * 3], ny = mc.normalArray[v * 3 + 1], nz = mc.normalArray[v * 3 + 2], l = Math.hypot(nx, ny, nz) || 1;
    nor.set([nx / l, ny / l, nz / l], v * 3);
    c.copy(CE).lerp(EN, sstep(-.04, .05, y)); col.set([c.r, c.g, c.b], v * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  mc.geometry.dispose(); g.computeBoundingSphere(); return g;
}

// the tooth's material: enamel and cementum outside; cut open, the section is drawn from the same shape: enamel, dentin, cementum, pulp, and the decay
const TLIB = `
  varying vec3 vWP;
  uniform vec4 uP, uLes, uRC, uRC2; uniform float uCut, uT, uLS; uniform mat4 uInv; uniform vec3 uL; uniform mat4 projectionMatrix;
  float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hsh(i), hsh(i + vec2(1., 0.)), f.x), mix(hsh(i + vec2(0., 1.)), hsh(i + vec2(1., 1.)), f.x), f.y); }
`;
const TCOL = `
  bool capOn = false; vec3 capN = vec3(0., 0., 1.);
  if (gl_FrontFacing) {                                   // the outer surface: a chalky white spot in the fissure, then brown, then a hole
    vec3 q = (uInv * vec4(vWP, 1.)).xyz;
    float r = (length(q.xz - uL.xz) + .02 * uLS * (vn(q.xz * 30. / uLS) - .5)) / uLS, top = smoothstep(.3, .45, q.y);
    float ws = uLes.x * (1. - smoothstep(.08, .14, r)) * top;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .995, .975), ws * .9); roughnessFactor = mix(roughnessFactor, .85, ws);
    float br = uLes.y * (1. - smoothstep(.055, .1, r)) * top;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.52, .35, .17), br * .75);
    float hole = uLes.y * (1. - smoothstep(.03, .05, r)) * top;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .035, .025), hole); roughnessFactor = mix(roughnessFactor, 1., hole);
    float ar = length(q.xz - vec2(.02, 0.)), acc = uRC.x * (1. - smoothstep(.17, .2, ar)) * smoothstep(.45, .6, q.y);      // the access opening, then its filling
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.05, .04, .035), vec3(.86, .84, .8), uRC.w), acc); roughnessFactor = mix(roughnessFactor, mix(1., .35, uRC.w), acc);
  } else if (uCut > .5) {
    capOn = true;
    vec3 rd = normalize(vWP - cameraPosition); float dn = dot(uP.xyz, rd); vec3 hp = vWP;
    if (abs(dn) > 1e-6) { float s = -(dot(uP.xyz, cameraPosition) + uP.w) / dn; if (s > 0.) hp = cameraPosition + rd * s; }
    capN = normalize((viewMatrix * vec4(uP.xyz, 0.)).xyz); if (capN.z < 0.) capN = -capN;
    vec3 q = (uInv * vec4(hp, 1.)).xyz;
    float d = toothSDF(q), tE = enamelT(q.y), pd = pulpSDF(q);
    bool en = d > -tE;
    vec3 c; float rgh = .5;
    if (en && q.y > -.01) { c = vec3(.74, .77, .82) * (.95 + .07 * vn(q.xy * vec2(26., 160.))); rgh = .32; }          // enamel: fine rods
    else if (en) c = vec3(.8, .69, .45) * (.96 + .05 * vn(q.xy * 90.));                                              // cementum on the root
    else c = vec3(.93, .82, .58) * (.95 + .05 * vn(q.xy * vec2(140., 12.)));                                        // dentin
    if (pd < 0.) {                                                                                                     // pulp: soft tissue, vessels, a nerve
      c = vec3(.8, .27, .27) * (.92 + .1 * vn(q.xy * 40.));
      float v1 = smoothstep(.012, .004, abs(q.x - .03 * sin(q.y * 9.) - sign(q.x) * .12 * smoothstep(.15, -.2, q.y) * (abs(q.x) > .05 ? 1. : 0.)));
      c = mix(c, vec3(.52, .08, .1), v1 * .8);
      float nv = smoothstep(.01, .003, abs(q.x + .05 - .025 * sin(q.y * 7. + 1.)));
      c = mix(c, vec3(.95, .83, .5), nv * .85);
      c = mix(c, vec3(1., .16, .12), uLes.w * (.6 + .25 * sin(uT * 7.)));
      totalEmissiveRadiance += vec3(.9, .06, .03) * uLes.w * (.45 + .3 * sin(uT * 7.)) * smoothstep(-.6, .25, q.y);
      rgh = .6;
    }
    // the decay, down the fissure: a cone through the enamel, then wider and faster through the softer dentin, then the pulp
    float rr = length(q.xz - uL.xz), dd = uL.y - q.y, tT = enamelT(uL.y) + .02, n = .012 * (vn(q.xy * 60.) - .5);
    if (en && q.y > 0. && dd > -.03 && dd < uLes.x * tT && rr < .06 + .7 * max(dd, 0.) + n) {
      c = mix(vec3(1.15, 1.14, 1.1) * (.96 + .05 * vn(q.xy * 120.)), vec3(.62, .44, .24), .6 * uLes.y); rgh = .9;
    }
    float D = tT + uLes.z * (uL.y - .27 - tT);                                                                        // the front reaches the pulp roof at uLes.z = 1
    if (!en && pd > 0. && dd > tT - .04 && dd < D && uLes.z > 0.) {
      float u = (dd - tT) / max(D - tT, .01), w = (.09 + .26 * uLes.z) * (1. - .75 * u) + n;
      if (rr < w) { c = mix(vec3(.3, .16, .07), vec3(.74, .5, .25), smoothstep(.2, 1., max(u, rr / w))); rgh = .9; }
    }
    if (uLes.y > 0. && dd > -.03 && dd < uLes.y * tT + uLes.z * (uL.y - .27 - tT) * .55 && rr < (.03 + .3 * max(dd, 0.)) * min(1., uLes.y * 1.3) + n) { c = vec3(.04, .03, .025); rgh = 1.; }   // the hole
    // root canal treatment: inflamed pulp, the access opening, the canals cleaned (dark, or blue while rinsed), filled with gutta-percha, sealed on top
    if (pd < 0.) { c = mix(c, vec3(.42, .09, .17) * (.9 + .15 * vn(q.xy * 30.)), uRC2.y * .75); c = mix(c, vec3(.58, .78, .32), step(.83, vn(q.xy * 95.)) * uRC2.y * .85); }
    float ax = abs(q.x - .02), yBot = mix(.86, .2, uRC.x), rA = .2 + .06 * smoothstep(.6, .25, q.y);
    bool inAcc = uRC.x > 0. && ax < rA && q.y > yBot && q.y < .9 && d < 0.;
    bool canal = pd < .014 * uRC.y && q.y < .32;
    float yClean = mix(.55, -1.32, uRC.y), yFill = mix(-1.32, .3, uRC.z);
    if ((canal || (pd < 0. && q.y > .1)) && q.y > yClean && uRC.y > 0.) { c = mix(vec3(.07, .06, .055), vec3(.36, .64, .8), uRC2.x); rgh = .2; }
    if (canal && q.y < yFill && uRC.z > 0.) { c = vec3(.9, .46, .28) * (.95 + .06 * vn(q.xy * 50.)); rgh = .45; }
    if (pd < 0. && q.y >= .12 && uRC.w > 0. && q.y < mix(.1, .5, uRC.w)) { c = vec3(.84, .82, .78) * (.97 + .04 * vn(q.xy * 80.)); rgh = .5; }
    if (inAcc) { float yS = mix(.2, .9, uRC.w); c = (uRC.w > 0. && q.y < yS) ? vec3(.84, .82, .78) * (.97 + .04 * vn(q.xy * 80.)) : mix(vec3(.06, .05, .045), vec3(.36, .64, .8), uRC2.x * step(q.y, .5)); rgh = .5; }
    diffuseColor.rgb = c; roughnessFactor = rgh; metalnessFactor = 0.;
    vec4 cc = projectionMatrix * viewMatrix * vec4(hp, 1.); gl_FragDepth = mix(clamp(cc.z / cc.w * .5 + .5, 0., 1.), gl_FragCoord.z, .002);
  }
`;
export function toothMat(cs, les, ls = 1, TIME = { value: 0 }, rc = { value: new THREE.Vector4() }, rc2 = { value: new THREE.Vector4() }) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: .3, clearcoat: .45, clearcoatRoughness: .22, sheen: .15, sheenRoughness: .5, side: THREE.DoubleSide });
  if (cs) m.clippingPlanes = [cs.pl];
  const U = { uP: cs ? cs.u : { value: new THREE.Vector4(0, 0, -1, 1e4) }, uCut: { value: cs ? 1 : 0 }, uInv: { value: new THREE.Matrix4() }, uLes: les, uL: { value: new THREE.Vector3(LES.x, LES.top, LES.z) }, uT: TIME, uLS: { value: ls }, uRC: rc, uRC2: rc2 };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (inverse(viewMatrix) * mvPosition).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + TLIB + TOOTH_GLSL)
      .replace('void main() {', 'void main() {\n  gl_FragDepth = gl_FragCoord.z;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + TCOL)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (capOn) { normal = capN; nonPerturbedNormal = capN; }');
  };
  m.customProgramCacheKey = () => 'tooth'; m.userData.U = U; return m;
}
