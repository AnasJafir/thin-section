// Thin Section No. 008 — What happens inside your tooth during a root canal? The pulp, infection, the opening, files, rinse, gutta-percha, filling and crown (63.7 s; the end card is a separate scene).
// The toolkit below (renderer, studio, cut faces, geometry, text helpers) is the one No. 001 to No. 003 use.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from '/core/three/post.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EDIT, HOOK, CAPS, CUES } from './narration.js';
import { toothGeometry, toothSDF, toothMat, LES } from './tooth.js';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

const Q = new URLSearchParams(location.search);
const W = 1080, H = 1920, TAU = Math.PI * 2;
const deg = d => d * Math.PI / 180;

// ───────── renderer, studio ─────────
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(+(Q.get('pr') || 1.5)); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, W / H, .01, 200);
const post = makePost(renderer, scene, camera, W, H, { ssaa: +(Q.get('ss') || 1.5), ao: true, aoRadius: .25, aoThickness: 1, aoScale: 1.6, aoAmt: .6 });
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
  uniform vec4 uP, uLim, uC; uniform float uCut, uMode, uCapR, uCapM, uLimMode, uScale, uFR, uT; uniform vec3 uCap, uFO, uFrom; uniform vec2 uFlow; uniform mat4 projectionMatrix;
  #ifdef FLOW
  varying float vFl;
  #endif
  float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 hsh2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hsh(i), hsh(i + vec2(1., 0.)), f.x), mix(hsh(i + vec2(0., 1.)), hsh(i + vec2(1., 1.)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(p); p *= 2.03; a *= .5; } return s; }
`;
const CAPCOL = `
  vec3 capBase = uCap;
  #ifdef FRONT
    float kf = 1. - smoothstep(uFR - .05, uFR + .05, distance(vWP, uFO));
    diffuseColor.rgb = mix(uFrom, diffuseColor.rgb, kf); capBase = mix(uFrom, uCap, kf);
  #endif
  #ifdef FLOW
    if (vFl > uFlow.x || vFl < uFlow.y) discard;
  #endif
  bool capOn = false; vec3 capN = vec3(0., 0., 1.);
  if (!gl_FrontFacing && uCut > .5 && uMode < 4.5) {
    capOn = true;
    vec3 rd = normalize(vWP - cameraPosition); float dn = dot(uP.xyz, rd); vec3 hp = vWP;
    if (abs(dn) > 1e-6) { float s = -(dot(uP.xyz, cameraPosition) + uP.w) / dn; if (s > 0.) hp = cameraPosition + rd * s; }
    capN = normalize((viewMatrix * vec4(uP.xyz, 0.)).xyz); if (capN.z < 0.) capN = -capN;
    vec3 pn = uP.xyz; vec3 e1 = normalize(abs(pn.y) < .9 ? cross(pn, vec3(0., 1., 0.)) : cross(pn, vec3(1., 0., 0.))); vec3 e2 = cross(pn, e1);
    vec2 uv = vec2(dot(hp, e1), dot(hp, e2)) / uScale;
    vec3 c = capBase; float r = uCapR, m = uCapM;
    if (uMode > .5 && uMode < 1.5) {                       // olive flesh: cells, oil droplets, greener toward the skin
      float tt = length((hp - uC.xyz) * vec3(1., 1. / 1.3, 1.)) / uC.w;
      c = mix(vec3(.80, .76, .48), vec3(.56, .57, .25), smoothstep(.55, 1., tt));
      float ang = atan(hp.y - uC.y, hp.x - uC.x);
      float fib = vn(vec2(ang * 38., tt * 5.));
      c *= .95 + .08 * fbm(uv * .08) + .07 * (fib - .5);
      vec2 dg = uv * .7, dc = floor(dg), dfr = fract(dg); vec2 dh = hsh2(dc + 11.);
      float drad = .1 + .16 * dh.x, dd = length(dfr - (.5 + (dh - .5) * .5)), dsp = (1. - smoothstep(drad - .04, drad, dd)) * step(.4, dh.y);
      c = mix(c, vec3(.93, .8, .36), dsp * .8); c *= 1. - .35 * smoothstep(drad - .07, drad - .01, dd) * dsp; r = mix(.4, .05, dsp);
    } else if (uMode > 1.5 && uMode < 2.5) {               // the stone: woody grain
      float w = fbm(uv * vec2(1.2, 7.)); c = mix(vec3(.30, .21, .12), vec3(.62, .49, .33), w); r = .82;
    } else if (uMode > 2.5 && uMode < 3.5) {               // paste / pomace: crushed flesh, skin flecks, stone grit, oil
      float a = fbm(uv * 1.3), b = vn(uv * 3.1), k = vn(uv * 5.7 + 9.);
      c = capBase * (.8 + .4 * a);
      c = mix(c, vec3(.08, .07, .04), smoothstep(.78, .86, b) * .9);
      c = mix(c, vec3(.66, .58, .42), smoothstep(.84, .9, k) * .8);
      float oil = smoothstep(.8, .9, vn(uv * 4.3 + 4.));
      c = mix(c, vec3(.6, .48, .12), oil * .5); r = mix(.58, .08, oil);
    } else if (uMode > 3.5) {                              // liquid section
      c = capBase * (.94 + .08 * fbm(uv * .4)); r = uCapR;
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
const TIME = { value: 0 };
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
    uC: { value: new THREE.Vector4(...(o.center ?? [0, 0, 0, 1])) }, uScale: { value: o.scale ?? .01 },
    uFO: o.front ? o.front.O : { value: new THREE.Vector3() }, uFR: o.front ? o.front.R : { value: 1e3 }, uFrom: { value: new THREE.Color(o.from ?? '#000000') },
    uFlow: o.flow ?? { value: new THREE.Vector2(2, -1) }, uT: TIME };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', (o.flow ? '#define FLOW\nattribute float fl; varying float vFl;\n' : '') + '#include <common>\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.flow ? 'vFl = fl;' : ''))
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (inverse(viewMatrix) * mvPosition).xyz;');
    let fs = sh.fragmentShader.replace('#include <common>', (o.lim ? '#define CAP_LIM\n' : '') + (o.front ? '#define FRONT\n' : '') + (o.flow ? '#define FLOW\n' : '') + '#include <common>\n' + CAPLIB)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + CAPCOL)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (capOn) { normal = capN; nonPerturbedNormal = capN; }' + (o.flow ? '\nnormal = normalize(normal + .22 * vec3(sin(vFl * 140. - uT * 11.), cos(vFl * 90. - uT * 7.), 0.));' : ''));
    if (o.lim) fs = fs.replace('void main() {', 'void main() {\n  gl_FragDepth = gl_FragCoord.z;');
    sh.fragmentShader = fs;
  };
  m.customProgramCacheKey = () => 'cap' + (o.lim ? 'L' : '') + (o.front ? 'F' : '') + (o.flow ? 'W' : '');
  m.userData.U = U; return m;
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
const OLIVE_COLS = ['#3d4420', '#5a3a4a', '#2f2a2e', '#57602a', '#4a3a2a', '#6a4560', '#3a3f22'];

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
    const r = R * (.5 + .8 * h3(i, seed, 1)), ico = new THREE.IcosahedronGeometry(r, 5); ico.deleteAttribute('normal'); ico.deleteAttribute('uv');
    const g = displace(mergeVertices(ico), r * .35, 3 / r, i + seed);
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

// ───────── text layer ─────────
const ov = document.getElementById('ov'), svg = document.getElementById('lines');
const M = s => `<span class="m">${s}</span>`;
const div = (cls, html, css = {}) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; Object.assign(d.style, css); ov.appendChild(d); return d; };
const proj = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
function label(anchor, pin, idx, name, spec) {
  const [ax, ay] = proj(anchor), [px, py] = pin;
  const d = div('lab', `<span class="i">${idx}</span><div class="n">${name}</div>${spec ? `<div class="s">${spec}</div>` : ''}`, { right: (W - px) + 'px', top: py + 'px' });
  const r = d.getBoundingClientRect(), ex = Math.min(Math.max(ax, r.left - 14), r.right + 14), ey = Math.min(Math.max(ay, r.top - 10), r.bottom + 10);
  const mx = ex, my = ey;
  svg.insertAdjacentHTML('beforeend', `<polyline points="${ax},${ay} ${mx},${my}" fill="none" stroke="rgba(241,239,233,.75)" stroke-width="1.6"/><circle cx="${ax}" cy="${ay}" r="5" fill="#f1efe9"/><circle cx="${ax}" cy="${ay}" r="11" fill="none" stroke="rgba(241,239,233,.35)" stroke-width="1.2"/>`);
}
const kick = (n, h) => div('kick', `${M(n)}&nbsp;&nbsp;${h}`);
const sub = h => div('sub', h.replace(/(\d[\d–]*)/g, M('$1')));
const tag = h => div('tag', h);
function setCam(tgt, d, el, az, fov = 26, ox = 0, oy = 0, aper = 300, maxCoc = 12) {
  const E = deg(el), A = deg(az);
  camera.position.set(tgt.x + d * Math.cos(E) * Math.sin(A), tgt.y + d * Math.sin(E), tgt.z + d * Math.cos(E) * Math.cos(A));
  camera.fov = fov; camera.lookAt(tgt); camera.near = d * .05; camera.far = d * 12;
  camera.setViewOffset(W, H, ox, oy, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  post.dof.focus = d; post.dof.aper = aper; post.dof.maxCoc = maxCoc;
}

// ═════════════════════════ THE FILM ═════════════════════════
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = u => u * u * (3 - 2 * u);
const eio = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const eo = u => 1 - Math.pow(1 - u, 3);
const ei = u => u * u * u;
const V3 = (x, y, z = 0) => new THREE.Vector3(x, y, z);


const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const setI = (m, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => { _q.setFromEuler(_e.set(rx, ry, rz)); m.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q, _s.set(s, s, s))); };
const setIQ = (m, i, p, q, sx, sy = sx, sz = sx) => m.setMatrixAt(i, _m.compose(p, q, _s.set(sx, sy, sz)));
const inst = (g, o, n, parent) => { const m = new THREE.InstancedMesh(g, o.isMaterial ? o : phys(o), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; };
const C = h => new THREE.Color(h), lerp = (a, b, k) => a + (b - a) * k;
const tint = (m, a, b, k, ca, cb) => { m.color.lerpColors(C(a), C(b), clamp(k)); if (ca) m.userData.U.uCap.value.lerpColors(C(ca), C(cb), clamp(k)); };
function floorAt(y, x = 0, s = 8) { const f = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .45 })); f.position.set(x, y, 0); f.receiveShadow = true; scene.add(f); return f; }
function lights(tgt, S, az = 0) {            // the studio around a subject of size S (m)
  const A = deg(az);
  key.position.set(tgt.x - 1.6 * S * Math.cos(A - .9), tgt.y + 3.2 * S, tgt.z + 1.6 * S * Math.sin(A + .9) + 1.6 * S); key.target.position.copy(tgt);
  const sc = key.shadow.camera; Object.assign(sc, { left: -2 * S, right: 2 * S, top: 2 * S, bottom: -2 * S, near: .1 * S, far: 9 * S }); sc.updateProjectionMatrix(); key.shadow.normalBias = .004 * S;
  rim.width = 2.6 * S; rim.height = .7 * S; rim.position.set(tgt.x + 1.7 * S * Math.sin(A + 2.6), tgt.y + 1.2 * S, tgt.z + 1.7 * S * Math.cos(A + 2.6)); rim.lookAt(tgt);
  top.width = top.height = 3 * S; top.position.set(tgt.x, tgt.y + 3.2 * S, tgt.z); top.lookAt(tgt);
}
const lumpy = (a, f, sd = 0) => (x, y, z) => a * 2 * (noise3(x * f + 3 + sd, y * f, z * f) - .5);

// ═════════════════════════ No. 008 · WHAT HAPPENS INSIDE YOUR TOOTH DURING A ROOT CANAL? ═════════════════════════
// The molar is the teaching model of No. 004 and No. 007. Instruments, gutta-percha and the crown are simplified; the steps follow the AAE's description.
const YS = { gm: 0, th: -10 };
const SCN = {};
const TG = toothGeometry(150);
const toothMatF = (cut, les, rc, rc2) => toothMat(cut ? CUTS[cut] : null, les, 1, TIME, rc, rc2);
const toothMesh = (parent, mat, K) => { const m = mesh(TG, mat, parent); m.scale.setScalar(K); return m; };
const fixInv = m => { m.updateWorldMatrix(true, false); m.material.userData.U.uInv.value.copy(m.matrixWorld).invert(); };
const sst = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const smaxJ = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };
{ let y = 1; while (y > 0 && toothSDF(LES.x, y, LES.z) > 0) y -= .002; LES.top = y; }
const porcelain = () => new THREE.MeshPhysicalMaterial({ color: '#f3efe6', roughness: .16, clearcoat: 1, clearcoatRoughness: .06, sheen: .2, side: THREE.DoubleSide });

// ── 1 · life size: a molar with a cavity, an endodontic file and a gutta-percha point beside it; at the end, the same molar under its crown
const gm = SCN.gm = grp(scene, [0, YS.gm, 0]); floorAt(YS.gm, 0, .8);
const KG = .009, LESG = { value: new THREE.Vector4(1, 1, 0, 0) }, RCG = { value: new THREE.Vector4() };
const gmT = grp(gm, [-.006, 1.31 * KG, 0]); gmT.rotation.y = deg(-25);
const gTooth = toothMesh(gmT, toothMatF(null, LESG, RCG), KG);
const crownClipG = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(1.31 * KG + .02 * KG));
const gCrownMat = porcelain(); gCrownMat.clippingPlanes = [crownClipG];
const gCrown = mesh(TG, gCrownMat, gmT); gCrown.scale.set(KG * 1.035, KG * 1.03, KG * 1.035); gCrown.position.y = -.004 * KG; gCrown.visible = false;
function fileGeo(L, r0, r1, handle) {                     // an endodontic file: a tapered, twisted steel shank under a coloured handle (in metres)
  const g = new THREE.CylinderGeometry(r1, r0, L, 18, 120, false), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const u = (v.y + L / 2) / L, a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z);
    if (r < 1e-9) continue; const k = 1 + .28 * Math.sin(2 * a + u * L / r0 * 3.2) * (u < .985 ? 1 : 0);
    p.setXYZ(i, v.x * k, v.y, v.z * k);
  }
  g.computeVertexNormals(); g.translate(0, L / 2, 0);
  const h = new THREE.CylinderGeometry(handle, handle, handle * 4, 32, 1); h.translate(0, L + handle * 2, 0);
  return [g, h];
}
const steel = phys({ color: '#d4d8dc', metal: 1, rough: .25 });
{
  const [s, h] = fileGeo(.016, .0004, .00012, .0018);
  const f = grp(gm, [.016, .0018, .006]); f.rotation.set(0, deg(30), deg(90));
  mesh(s, steel, f); mesh(h, phys({ color: '#e7c23b', rough: .4, cc: .5 }), f);
  const gp = new THREE.CylinderGeometry(.0006, .0001, .028, 24, 1); gp.rotateZ(Math.PI / 2);
  mesh(gp, phys({ color: '#e8805a', rough: .55, sheen: .4 }), gm, [.018, .0006, -.006], [0, deg(-20), 0]);
}

// ── 2 · the teaching model, ≈ 1 m tall, cut front to back, with its gum around the neck
const th = SCN.th = grp(scene, [0, YS.th, 0]); cutPlane('th', 1e4); floorAt(YS.th, 0, 12);
const KT = .42, TO = V3(0, .06 + .12 + 1.32 * KT, 0), LEST = { value: new THREE.Vector4() };
const RCT = { value: new THREE.Vector4() }, RCT2 = { value: new THREE.Vector4() };
const tTooth = toothMesh(th, toothMatF('th', LEST, RCT, RCT2), KT); tTooth.position.copy(TO);
const TW = (x, y, z = 0) => V3(x * KT, y * KT + TO.y + YS.th, z * KT);
mesh(box(1.1, .06, .8, 0, .03, 0), phys({ color: '#232527', rough: .9 }), th);
mesh(cylY(.012, .06, .2, 24), phys({ ...MAT.steelDark(), rough: .5 }), th, [-.35 * KT, 0, 0]);
mesh(cylY(.012, .06, .2, 24), phys({ ...MAT.steelDark(), rough: .5 }), th, [.22 * KT, 0, 0]);
const GUMTOP = .09, GUMLOW = -.3;                                  // the gum margin, healthy and receded (tooth units)
const recede = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
const gumGeo = (() => {
  const N = 120, S = 1.0, OY = -.25, mc = new MarchingCubes(N, new THREE.MeshBasicMaterial(), false, false, 500000); mc.isolation = 0;
  const f = mc.field, h = N / 2;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i - h) / h * S, y = (j - h) / h * S + OY, z = (k - h) / h * S, d = toothSDF(x, y, z);
    const thk = .035 + .06 * sst(.06, -.3, y);
    let s = smaxJ(d - thk, -d - .004, .02); s = smaxJ(s, y - GUMTOP, .035); s = Math.max(s, -.75 - y);
    f[i + j * N + k * N * N] = -s;
  }
  mc.update();
  const n = mc.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    pos.set([mc.positionArray[v * 3] * S, mc.positionArray[v * 3 + 1] * S + OY, mc.positionArray[v * 3 + 2] * S], v * 3);
    const nx = mc.normalArray[v * 3], ny = mc.normalArray[v * 3 + 1], nz = mc.normalArray[v * 3 + 2], l = Math.hypot(nx, ny, nz) || 1;
    nor.set([nx / l, ny / l, nz / l], v * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  mc.geometry.dispose(); g.computeBoundingSphere(); return g;
})();
const gumMat = new THREE.MeshPhysicalMaterial({ color: '#d77b86', roughness: .42, sheen: .6, sheenRoughness: .4, sheenColor: new THREE.Color('#ffd0d6'), clearcoat: .5, clearcoatRoughness: .25, side: THREE.DoubleSide });
gumMat.clippingPlanes = [CUTS.th.pl, recede];
const gum = mesh(gumGeo, gumMat, th); gum.scale.setScalar(KT); gum.position.copy(TO);


const crownClipT = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const tCrownMat = porcelain();
tCrownMat.clippingPlanes = [CUTS.th.pl, crownClipT];
const tCrown = mesh(TG, tCrownMat, th); tCrown.scale.set(KT * 1.035, KT * 1.03, KT * 1.035); tCrown.position.copy(TO);
// the abscess: a pocket of pus at the tip of a root
const absG = displace(mergeVertices((() => { const g = new THREE.SphereGeometry(1, 48, 32); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; })()), .12, 2.5, 4);
const abscess = mesh(absG, phys({ color: '#d8b04a', rough: .4, cc: .6, ccr: .2, sheen: .5, emis: '#2a0d04' }), scene); abscess.position.copy(TW(-.37, -1.31, 0)); abscess.castShadow = false;   // in world coordinates (TW), so not under th
// instruments, in metres along each canal: files, then gutta-percha points
const CAN = [[V3(-.25, .12, 0), V3(-.34, -1.17, 0)], [V3(.25, .12, 0), V3(.225, -1.15, 0)]].map(([a, b]) => ({ a: TW(a.x, a.y, 0), b: TW(b.x, b.y, 0) }));
const FL = CAN.map(() => { const [s, h] = fileGeo(1.05, .014, .004, .045), g = grp(scene); mesh(s, steel, g); mesh(h, phys({ color: '#e7c23b', rough: .4, cc: .5 }), g); g.visible = false; return g; });
const GP = CAN.map(() => { const g = grp(scene); const c = new THREE.CylinderGeometry(.016, .005, 1.05, 24, 1); c.translate(0, .525, 0); mesh(c, phys({ color: '#e8805a', rough: .5, sheen: .4 }), g); g.visible = false; return g; });
function along(g, k, depth, lift = 0) {           // place an instrument with its tip `depth` (0 … 1) of the way down canal k, its shank up through the opening
  const { a, b } = CAN[k], dir = b.clone().sub(a), L = dir.length(); dir.normalize();
  g.position.copy(a).addScaledVector(dir, depth * L).addScaledVector(dir, -lift);
  g.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.clone().negate());
}

// ───────── the film runs on the narration's clock ─────────
const R = (t, a, b) => ss(seg(t, a, b));
// shots: [t, x, y, d, elevation, azimuth, ox, oy]
const SH = [
  { S: .06, k: [[0, .001, YS.gm + .01, .14, 12, 22, 0, -250], [4.4, .001, YS.gm + .01, .125, 14, 14, 0, -250]] },
  { S: 1.1, k: [[5.0, 0, YS.th + .66, 4.4, 8, 16, 0, -40], [9.5, 0, YS.th + .7, 3.9, 7, 6, 0, -40], [10.0, 0, YS.th + .55, 3.6, 4, 4, 0, -40], [13.9, 0, YS.th + .3, 3.3, 0, -2, 0, -40],
    [14.5, 0, YS.th + .76, 1.9, 6, -4, 0, -40], [19.9, 0, YS.th + .76, 1.7, 6, 4, 0, -40], [20.4, -.1, YS.th + .3, 1.9, 4, 4, 0, -40], [24.7, -.12, YS.th + .28, 1.7, 4, -2, 0, -40],
    [25.4, 0, YS.th + .82, 2.0, 22, -6, 0, -40], [30.1, 0, YS.th + .8, 1.8, 20, 4, 0, -40], [30.6, 0, YS.th + .5, 3.4, 6, -4, 0, -40], [38.0, 0, YS.th + .5, 3.2, 6, 4, 0, -40],
    [38.6, 0, YS.th + .45, 3.2, 5, -4, 0, -40], [43.4, 0, YS.th + .45, 3.0, 5, 3, 0, -40], [44.0, 0, YS.th + .78, 2.3, 12, -6, 0, -40], [48.9, 0, YS.th + .76, 2.6, 10, 6, 0, -40],
    [49.6, 0, YS.th + .55, 3.9, 6, 12, 0, -40], [54.6, 0, YS.th + .6, 4.2, 6, 20, 0, -40], [55.1, 0, YS.th + .6, 4.3, 7, 22, 0, -40], [58.1, 0, YS.th + .62, 4.6, 8, 28, 0, -40]] },
  { S: .06, k: [[58.8, .002, YS.gm + .011, .15, 20, -20, 0, -40], [EDIT, .002, YS.gm + .012, .13, 24, -30, 0, -40]] },
];
function camAt(t) {
  let A, B, u, S;
  for (let i = 0; i < SH.length; i++) {
    const k = SH[i].k, nx = SH[i + 1];
    if (t <= k[k.length - 1][0] || !nx) { let j = 0; while (j < k.length - 2 && t > k[j + 1][0]) j++; A = k[j]; B = k[j + 1] ?? k[j]; u = ss(seg(t, A[0], B[0])); if (B[0] - A[0] < .8) u = eio(seg(t, A[0], B[0])); S = SH[i].S; break; }
    if (t < nx.k[0][0]) { A = k[k.length - 1]; B = nx.k[0]; u = eio(seg(t, A[0], B[0])); S = Math.exp(lerp(Math.log(SH[i].S), Math.log(nx.S), u)); break; }
  }
  const v = i => lerp(A[i], B[i], u), tg = V3(v(1), v(2), 0);
  const d = Math.exp(lerp(Math.log(A[3]), Math.log(B[3]), u));
  lights(tg, S, v(5)); setCam(tg, d, v(4), v(5), 26, v(6), v(7), 9 * d);
}
function state(t) {
  TIME.value = t;
  CUTS.th.set(t < 5.6 ? 1e4 : lerp(.5, 0, eio(seg(t, 5.6, 6.5))));
  recede.constant = 1e4;
  // the pulp gets inflamed (n04), hurts (n05); the opening (n06), cleaning (n07), rinse (n08), gutta-percha (n09), seal and crown (n10)
  RCT2.value.set(R(t, 34.9, 35.8) * (1 - R(t, 37.6, 38.4)), R(t, 14.8, 17.0), 0, 0);
  const dk = R(t, 14.6, 16.2) * (t < 25.3 ? 1 : 0);                                                  // deep decay reaches the pulp (n04), gone once the tooth is opened
  LEST.value.set(dk, dk, R(t, 15.0, 17.2) * (t < 25.3 ? 1 : 0), t > 20.6 && t < 24.8 ? 1 : 0);
  RCT.value.set(R(t, 26.0, 29.0), R(t, 30.8, 34.3), R(t, 39.8, 42.8), R(t, 44.3, 46.2));
  abscess.visible = t > 20.5 && t < 25.3; abscess.scale.setScalar(.042 * eo(seg(t, 20.6, 21.6)) * (1 + .04 * Math.sin(t * 5)));
  // files: canal 1, then canal 2, with a small in-and-out stroke
  const f1 = seg(t, 30.7, 32.6), f2 = seg(t, 32.4, 34.3);
  FL[0].visible = f1 > 0 && f1 < 1; FL[1].visible = f2 > 0 && f2 < 1;
  along(FL[0], 0, lerp(-.25, .97, eio(clamp(f1 * 1.6))) - .25 * R(f1, .8, 1), .04 * Math.sin(t * 14));
  along(FL[1], 1, lerp(-.25, .97, eio(clamp(f2 * 1.6))) - .25 * R(f2, .8, 1), .04 * Math.sin(t * 14 + 1));
  // gutta-percha points go down both canals, then become the fill
  const g = seg(t, 38.8, 40.3);
  for (let k = 0; k < 2; k++) { GP[k].visible = g > 0 && t < 42.9; along(GP[k], k, lerp(-.3, .99, eio(g)) - .02 * R(t, 40.3, 42.8)); }
  // the crown comes down over the tooth (model) and is on it at the end (life size)
  const cr = R(t, 46.6, 48.6); tCrown.visible = t > 46.4; tCrown.position.y = TO.y + .5 * (1 - eo(cr)); crownClipT.constant = -(TO.y + YS.th + .015 * KT);
  gCrown.visible = t > 58.0; RCG.value.set(t > 58 ? 1 : 0, 0, 0, t > 58 ? 1 : 0); LESG.value.set(t > 58 ? 0 : 1, t > 58 ? 0 : 1, 0, 0);
}
const _v = V3(0, 0, 0);

// ───────── text layer: Thin Section (brand.css) ─────────
const STAIN = '#EE6C8A'; document.documentElement.style.setProperty('--stain', STAIN);
const MARK = `<svg class="mk" viewBox="0 0 132 44" width="66" height="22"><rect x="2" y="2" width="128" height="40" rx="2.5" fill="rgba(241,239,233,.08)" stroke="#F1EFE9" stroke-width="3.6"/><path fill-rule="evenodd" fill="${STAIN}" d="M31.6 22a18.4 12.4 0 1 0 36.8 0a18.4 12.4 0 1 0 -36.8 0zM42 22a8 4.2 0 1 1 16 0a8 4.2 0 1 1 -16 0z"/><rect x="94" y="3.6" width="34.4" height="36.8" fill="#F1EFE9"/><rect x="94" y="3.6" width="5.6" height="36.8" fill="${STAIN}"/></svg>`;
div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '460px', background: 'linear-gradient(rgba(11,12,14,.8), rgba(11,12,14,.62) 300px, rgba(11,12,14,0))' });
const scrim = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '820px', background: 'linear-gradient(rgba(11,12,14,.62), rgba(11,12,14,.38) 62%, rgba(11,12,14,0))' });
div('brand', `${MARK}<span class="wm"><i>Thin</i><b>Section</b></span><span class="no">No. 008</span>`);
const hookEl = div('hook', HOOK);
const KICKS = [[5.0, 13.9, '01', 'A molar · teaching model'], [14.5, 24.7, '02', 'When the pulp is infected'], [25.4, 48.9, '03', 'Root canal treatment'], [49.6, 58.1, '04', 'Afterwards']]
  .map(([a, b, n, h]) => ({ a, b, d: div('fig', `<b>Fig. ${n}</b>&nbsp;&nbsp;${h}`) }));
const fileTip = k => () => FL[k].position.clone();
const LAB = [
  { id: 'enamel', plate: 1, i: '01', name: 'Enamel', sub: '', on: 6.6, out: 9.3, at: () => TW(-.47, .42, 0), pin: [440, 1180] },
  { id: 'dentin', plate: 1, i: '02', name: 'Dentin', sub: '', on: 7.1, out: 9.3, at: () => TW(.36, .05, 0), pin: [1000, 1180] },
  { id: 'pulp', i: '03', name: 'Pulp', sub: 'nerves, blood vessels', on: 7.7, out: 9.4, at: () => TW(.02, .22, 0), pin: [1000, 470] },
  { id: 'canal', plate: 1, i: '01', name: 'Root canal', sub: 'pulp down to the root tip', on: 10.6, out: 13.7, at: () => TW(-.3, -.55, 0), pin: [440, 1180] },
  { id: 'inflamed', plate: 1, i: '01', name: 'Inflamed pulp', sub: 'bacteria inside', on: 16.0, out: 19.7, at: () => TW(.05, .2, 0), pin: [1000, 1180] },
  { id: 'abscess', plate: 1, i: '01', name: 'Abscess', sub: 'at the tip of the root', on: 21.4, out: 24.5, at: () => abscess.position.clone(), pin: [1000, 1180] },
  { id: 'opening', i: '01', name: 'Access opening', sub: 'through the crown', on: 27.2, out: 29.9, at: () => TW(.02, .7, 0), pin: [1000, 470] },
  { id: 'file', plate: 1, i: '01', name: 'Endodontic file', sub: 'removes the pulp', on: 31.2, out: 34.1, at: () => FL[FL[0].visible ? 0 : 1].position.clone().add(V3(0, .25, 0)), pin: [1000, 1180] },
  { id: 'rinse', plate: 1, i: '01', name: 'Disinfecting rinse', sub: '', on: 35.4, out: 37.8, at: () => TW(.24, -.3, 0), pin: [1000, 1180] },
  { id: 'gp', plate: 1, i: '01', name: 'Gutta-percha', sub: 'a rubber-like filling', on: 40.0, out: 43.2, at: () => TW(.24, -.6, 0), pin: [1000, 1180] },
  { id: 'filling', i: '01', name: 'Filling', sub: 'closes the opening', on: 45.0, out: 46.8, at: () => TW(.02, .55, 0), pin: [1000, 470] },
  { id: 'crown', i: '02', name: 'Crown', sub: 'protects the tooth', on: 47.6, out: 48.8, at: () => TW(.4, .55, .2), pin: [1000, 470] },
  { id: 'tissues', plate: 1, i: '01', name: 'Surrounding tissues', sub: 'keep the root alive', on: 51.6, out: 54.4, at: () => TW(.5, -.35, .1), pin: [1000, 1180] },
].map(l => {
  const box = div('lab r' + (l.plate ? ' p' : ''), `<span class="i">${l.i}</span><div class="n">${l.name}</div>${l.sub ? `<div class="s">${l.sub}</div>` : ''}`);
  const NS = 'http://www.w3.org/2000/svg', ln = document.createElementNS(NS, 'line'), c1 = document.createElementNS(NS, 'circle'), c2 = document.createElementNS(NS, 'circle');
  ln.setAttribute('stroke', 'rgba(241,239,233,.72)'); ln.setAttribute('stroke-width', '1.6');
  c1.setAttribute('r', 5); c1.setAttribute('fill', '#f1efe9'); c2.setAttribute('fill', 'none'); c2.setAttribute('stroke', STAIN); c2.setAttribute('stroke-width', '1.8');
  svg.append(ln, c1, c2); return { ...l, box, ln, c1, c2 };
});
const TAGS = [{ h: '<b>numbed</b> first', on: 25.8, out: 30.0 }, { h: 'usually no worse than a <b>filling</b>', on: 27.0, out: 30.0, top: 352 },
  { h: 'canal by canal', on: 31.0, out: 34.2 }, { h: 'tooth <b>saved</b>, not pulled', on: 50.0, out: 54.5 }, { h: 'can last a <b>lifetime</b>', on: 55.4, out: 58.1 }]
  .map(g => ({ ...g, d: div('chip', g.h, { left: 'auto', right: '80px', top: (g.top ?? 268) + 'px' }) }));
const capEl = div('cap', '');
const cover = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '1920px', background: '#0B0C0E', opacity: 0 });
function overlay(t) {
  const hk = 1 - ss(seg(t, 4.05, 4.45)); hookEl.style.opacity = hk; scrim.style.opacity = hk;
  for (const k of KICKS) k.d.style.opacity = ss(seg(t, k.a + .1, k.a + .5)) * (1 - ss(seg(t, k.b - .4, k.b)));
  for (const l of LAB) {
    const vis = t >= l.on && t < l.out + .35;
    if (!vis) { l.box.style.opacity = 0; for (const e of [l.ln, l.c1, l.c2]) e.setAttribute('opacity', 0); continue; }
    const [ax, ay] = proj(l.at()), grow = eo(seg(t, l.on, l.on + .38)), txt = ss(seg(t, l.on + .18, l.on + .5)), gone = 1 - ss(seg(t, l.out, l.out + .35)), [px, py] = l.pin;
    l.box.style.right = (W - px) + 'px'; l.box.style.top = (py + 10 * (1 - txt)) + 'px'; l.box.style.opacity = txt * gone;
    const r = l.box.getBoundingClientRect(), ex = clamp(ax, r.left - 16, r.right + 16), ey = clamp(ay, r.top - 12, r.bottom + 12);
    l.ln.setAttribute('x1', ax); l.ln.setAttribute('y1', ay); l.ln.setAttribute('x2', ax + (ex - ax) * grow); l.ln.setAttribute('y2', ay + (ey - ay) * grow);
    l.c1.setAttribute('cx', ax); l.c1.setAttribute('cy', ay); l.c2.setAttribute('cx', ax); l.c2.setAttribute('cy', ay); l.c2.setAttribute('r', 5 + 6.5 * grow);
    for (const e of [l.ln, l.c1, l.c2]) e.setAttribute('opacity', gone);
  }
  for (const g of TAGS) g.d.style.opacity = ss(seg(t, g.on, g.on + .3)) * (1 - ss(seg(t, g.out, g.out + .3)));
  const c = CAPS.find(c => t >= c.t0 && t < c.t1 && c.t0 < EDIT);
  if (c) capEl.innerHTML = `<span>${c.html}</span>`;
  capEl.style.opacity = c ? ss(seg(t, c.t0, c.t0 + .1)) * (1 - ss(seg(t, c.t1 - .1, c.t1))) : 0;
  cover.style.opacity = ss(seg(t, EDIT - .32, EDIT - .04));
}

function frame(t) {
  state(t); camAt(t);
  for (const k in SCN) SCN[k].visible = Math.abs(camera.position.y - SCN[k].position.y) < 6;
  for (const g of [...FL, ...GP]) if (Math.abs(camera.position.y - YS.th) > 6) g.visible = false;
  scene.updateMatrixWorld(true); fixInv(gTooth); fixInv(tTooth); post.composer.render(); overlay(t);
}
const S0 = +(Q.get('s0') || 0), S1 = +(Q.get('s1') || EDIT);
window.DUR = S1 - S0;
window.render = u => frame(S0 + u);

// ───────── sound and cue events, on the film's clock (read by mix_008.py) ─────────
{
  const ev = [], at = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o }), rnd = (t, k) => h3(t, k, 1);
  at(.2, 'bed', { t1: 4.5, lo: 2500, hi: 8000, v: .015 });
  for (const a of [4.5, 58.7]) at(a - .05, 'whoosh', { d: 1.0, v: .7 });
  for (const a of [10.0, 14.4, 20.3, 25.3, 30.5, 38.5, 43.9, 49.5]) at(a - .05, 'whoosh', { d: .8, v: .35 });
  at(5.6, 'cut'); at(5.65, 'slide', { v: .5 });
  at(15.0, 'bed', { t1: 19.8, lo: 80, hi: 500, v: .035, mod: .5 });                                                // the infection
  for (let t = 20.8; t < 24.6; t += .62) { at(t, 'beat', { v: .9 }); at(t + .22, 'beat', { v: .55 }); }             // it throbs
  at(26.6, 'bed', { t1: 29.8, lo: 1800, hi: 6000, v: .03, mod: 9 });                                                // the opening
  for (let t = 30.8; t < 34.2; t += .22) at(t + .05 * rnd(t, 1), 'tick', { v: .12 + .1 * rnd(t, 2), pan: (rnd(t, 3) - .5) * .5 });   // files
  at(34.9, 'bed', { t1: 38.0, lo: 300, hi: 2200, v: .035, mod: .8 });                                               // the rinse
  at(38.9, 'slide', { v: .35 }); at(40.3, 'plop', { v: .35 });                                                      // gutta-percha
  at(44.4, 'slide', { v: .3 }); at(48.55, 'land', { v: .7 });                                                       // filling, crown
  at(59.0, 'bed', { t1: 63.4, lo: 2500, hi: 8000, v: .015 });
  for (const l of LAB) at(l.on, 'label', { id: l.id });
  for (const c of CUES) ev.push({ t: c.t0, type: 'sub', t1: c.t1, text: c.text });
  window.EV = ev.sort((a, b) => a.t - b.t);
}
Promise.all(['600 100px "Newsreader"', '280 34px "Newsreader"', 'italic 500 100px "Newsreader"', '580 54px "Newsreader"', '600 50px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f))).then(() => { frame(S0); window.READY = true; });
