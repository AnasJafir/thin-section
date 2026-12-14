// Thin Section No. 005 — the end card: a thin section of kimberlite with a diamond in it, on a slide (7 s). ?s= picks the stain (earth for this film).
// The slice between two cuts, on a glass slide, lit from behind; the two halves it came from stand behind it.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from '/core/three/post.js';

const Q = new URLSearchParams(location.search);
const W = 1080, H = 1920, TAU = Math.PI * 2;
const deg = d => d * Math.PI / 180;

// ───────── renderer, studio ─────────
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(+(Q.get('pr') || 2)); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, W / H, .01, 200);
const post = makePost(renderer, scene, camera, W, H, { ssaa: +(Q.get('ss') || 2), ao: true, aoRadius: .25, aoThickness: 1, aoScale: 1.6, aoAmt: .6 });
post.bloom.strength = .25; post.bloom.radius = .5; post.bloom.threshold = 1.6;
post.vig.uniforms.amt.value = .34; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.warm.value = .1;
{
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
  const gr = g.createRadialGradient(540, 860, 80, 540, 960, 1500);
  gr.addColorStop(0, '#383a3e'); gr.addColorStop(.45, '#232528'); gr.addColorStop(1, '#0c0d0f');
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr');
hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture;
scene.environmentIntensity = .42; scene.environmentRotation = new THREE.Euler(0, 1.9, 0);
RectAreaLightUniformsLib.init();
const key = new THREE.DirectionalLight('#fff1e2', 1.7); key.castShadow = true; key.shadow.mapSize.set(4096, 4096);
key.shadow.bias = -.0002; key.shadow.radius = 5; key.shadow.blurSamples = 16;
scene.add(key, key.target);
const rim = new THREE.RectAreaLight('#dfe9ff', 5, 1, 1); scene.add(rim);
const top = new THREE.RectAreaLight('#ffffff', .5, 1, 1); scene.add(top);
scene.add(new THREE.HemisphereLight('#c9d3e0', '#1a1712', .18));
function studio(tgt, S, az = 0) {           // lights placed around the target, scaled to the subject size S (m)
  const A = deg(az);
  key.position.set(tgt.x - 1.6 * S * Math.cos(A - .9), tgt.y + 3.2 * S, tgt.z + 1.6 * S * Math.sin(A + .9) + 1.6 * S);
  key.target.position.copy(tgt);
  const sc = key.shadow.camera; Object.assign(sc, { left: -1.5 * S, right: 1.5 * S, top: 1.5 * S, bottom: -1.5 * S, near: .1 * S, far: 8 * S }); sc.updateProjectionMatrix();
  key.shadow.normalBias = .004 * S;
  rim.width = 2.6 * S; rim.height = .7 * S; rim.position.set(tgt.x + 1.7 * S * Math.sin(A + 2.6), tgt.y + 1.2 * S, tgt.z + 1.7 * S * Math.cos(A + 2.6)); rim.lookAt(tgt);
  top.width = top.height = 3 * S; top.position.set(tgt.x, tgt.y + 3.2 * S, tgt.z); top.lookAt(tgt);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20 * S, 20 * S).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .42 }));
  floor.receiveShadow = true; scene.add(floor); return floor;
}

// ───────── cut faces on physical materials: back faces seen through the cut become the section ─────────
const CAPLIB = `
  varying vec3 vWP;
  uniform vec4 uP, uLim, uC; uniform float uCut, uMode, uCapR, uCapM, uLimMode, uScale; uniform vec3 uCap; uniform mat4 projectionMatrix;
  float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 hsh2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hsh(i), hsh(i + vec2(1., 0.)), f.x), mix(hsh(i + vec2(0., 1.)), hsh(i + vec2(1., 1.)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(p); p *= 2.03; a *= .5; } return s; }
`;
const CAPCOL = `
  bool capOn = false; vec3 capN = vec3(0., 0., 1.);
  if (!gl_FrontFacing && uCut > .5) {
    capOn = true;
    vec3 rd = normalize(vWP - cameraPosition); float dn = dot(uP.xyz, rd); vec3 hp = vWP;
    if (abs(dn) > 1e-6) { float s = -(dot(uP.xyz, cameraPosition) + uP.w) / dn; if (s > 0.) hp = cameraPosition + rd * s; }
    capN = normalize((viewMatrix * vec4(uP.xyz, 0.)).xyz); if (capN.z < 0.) capN = -capN;
    vec3 pn = uP.xyz; vec3 e1 = normalize(abs(pn.y) < .9 ? cross(pn, vec3(0., 1., 0.)) : cross(pn, vec3(1., 0., 0.))); vec3 e2 = cross(pn, e1);
    vec2 uv = vec2(dot(hp, e1), dot(hp, e2)) / uScale;
    vec3 c = uCap; float r = uCapR, m = uCapM;
    if (uMode > .5 && uMode < 1.5) {                       // olive flesh: cells, oil droplets, greener toward the skin
      float tt = length((hp - uC.xyz) * vec3(1., 1. / 1.3, 1.)) / uC.w;
      c = mix(vec3(.80, .76, .48), vec3(.56, .57, .25), smoothstep(.55, 1., tt));
      float ang = atan(hp.y - uC.y, hp.x - uC.x);
      float fib = vn(vec2(ang * 38., tt * 5.));
      c *= .95 + .08 * fbm(uv * .08) + .07 * (fib - .5);
      float dsp = smoothstep(.8, .9, vn(uv * .9 + 3.));
      c = mix(c, vec3(.9, .8, .38), dsp * .55); r = mix(.4, .07, dsp);
    } else if (uMode > 1.5 && uMode < 2.5) {               // the stone: woody grain
      float w = fbm(uv * vec2(1.2, 7.)); c = mix(vec3(.30, .21, .12), vec3(.62, .49, .33), w); r = .82;
    } else if (uMode > 2.5 && uMode < 3.5) {               // paste / pomace: crushed flesh, skin flecks, stone grit, oil
      float a = fbm(uv * 1.3), b = vn(uv * 3.1), k = vn(uv * 5.7 + 9.);
      c = uCap * (.8 + .4 * a);
      c = mix(c, vec3(.08, .07, .04), smoothstep(.78, .86, b) * .9);
      c = mix(c, vec3(.66, .58, .42), smoothstep(.84, .9, k) * .8);
      float oil = smoothstep(.8, .9, vn(uv * 4.3 + 4.));
      c = mix(c, vec3(.6, .48, .12), oil * .5); r = mix(.58, .08, oil);
    } else if (uMode > 3.5) {                              // liquid section
      c = uCap * (.94 + .08 * fbm(uv * .4)); r = uCapR;
      if (uLimMode > .5 && uLimMode < 1.5) c *= mix(.72, 1.18, smoothstep(uLim.x, uLim.y, hp.y)) + .25 * smoothstep(uLim.y - .004 * (uLim.y - uLim.x) * 30., uLim.y, hp.y);
    } else {
      c *= .9 + .12 * vn(uv * vec2(60., 1.));               // machined face
    }
    diffuseColor.rgb = c; roughnessFactor = r; metalnessFactor = m;
    #ifdef CAP_LIM
      bool ok = uLimMode < 1.5 ? (hp.y > uLim.x && hp.y < uLim.y) : (length(vec2(hp.y - uLim.x, hp.z)) > uLim.y && length(vec2(hp.y - uLim.x, hp.z)) < uLim.z);
      if (ok) { vec4 cc = projectionMatrix * viewMatrix * vec4(hp, 1.); gl_FragDepth = mix(clamp(cc.z / cc.w * .5 + .5, 0., 1.), gl_FragCoord.z, .002); }
    #endif
  }
`;
const CUTS = {};
function cutPlane(k, c = 0) {
  const pl = new THREE.Plane(new THREE.Vector3(0, 0, -1), c);
  return (CUTS[k] = { pl, u: { value: new THREE.Vector4(0, 0, -1, c) }, set(v) { pl.constant = v; this.u.value.w = v; } });
}
function phys(o) {
  const m = new THREE.MeshPhysicalMaterial({ color: o.color ?? '#cccccc', roughness: o.rough ?? .4, metalness: o.metal ?? 0,
    clearcoat: o.cc ?? 0, clearcoatRoughness: o.ccr ?? .2, sheen: o.sheen ?? 0, sheenRoughness: .6, emissive: o.emis ?? '#000000',
    transparent: !!o.opacity, opacity: o.opacity ?? 1, alphaMap: o.alphaMap ?? null, alphaTest: o.alphaMap ? .5 : 0, side: THREE.DoubleSide });
  const cs = o.cut ? CUTS[o.cut] : null;
  if (cs) m.clippingPlanes = [cs.pl];
  const U = { uP: cs ? cs.u : { value: new THREE.Vector4(0, 0, -1, 1e4) }, uCut: { value: cs ? 1 : 0 }, uMode: { value: o.mode ?? 0 },
    uCap: { value: new THREE.Color(o.cap ?? o.color ?? '#cccccc') }, uCapR: { value: o.capR ?? .45 }, uCapM: { value: o.capM ?? (o.metal ?? 0) },
    uLimMode: { value: o.lim ? o.lim[0] : 0 }, uLim: { value: new THREE.Vector4(...(o.lim ? o.lim.slice(1) : [0, 0, 0]), 0) },
    uC: { value: new THREE.Vector4(...(o.center ?? [0, 0, 0, 1])) }, uScale: { value: o.scale ?? .01 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (inverse(viewMatrix) * mvPosition).xyz;');
    let fs = sh.fragmentShader.replace('#include <common>', (o.lim ? '#define CAP_LIM\n' : '') + '#include <common>\n' + CAPLIB)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + CAPCOL)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (capOn) { normal = capN; nonPerturbedNormal = capN; }');
    if (o.lim) fs = fs.replace('void main() {', 'void main() {\n  gl_FragDepth = gl_FragCoord.z;');
    sh.fragmentShader = fs;
  };
  m.customProgramCacheKey = () => 'cap' + (o.lim ? 'L' : '');
  return m;
}
const mesh = (geo, mat, parent = scene, pos, rot) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); parent.add(m); return m; };
const grp = (parent = scene, pos) => { const g = new THREE.Group(); if (pos) g.position.set(...pos); parent.add(g); return g; };

// ───────── materials ─────────
const MAT = {
  steel: () => ({ color: '#c8ccd1', metal: 1, rough: .3, capR: .38 }),
  steelDark: () => ({ color: '#8e9398', metal: 1, rough: .42, capR: .45 }),
  paint: () => ({ color: '#3d5566', rough: .42, cc: .6, ccr: .25, cap: '#7f8b93', capM: 1, capR: .4 }),
  frame: () => ({ color: '#2d3034', rough: .5, cc: .3, metal: .3 }),
  rubber: () => ({ color: '#18191b', rough: .85 }),
};
const OLIVE_COLS = ['#2b2a14', '#3a2433', '#241c22', '#45481d', '#30261c', '#4d3247', '#1f2116'];

// ───────── geometry ─────────
function lathe(poly, n = 96) {
  let a = 0; for (let i = 0; i < poly.length; i++) { const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length]; a += x0 * y1 - x1 * y0; }
  const p = a > 0 ? poly.slice() : poly.slice().reverse();
  const g = new THREE.LatheGeometry([...p, p[0]].map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), n); g.computeVertexNormals(); return g;
}
const shell = (outer, th, n) => lathe([...outer, ...outer.slice().reverse().map(([r, y]) => [r - th, y])], n);
const alongX = g => { g.rotateZ(-Math.PI / 2); return g; };
const alongZ = g => { g.rotateX(Math.PI / 2); return g; };
const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const cylY = (r, y0, y1, n = 48, open = false) => { const g = new THREE.CylinderGeometry(r, r, y1 - y0, n, 1, open); g.translate(0, (y0 + y1) / 2, 0); return g; };
// 3D value noise for organic shapes
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const s = t => t * t * (3 - 2 * t), u = s(xf), v = s(yf), w = s(zf), L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => h3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
function displace(g, amp, freq, seed = 0) {
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const d = (noise3(v.x * freq + seed, v.y * freq, v.z * freq) - .5) * 2 + (noise3(v.x * freq * 2.3, v.y * freq * 2.3 + seed, v.z * freq * 2.3) - .5);
    v.addScaledVector(n, d * amp); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
function oliveGeo(R) {            // an olive: an ellipsoid, a little fuller at the stem end
  const g = new THREE.SphereGeometry(R, 48, 36), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + .07 * (y / R); p.setXYZ(i, x * k, y * 1.3, z * k); }
  g.computeVertexNormals(); return g;
}
function lumps(n, R, spread, seed, shape = [1, 1, 1]) {   // a pile of crushed paste: many irregular lumps
  const gs = [];
  for (let i = 0; i < n; i++) {
    const r = R * (.5 + .8 * h3(i, seed, 1)), g = displace(new THREE.IcosahedronGeometry(r, 2), r * .35, 3 / r, i + seed);
    const a = h3(i, seed, 2) * TAU, d = Math.sqrt(h3(i, seed, 3));
    g.translate(Math.cos(a) * d * spread[0] * shape[0], (h3(i, seed, 4) - .5) * spread[1] * shape[1], Math.sin(a) * d * spread[2] * shape[2]);
    gs.push(g);
  }
  return mergeGeometries(gs);
}
function stream(pts, r0, r1, rough = .4) {          // a continuous liquid stream: a tube that thins as it falls, a slight ripple
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, 160, 1, 32, false), p = g.attributes.position, nrm = g.attributes.normal;
  const seg = 161, ring = 33;
  for (let i = 0; i < seg; i++) {
    const u = i / (seg - 1), c = curve.getPointAt(u), r = r0 + (r1 - r0) * Math.pow(u, .6);
    for (let j = 0; j < ring; j++) {
      const k = i * ring + j, n = new THREE.Vector3(nrm.getX(k), nrm.getY(k), nrm.getZ(k));
      const rip = 1 + rough * .18 * Math.sin(u * 60 + j * .4) * Math.sin(u * 23);
      p.setXYZ(k, c.x + n.x * r * rip, c.y + n.y * r * rip, c.z + n.z * r * rip);
    }
  }
  g.computeVertexNormals(); return g;
}
function perforated(cols = 64, rows = 10) {        // alpha map for a perforated sheet
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#000';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { x.beginPath(); x.arc((i + (j % 2) * .5 + .5) * 1024 / cols, (j + .5) * 256 / rows, 4.6, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
}

import { div, WM, STAIN, fontsReady } from './overlay.js';
import { CAPS, EDIT, END } from './narration.js';

// ───────── the specimen: a pebble of kimberlite (units of 12 mm), with olivine and garnet grains and one octahedral diamond ─────────
const KR = [.5, .9, .45], DMX = .06, DMY = .16, DMS = .17;   // the diamond: centre and half-diagonal of its square section
function rockSDF(x, y, z) {
  const q = Math.hypot(x / KR[0], y / KR[1], z / KR[2]);
  return (q - 1) * .45 + .05 * (noise3(x * 4 + 1, y * 4, z * 4) - .5) + .018 * (noise3(x * 11, y * 11 + 2, z * 11) - .5);
}
const GRN = [];
{ let i = 0; while (GRN.length < 46 && i < 3000) { i++;
  const x = (h3(i, 1, 71) - .5) * .9, y = (h3(i, 2, 71) - .5) * 1.7, r = .03 + .085 * h3(i, 3, 71) ** 1.6;
  if (rockSDF(x, y, 0) > -r - .03 || Math.abs(x - DMX) + Math.abs(y - DMY) < DMS + r + .03 || GRN.some(g => Math.hypot(g.x - x, g.y - y) < g.r + r + .015)) continue;
  GRN.push({ x, y, r, gar: h3(i, 4, 71) < .27, a: h3(i, 5, 71) * TAU }); } }
function rockGeometry(detail = 5) {             // the pebble's surface, found along rays from the centre where rockSDF changes sign; smooth normals from its gradient
  const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, N = new Float32Array(P.count * 3), Cc = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const dx = P.getX(i), dy = P.getY(i), dz = P.getZ(i); let a = 0, b = 1.6;
    for (let k = 0; k < 22; k++) { const m = (a + b) / 2; if (rockSDF(dx * m * KR[0], dy * m * KR[1], dz * m * KR[2]) < 0) a = m; else b = m; }
    const x = dx * a * KR[0], y = dy * a * KR[1], z = dz * a * KR[2], e = .002;
    P.setXYZ(i, x, y, z);
    const nx = rockSDF(x + e, y, z) - rockSDF(x - e, y, z), ny = rockSDF(x, y + e, z) - rockSDF(x, y - e, z), nz = rockSDF(x, y, z + e) - rockSDF(x, y, z - e), l = Math.hypot(nx, ny, nz);
    N.set([nx / l, ny / l, nz / l], i * 3);
    const m = noise3(x * 14, y * 14, z * 14), sp = noise3(x * 38 + 5, y * 38, z * 38);
    let c = [.27 + .08 * m, .31 + .08 * m, .29 + .06 * m];
    if (sp > .78) c = [.42, .47, .24]; else if (sp < .12) c = [.38, .14, .14];
    Cc.set(c, i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); return g;
}
function setCam(tgt, d, el, az, fov = 26, ox = 0, oy = 0, aper = 300, maxCoc = 12) {
  const E = deg(el), A = deg(az);
  camera.position.set(tgt.x + d * Math.cos(E) * Math.sin(A), tgt.y + d * Math.sin(E), tgt.z + d * Math.cos(E) * Math.cos(A));
  camera.fov = fov; camera.lookAt(tgt); camera.near = d * .05; camera.far = d * 12;
  camera.setViewOffset(W, H, ox, oy, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  post.dof.focus = d; post.dof.aper = aper; post.dof.maxCoc = maxCoc;
}

// ───────── the signature shot: a ground section of the molar on its slide, lit from behind ─────────
async function frameSlide() {
  const KE = .012, YC = .08, YM = 0;                           // rock units → metres (1 unit = 12 mm), slide height, middle of the pebble (units)
  // the section computed pixel by pixel from the same shape as the film: a ground section in transmitted light. Enamel greyish and translucent with
  // brown growth lines, dentin pale straw with its tubules, the empty pulp chamber and canals clear, the decay a brown cone from the fissure.
  // Two textures from one field: tex (light through the slice) and texR (the cut face of the halves, in reflected light), and an alpha mask.
  const SXU = .62, SYU = 1.08, TW = 800, TH = Math.round(TW * SYU / SXU), k = TW / (2 * SXU);
  const SX = SXU * KE, SY = SYU * KE;
  const mk = () => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return c; };
  const cT = mk(), cR = mk(), cA = mk(), gT = cT.getContext('2d'), gR = cR.getContext('2d'), gA = cA.getContext('2d');
  const iT = gT.createImageData(TW, TH), iR = gR.createImageData(TW, TH), iA = gA.createImageData(TW, TH);
  const hsh = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, o = 4) => { let v = 0, a = .5; for (let i = 0; i < o; i++) { v += a * vn(x, y); x *= 2.03; y *= 2.03; a *= .5; } return v; };
  const mix = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mixc = (A, B, t) => A.map((v, i) => mix(v, B[i], t));
  const enc = v => Math.round(255 * Math.pow(Math.min(1, Math.max(0, v)), 1 / 2.2));
  const px1 = 1 / k;
  // in transmitted light: a fine brownish groundmass, pale cracked olivine with greenish rims, pink garnet with dark rims, the diamond clear with dark edges and growth zones.
  // In reflected light (the halves): dark green-grey rock, glassy green olivine, deep red garnet, the diamond bright.
  for (let py = 0; py < TH; py++) for (let px = 0; px < TW; px++) {
    const x = (px + .5 - TW / 2) / k, y = YM + (TH / 2 - py - .5) / k;
    const d = rockSDF(x, y, 0), o = (py * TW + px) * 4;
    const inA = 1 - sst(-px1, px1, d);
    if (inA <= 0) { iT.data[o + 3] = iR.data[o + 3] = 255; iA.data[o] = iA.data[o + 1] = iA.data[o + 2] = 0; iA.data[o + 3] = 255; continue; }
    const m = fbm(x * 40 + 3, y * 40, 4), m2 = fbm(x * 9, y * 9 + 4, 3);
    let T = mixc([.66, .56, .42], [.48, .4, .3], m), A = mixc([.2, .25, .23], [.3, .35, .31], m);
    T = mixc(T, [.32, .28, .24], .5 * sst(.62, .8, fbm(x * 90, y * 90 + 7, 2)));                                                  // tiny opaque grains
    T = mixc(T, [.58, .6, .48], .3 * sst(.5, .8, m2));
    for (const g of GRN) {
      const dx = x - g.x, dy = y - g.y, ang = Math.atan2(dy, dx), rr = g.r * (1 + .12 * Math.sin(3 * ang + g.a) + .06 * Math.sin(5 * ang + 2 * g.a)), q = Math.hypot(dx, dy) / rr;
      if (q > 1.12) continue;
      if (g.gar) {
        if (q < .88) { const v = fbm(dx * 60, dy * 60, 2); T = mixc([.86, .62, .62], [.78, .5, .52], v); A = mixc([.42, .08, .1], [.55, .12, .14], v); }
        else if (q < 1.1) { T = [.16, .13, .11]; A = [.1, .09, .08]; }                                                         // kelyphite rim
      } else if (q < 1) {
        const cr = Math.abs(Math.sin((dx * Math.cos(g.a) + dy * Math.sin(g.a)) * 120 + 4 * vn(dx * 50, dy * 50))) < .06 || vn(dx * 70 + g.a, dy * 70) > .86;
        T = q > .86 ? [.56, .6, .4] : cr ? [.5, .52, .4] : mixc([.93, .94, .88], [.86, .9, .8], vn(dx * 30, dy * 30));
        A = mixc([.36, .46, .14], [.48, .56, .2], vn(dx * 30, dy * 30)); if (cr) A = mixc(A, [.2, .24, .12], .6);
      }
    }
    const dd = Math.abs(x - DMX) + Math.abs(y - DMY);                                                                          // the diamond: a square, on its corner
    if (dd < DMS) {
      const zone = .5 + .5 * Math.sin(dd * 260), rim = sst(DMS - .012, DMS - .002, dd);
      T = mixc(mixc([.98, .98, .96], [.88, .89, .9], .35 * zone), [.18, .18, .2], rim);
      A = mixc(mixc([.92, .94, .98], [.78, .82, .9], .4 * zone), [.45, .47, .52], rim * .6);
    }
    const ed = sst(-.02, 0, d); T = T.map(v => v * (1 - .25 * ed));
    iT.data[o] = enc(T[0]); iT.data[o + 1] = enc(T[1]); iT.data[o + 2] = enc(T[2]); iT.data[o + 3] = 255;
    iR.data[o] = enc(A[0]); iR.data[o + 1] = enc(A[1]); iR.data[o + 2] = enc(A[2]); iR.data[o + 3] = 255;
    const a = Math.round(255 * inA); iA.data[o] = iA.data[o + 1] = iA.data[o + 2] = a; iA.data[o + 3] = 255;
  }
  gT.putImageData(iT, 0, 0); gR.putImageData(iR, 0, 0); gA.putImageData(iA, 0, 0);
  const tex = new THREE.CanvasTexture(cT), texR = new THREE.CanvasTexture(cR), alp = new THREE.CanvasTexture(cA);
  for (const t of [tex, texR]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
  alp.anisotropy = 8;
  const faceGeo = () => new THREE.PlaneGeometry(2 * SX, 2 * SY).translate(0, YM * KE, 0);          // in the pebble's own frame (metres)

  // the slide: 25 × 75 mm of glass, the section under the light, a typed label
  const mm = .001, sl = grp(scene, [0, YC, 0]); sl.rotation.set(-.05, -.34, .025);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#cfe3ea', roughness: .03, transparent: true, opacity: .13, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.2, depthWrite: false });
  const gl = new THREE.Mesh(new THREE.BoxGeometry(25 * mm, 75 * mm, 1.1 * mm), glass); gl.renderOrder = 2; sl.add(gl);
  const edge = new THREE.MeshStandardMaterial({ color: '#1b2a2a', roughness: .15, emissive: '#bfeee0', emissiveIntensity: .62 });
  for (const [w, h, x, y] of [[25, .34, 0, 37.33], [25, .34, 0, -37.33], [.34, 75, 12.33, 0], [.34, 75, -12.33, 0]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(w * mm, h * mm, 1.12 * mm), edge); e.position.set(x * mm, y * mm, 0); sl.add(e); }
  const sec = new THREE.Mesh(faceGeo(), new THREE.MeshStandardMaterial({ color: '#000000', roughness: .8, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .67, alphaMap: alp, alphaTest: .5 }));
  sec.scale.setScalar(.72); sec.position.set(0, 10 * mm, .58 * mm); sec.renderOrder = 3; sl.add(sec);      // the middle of the pebble at 10 mm
  const slip = new THREE.Mesh(new THREE.BoxGeometry(22 * mm, 32 * mm, .17 * mm), new THREE.MeshPhysicalMaterial({ color: '#dff1f2', roughness: .02, transparent: true, opacity: .06, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.4, depthWrite: false }));
  slip.position.set(0, 10 * mm, .92 * mm); slip.renderOrder = 4; sl.add(slip);                      // the cover slip, 22 × 32 mm
  const edge2 = new THREE.MeshStandardMaterial({ color: '#1b2a2a', roughness: .15, emissive: '#d9fff0', emissiveIntensity: .34 });
  for (const [w, h, x, y] of [[22, .15, 0, 16], [22, .15, 0, -16], [.15, 32, 11, 0], [.15, 32, -11, 0]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(w * mm, h * mm, .18 * mm), edge2); e.position.set(x * mm, (y + 10) * mm, .92 * mm); sl.add(e); }
  await Promise.all(['600 118px "Newsreader"', 'italic 400 60px "Newsreader"', '500 40px "IBM Plex Mono"'].map(f => document.fonts.load(f)));
  const lc = document.createElement('canvas'); lc.width = 640; lc.height = 480; const lg = lc.getContext('2d');
  lg.fillStyle = '#ece6d8'; lg.fillRect(0, 0, 640, 480); lg.fillStyle = STAIN; lg.fillRect(0, 0, 640, 30);
  lg.fillStyle = '#17181a'; lg.font = '500 40px "IBM Plex Mono"'; lg.fillText('TS–005', 36, 104); lg.textAlign = 'right'; lg.fillText('30 µm', 604, 104); lg.textAlign = 'left';
  lg.font = '600 124px "Newsreader"'; lg.fillText('Diamond', 30, 236);
  lg.font = 'italic 400 60px "Newsreader"'; lg.fillText('in kimberlite', 36, 312);
  lg.fillStyle = 'rgba(23,24,26,.72)'; lg.font = '500 29px "IBM Plex Mono"'; lg.fillText('ROCK, THIN SECTION', 36, 388); lg.fillText('THE EARTH', 36, 432);
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 8;
  const lb = new THREE.Mesh(new THREE.PlaneGeometry(23.6 * mm, 17.7 * mm), new THREE.MeshStandardMaterial({ map: lt, roughness: .92, emissive: '#ffffff', emissiveMap: lt, emissiveIntensity: .2 }));
  lb.position.set(0, -27.6 * mm, .57 * mm); lb.renderOrder = 3; sl.add(lb);

  // the two halves the slice came from, opened like a book behind the slide: the pebble cut at z = 0 (keep z < 0), the cut face in reflected light
  const full = rockGeometry(5), P = full.attributes.position, Nn = full.attributes.normal, C = full.attributes.color;
  const outP = [], outN = [], outC = [];
  const vtx = i => ({ p: [P.getX(i), P.getY(i), P.getZ(i)], n: [Nn.getX(i), Nn.getY(i), Nn.getZ(i)], c: [C.getX(i), C.getY(i), C.getZ(i)] });
  const lerpV = (a, b, t) => ({ p: a.p.map((v, j) => v + (b.p[j] - v) * t), n: a.n.map((v, j) => v + (b.n[j] - v) * t), c: a.c.map((v, j) => v + (b.c[j] - v) * t) });
  for (let i = 0; i < P.count; i += 3) {
    const tri = [vtx(i), vtx(i + 1), vtx(i + 2)], poly = [];
    for (let j = 0; j < 3; j++) { const a = tri[j], b = tri[(j + 1) % 3], ia = a.p[2] <= 0, ib = b.p[2] <= 0;
      if (ia) poly.push(a); if (ia !== ib) poly.push(lerpV(a, b, a.p[2] / (a.p[2] - b.p[2]))); }
    for (let j = 1; j + 1 < poly.length; j++) for (const v of [poly[0], poly[j], poly[j + 1]]) { outP.push(...v.p.map(q => q * KE)); outN.push(...v.n); outC.push(...v.c); }
  }
  const hgeo = new THREE.BufferGeometry();
  hgeo.setAttribute('position', new THREE.Float32BufferAttribute(outP, 3)); hgeo.setAttribute('normal', new THREE.Float32BufferAttribute(outN, 3)); hgeo.setAttribute('color', new THREE.Float32BufferAttribute(outC, 3));
  const hmat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: .62, clearcoat: .2, clearcoatRoughness: .4 });
  const half = (pos, rot) => {
    const h = grp(scene, pos); h.rotation.set(...rot);
    mesh(hgeo, hmat, h);
    const f = new THREE.Mesh(faceGeo(), new THREE.MeshPhysicalMaterial({ map: texR, alphaMap: alp, alphaTest: .5, roughness: .3, clearcoat: .9, clearcoatRoughness: .12 }));
    f.position.z = .00002; f.castShadow = f.receiveShadow = true; h.add(f); return h;
  };
  const HL = half([-.0285, YC + .013 - YM * KE, -.03], [.05, .98, .16]);
  const HR = half([.029, YC + .007 - YM * KE, -.034], [-.04, -.94, -.13]);
  scene.remove(studio(new THREE.Vector3(0, YC, 0), .06, 0));
  post.bloom.strength = .42; post.bloom.radius = .6; post.bloom.threshold = 1.22;
  const bc = document.createElement('canvas'); bc.width = W; bc.height = H; const bg = bc.getContext('2d');
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; scene.background = bt;
  const ss = u => u * u * (3 - 2 * u), seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), eo = u => 1 - Math.pow(1 - u, 3);
  const TGT = new THREE.Vector3(0, YC, 0);
  const end = div('end', `${WM}<div class="tl">The natural world, cut open.</div><div class="hd">@thinsectionfilms</div>`), src = div('src', `<b>No. 005</b>&nbsp;·&nbsp;Sources in the caption`);
  const capEl = div('cap', '', { bottom: 'auto', top: '262px' });
  const cover = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '1920px', background: '#0B0C0E' });
  const caps = CAPS.filter(c => c.t0 >= EDIT).map(c => ({ ...c, t0: c.t0 - EDIT, t1: c.t1 - EDIT }));
  // u: seconds from the start of the end card. The slide settles, the light behind it comes on, the last line is said, the wordmark closes.
  return u => {
    const on = ss(seg(u, .35, 1.7)), push = eo(seg(u, 0, END)), settle = 1 - eo(seg(u, 0, 1.6));
    sec.material.emissiveIntensity = .05 + .62 * on;
    sl.position.y = YC - .006 * settle; sl.rotation.y = -.34 - .12 * settle;
    HL.rotation.y = .98 + .14 * (1 - push); HR.rotation.y = -.94 - .14 * (1 - push);
    setCam(TGT, .352 - .024 * push, 3, 0, 26, 0, -14, 7, 18);
    camera.near = .2; camera.far = 1.5; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
    const p = sl.localToWorld(new THREE.Vector3(0, 10 * mm, 0)).project(camera), gx = (p.x + 1) / 2 * W, gy = (1 - p.y) / 2 * H;
    bg.globalCompositeOperation = 'source-over'; bg.globalAlpha = 1;
    const gr = bg.createRadialGradient(540, 860, 80, 540, 960, 1500); gr.addColorStop(0, '#2b2d31'); gr.addColorStop(.45, '#191b1e'); gr.addColorStop(1, '#0b0c0e');
    bg.fillStyle = gr; bg.fillRect(0, 0, W, H);
    bg.globalCompositeOperation = 'lighter'; bg.globalAlpha = on;
    const gl2 = bg.createRadialGradient(gx, gy, 30, gx, gy, 560); gl2.addColorStop(0, 'rgba(255,222,158,.46)'); gl2.addColorStop(.4, 'rgba(255,208,128,.16)'); gl2.addColorStop(1, 'rgba(255,200,110,0)');
    bg.fillStyle = gl2; bg.fillRect(0, 0, W, H); bt.needsUpdate = true;
    post.composer.render();
    cover.style.opacity = 1 - ss(seg(u, 0, .45));
    const c = caps.find(c => u >= c.t0 && u < c.t1);
    if (c) capEl.innerHTML = `<span>${c.html}</span>`;
    capEl.style.opacity = c ? ss(seg(u, c.t0, c.t0 + .1)) * (1 - ss(seg(u, c.t1 - .1, c.t1))) : 0;
    end.style.opacity = ss(seg(u, END - 1.25, END - .8)); src.style.opacity = ss(seg(u, 1.3, 1.9));
  };
}

const update = await frameSlide();
if (post.dof.ao) post.dof.ao.updateGtaoMaterial({ radius: .004, distanceExponent: 1.2, thickness: .016, scale: 1.6, distanceFallOff: .6, samples: 16 });
const S0 = +(Q.get('s0') || 0), S1 = +(Q.get('s1') || END);          // ?s0=&s1= renders a slice of the end card
window.DUR = S1 - S0;
window.render = u => update(S0 + u);
fontsReady().then(() => { window.READY = true; });
