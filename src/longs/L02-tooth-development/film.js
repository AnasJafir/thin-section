// Thin Section L02 — How a tooth is built: from a fold of cells to the first bite (16:9 long film, 4 min 44 with its end card). One page, one clock.
// The toolkit below (renderer, studio, cut faces, geometry, text helpers) is the one No. 001 to No. 003 use.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from '/core/three/post.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EDIT, END, TOTAL, HOOK, CHAP, T, CAPS, CUES } from './narration.js';
import { toothGeometry, toothSDF, toothMat, LES, TOOTH_GLSL } from './tooth.js';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

const Q = new URLSearchParams(location.search);
const W = 1920, H = 1080, TAU = Math.PI * 2;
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
  const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const g = c.getContext('2d');
  const gr = g.createRadialGradient(1060, 520, 80, 960, 540, 1500);
  gr.addColorStop(0, '#383a3e'); gr.addColorStop(.45, '#232528'); gr.addColorStop(1, '#0c0d0f');
  g.fillStyle = gr; g.fillRect(0, 0, 1920, 1080);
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

// ═════════════════════════ L02 · HOW A TOOTH IS BUILT ═════════════════════════
// Two places: the life-size molar (hook and end, y = 0) and the section slab (y = YB): a block of jaw tissue whose front face is a
// stained section, drawn in its shader from signed-distance shapes, so every stage (ridge, bud, cap, bell, dentin and enamel, roots,
// coming out) is one set of numbers on one face. Shapes are in tooth units (1 ≈ 9 mm, neck at y = 0, as in tooth.js).
const SCN = {};
const TG = toothGeometry(150);
const fixInv = m => { m.updateWorldMatrix(true, false); m.material.userData.U.uInv.value.copy(m.matrixWorld).invert(); };
const R = (t, a, b) => ss(seg(t, a, b));
const tt = (id, k = 0) => T[id][k];                                   // a line's start (k = 0) or end (k = 1)

// ── 1 · life size: the molar on the table (hook and end)
const gm = SCN.gm = grp(scene, [0, 0, 0]); floorAt(0, 0, .8);
const KG = .009;
const gmT = grp(gm, [0, 1.31 * KG, 0]); gmT.rotation.y = deg(-25);
const gTooth = mesh(TG, toothMat(null, { value: new THREE.Vector4() }, 1, TIME), gmT); gTooth.scale.setScalar(KG);

// ── 2 · the section slab
const YB = -20, K = .42;                                              // world y of the slab group, metres per tooth unit
const XW = 3.4, YT = .12, YBOT = -3.0, ZD = 2.6, ZSL = .12;                       // half width, top (the mouth's surface) and bottom (tooth units), depth (m)
const sl = SCN.sl = grp(scene, [0, YB, 0]); floorAt(YB + YBOT * K, 0, 14);
cutPlane('sl', -.002);
const U = {
  uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector4() }, uD: { value: new THREE.Vector4() }, uT: TIME,
};
const SECTION_GLSL = TOOTH_GLSL + `
uniform vec4 uA, uB, uC, uD; uniform float uT;
float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hh(i), hh(i + vec2(1., 0.)), u.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1., 1.)), u.x), u.y); }
float fb2(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a * vn2(p); p *= 2.03; a *= .5; } return v; }
float nuc(vec2 p, float d, float s){          // cell nuclei: dark ovals, d per unit, radius s (in cells)
  vec2 g = p * d, i = floor(g), f = fract(g); float m = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 o = vec2(float(x), float(y));
    vec2 r = o + vec2(hh(i + o), hh(i + o + 7.3)) * .7 + .15 - f; m = max(m, 1. - smoothstep(s * .65, s, length(r * vec2(1., 1.25)))); }
  return m;
}
float sdE(vec2 p, vec2 c, vec2 r){ vec2 q = (p - c) / r; return (length(q) - 1.) * min(r.x, r.y); }
float zs(float y){ return ZSL * smoothstep(-.1, .2, y); }               // the section passes through two cusps in the crown, through the canals in the roots
float tooth2(vec2 q){ return toothSDF(vec3(q, zs(q.y))); }
float dej2(vec2 q){ return toothSDF(vec3(q, zs(q.y))) + enamelT(q.y); }       // < 0 inside the dentin (and the pulp)
float pulp2(vec2 q){ return pulpSDF(vec3(q, zs(q.y))); }
vec3 SEC(vec2 f, out float rgh){
  // f: face point (tooth units). The tooth's own frame q moves up as it erupts (uC.w = its offset dy, −1.15 … 0).
  float dy = uC.w; vec2 q = f - vec2(0., dy);
  float ysurf = .12 + .05 * exp(-f.x * f.x * 3.) * smoothstep(-.6, -.2, dy) * (1. - smoothstep(-.12, 0., dy));   // the gum swells as the crown nears it
  rgh = .55;
  // ── soft tissue: mesenchyme under the mouth's lining
  vec3 mes = vec3(.93, .74, .78) * (.92 + .12 * fb2(f * 3.)); mes = mix(mes, vec3(.55, .25, .45), .55 * nuc(f, 22., .2));
  vec3 c = mes;
  // ── bone (laid down by the sac in chapter 4), around a crypt that follows the tooth
  float td = tooth2(q), crest = -.05;
  float marg = .06 + .3 * smoothstep(-.1, .5, q.y) * (1. - uD.x);       // a wide crypt around the crown until it is out
  float bone = uC.y * step(f.y, crest - .02 * fb2(f * 6.)) * smoothstep(0., .03, td - marg) * step(YBOT_ + .02, f.y);
  if (bone > 0.){
    float tr = fb2(f * 11. + 3.); vec3 bc = mix(vec3(.84, .42, .54), vec3(.96, .84, .87), smoothstep(.56, .64, tr));   // trabeculae, marrow between them
    bc = mix(bc, vec3(.4, .12, .3), .7 * nuc(f + 9., 26., .14) * (1. - smoothstep(.56, .64, tr)));
    c = mix(c, bc, bone); rgh = mix(rgh, .7, bone);
  }
  // ── the mouth's lining (oral epithelium) and, in chapter 1, the dental lamina growing down from it
  float epi = smoothstep(.0, .01, f.y - (ysurf - .07));
  float lamBot = mix(ysurf - .02, .62 + dy, uA.x);                     // the ridge sinks to the top of the germ
  float lamW = .05 * (1. - .7 * uB.w);
  float lam = step(abs(f.x) - lamW * (1. + .3 * sin(f.y * 18.)), 0.) * step(lamBot, f.y) * step(f.y, ysurf) * (1. - uB.w * step(f.y, ysurf - .25 - .3 * fb2(f * 8.)));
  vec3 ec = mix(vec3(.62, .28, .55), vec3(.38, .12, .36), .8 * nuc(f, 34., .3));
  c = mix(c, ec, max(epi, lam));
  // ── the tooth germ: enamel organ (EO), dental papilla (P), dental sac (S). bud → cap → bell, by uA.y (bud), uA.z (cap), uA.w (bell)
  float bud = sdE(q, vec2(0., .5), vec2(.3, .26) * (.2 + .8 * uA.y));
  float cap = max(sdE(q, vec2(0., .38), vec2(.56, .42)), -sdE(q, vec2(0., .02), vec2(.4, .46)));
  cap = max(cap, -(q.y + .06));
  float dj = dej2(q);
  float bell = max(max(dj - .26, -dj), -(q.y + .04));
  float eo = mix(mix(bud, cap, uA.z), bell, uA.w);
  float papB = sdE(q, vec2(0., .12), vec2(.5, .3)), papC = sdE(q, vec2(0., .04), vec2(.38, .44)), papL = max(dj, -(q.y + .3));
  float pap = mix(mix(papB, papC, uA.z), papL, uA.w);
  float germ = step(.001, uA.y);
  if (germ > 0.){
    // the sac: fibrous rings around enamel organ and papilla
    float out_ = min(eo, pap + .03);
    float sac = (1. - smoothstep(.08, .11, out_)) * step(0., out_) * uA.z * (1. - uC.y * smoothstep(-.1, .3, -q.y)) * (1. - uD.x);
    vec3 sc = mix(vec3(.92, .68, .74), vec3(.76, .42, .56), .35 + .2 * sin(out_ * 260. + fb2(q * 9.) * 4.));
    c = mix(c, sc, .7 * sac);
    // the papilla: crowded cells
    float pp = 1. - smoothstep(0., .015, pap);
    vec3 pc = mix(vec3(.86, .6, .74), vec3(.45, .14, .4), .9 * nuc(q, 40., .32));
    c = mix(c, pc, pp * uD.w * smoothstep(-.4, -.1, q.y + .3 * uA.w) * (1. - uC.y * step(q.y, -.05)));
    // the enamel organ: pale star-shaped cells inside, a darker cell layer at its rims
    float e_in = 1. - smoothstep(0., .012, eo);
    vec3 eoc = mix(vec3(.84, .74, .92), vec3(.58, .38, .7), .45 * nuc(q + 3., 20., .18));
    eoc = mix(mix(vec3(.66, .34, .6), vec3(.4, .14, .4), .8 * nuc(q, 34., .3)), eoc, smoothstep(.15, .7, uA.z));
    eoc = mix(eoc, vec3(.5, .2, .5), (1. - smoothstep(.0, .03, abs(eo + .015))) * .85);        // outer and inner enamel epithelium
    c = mix(c, eoc, e_in * (1. - uD.x));
  }
  // ── hard tissue: dentin first (from the cusp tips down), then enamel; then the roots (uC.x)
  float yR = mix(-.05, -1.32, uC.x);
  float gD = clamp((uB.x * 1.7 - (.8 - q.y)) / .25, 0., 1.), gE = clamp((uB.y * 1.7 - (.8 - q.y)) / .25, 0., 1.);
  float fD = .45 * gD;                                                  // how deep the dentin front has moved in from the outline
  bool crownZ = q.y > -.05, rootZ = q.y <= -.05 && q.y > yR;
  float pd = pulp2(q);
  bool den = dj < 0. && pd > 0. && ((crownZ && -dj < fD) || rootZ);
  bool ena = crownZ && dj >= 0. && td < 0. && dj < enamelT(q.y) * gE;
  if (den){ c = vec3(.9, .76, .5) * (.95 + .06 * sin(atan(q.y - .2, q.x) * 160.)); rgh = .45;
    c = mix(c, vec3(.97, .9, .72), (1. - smoothstep(0., .025, abs(-dj - fD + .012))) * step(.01, gD) * (crownZ ? 1. : 0.)); }      // predentin at the front
  if (ena){ c = vec3(1.02, 1.01, .98) * (.95 + .06 * vn2(q * 120.)); rgh = .18; }
  // the cell layers that build them: odontoblasts on the dentin's inner front, ameloblasts on the enamel's outer front
  float showC = uB.z;
  float od = (1. - smoothstep(.0, .022, abs(-dj - fD - .022))) * step(0., -dj) * (crownZ ? 1. : 0.) * step(.0, pd);
  float am = (1. - smoothstep(.0, .022, abs(dj - enamelT(q.y) * gE - .02))) * step(0., dj) * (crownZ ? 1. : 0.) * step(td, .3);
  float stripes = .55 + .45 * sin(atan(q.y - .2, q.x) * 300.);
  c = mix(c, vec3(.42, .12, .44), showC * od * stripes * germ);
  c = mix(c, vec3(.35, .1, .5), showC * am * stripes * germ * step(.001, uB.y + uB.z * .5));
  // the pulp, once walled in
  if (pd < 0. && (crownZ || rootZ) && uB.x > .05){ c = mix(c, vec3(.78, .32, .38) * (.9 + .15 * fb2(q * 14.)), .8 * smoothstep(.05, .4, uB.x)); rgh = .6; }
  // roots: cementum outside the root dentin, the root sheath at the growing tip, the ligament around
  if (rootZ && td < 0. && td > -.025){ c = vec3(.86, .78, .58); }
  float hers = (1. - smoothstep(.0, .02, abs(td + .01))) * step(yR - .12, q.y) * step(q.y, yR + .03) * step(q.y, -.05) * uC.z;
  c = mix(c, vec3(.4, .12, .42), hers);
  float pdl = step(0., td) * (1. - smoothstep(.05, .065, td)) * step(q.y, -.02) * step(yR, q.y) * uC.y;
  c = mix(c, mix(vec3(.94, .66, .74), vec3(.75, .36, .5), .5 + .5 * sin(td * 90. + q.y * 40.)), .9 * pdl);
  // ── above the gum: nothing (the 3D tooth shows there); the gum hugs the erupted crown
  if (f.y > ysurf) rgh = -1.;
  // ── highlight: a soft glow on one part while it is named (uD.y: which, uD.z: how much)
  float hl = 0.;
  if (uD.y > .5 && uD.y < 1.5) hl = max(epi, lam);
  if (uD.y > 1.5 && uD.y < 2.5) hl = germ * (1. - smoothstep(0., .012, eo));
  if (uD.y > 2.5 && uD.y < 3.5) hl = germ * (1. - smoothstep(0., .015, pap));
  if (uD.y > 3.5 && uD.y < 4.5) hl = germ * (1. - smoothstep(.12, .16, min(eo, pap + .03))) * step(0., min(eo, pap + .03));
  if (uD.y > 4.5 && uD.y < 5.5) hl = den ? 1. : 0.;
  if (uD.y > 5.5 && uD.y < 6.5) hl = ena ? 1. : 0.;
  if (uD.y > 6.5 && uD.y < 7.5) hl = hers;
  if (uD.y > 7.5 && uD.y < 8.5) hl = max(bone, pdl);
  c = mix(c, c * 1.18 + vec3(.06, .04, .02), hl * uD.z * (.75 + .25 * sin(uT * 4.)));
  c = mix(c, c * .62, uD.z * (1. - hl) * .5);
  return c;
}
`.replace('YBOT_', YBOT.toFixed(2)).replace('ZSL', ZSL.toFixed(3));
function sectionMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .55, sheen: .3, sheenRoughness: .6, clearcoat: .25, clearcoatRoughness: .4 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position; vLN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN;\n' + SECTION_GLSL)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        { vec2 f = vLP.xy / ${K.toFixed(3)}; float rg;
          vec3 cc;
          if (vLN.y > .5){                                   // the top: the mouth's surface, with the ridge along the arch and its knots
            float z = vLP.z / ${K.toFixed(3)}, x = f.x;
            cc = mix(vec3(.62, .34, .42), vec3(.5, .26, .36), .5 * fb2(vec2(x, z) * 2.));
            float ridge = (1. - smoothstep(.04, .12, abs(x))) * uA.x;
            float knot = (1. - smoothstep(.12, .26, length(vec2(x, mod(z + .9, 1.8) - .9)))) * uA.y;
            cc = mix(cc, vec3(.42, .12, .36), max(ridge * .8, knot));
            rg = .8;
          } else if (abs(vLN.z) > .5) { cc = SEC(f, rg); if (rg < 0.) discard; }
          else { cc = SEC(vec2(sign(f.x) * ${XW.toFixed(2)}, f.y), rg); if (rg < 0.) rg = .5; }
          diffuseColor.rgb = cc; roughnessFactor = rg; }`);
  };
  m.customProgramCacheKey = () => 'section'; return m;
}
{
  const g = new THREE.BoxGeometry(2 * XW * K, (YT - YBOT) * K, ZD, 1, 1, 1);
  g.translate(0, (YT + YBOT) / 2 * K, -ZD / 2);
  const slab = mesh(g, sectionMat(), sl); slab.receiveShadow = true;
}
// the erupting crown above the gum: the molar cut on the face plane, moved by the same dy
const tTooth = mesh(TG, toothMat(CUTS.sl, { value: new THREE.Vector4() }, 1, TIME), sl); tTooth.scale.setScalar(K); tTooth.visible = false; tTooth.castShadow = false; tTooth.position.z = -ZSL * K;
const F = (x, y) => V3(x * K, y * K + YB, .004);                          // a face point (tooth units) in the world
const FQ = (x, y) => F(x, y + U.uC.value.w);                             // a point of the tooth's own frame

// ───────── the clock ─────────
const D = {                      // when each stage happens, from the narration
  lam: [tt('n05'), tt('n06', 1)], knots: [tt('n07'), tt('n08', 1)], bud: [tt('n09') - .4, tt('n10', 1)], cap: [tt('n11') + 1, tt('n12', 1)],
  bell: [tt('n17'), tt('n18', 1)], den: [tt('n20') + .5, tt('n26', 1)], ena: [tt('n22') + .5, tt('n26', 1) + .5],
  root: [tt('n27'), tt('n32', 1)], bone: [tt('n31') - .5, tt('n32')], erupt: [tt('n34'), tt('n37', 1)], rootEnd: [tt('n41'), tt('n41', 1)],
};
function state(t) {
  TIME.value = t;
  const r = k => R(t, D[k][0], D[k][1]);
  U.uA.value.set(r('lam'), Math.max(r('knots') * .35, r('bud')), r('cap'), r('bell'));
  U.uB.value.set(r('den') * .92, r('ena') * .92, R(t, D.den[0] - 1, D.den[0]) * (1 - R(t, D.root[0] + 2, D.root[0] + 4)), r('bell') * .8 + .2 * r('den'));
  const rootK = lerp(.55 * r('root'), 1, r('rootEnd'));               // the roots are not finished when the tooth comes out
  U.uC.value.set(rootK, r('bone'), R(t, D.root[0] - .5, D.root[0] + .5) * (1 - R(t, D.erupt[1], D.erupt[1] + 2)) * (1 - r('rootEnd') * .9), lerp(-1.15, 0, eio(r('erupt'))));
  U.uD.value.x = R(t, D.erupt[0], D.erupt[0] + 4); U.uD.value.w = R(t, tt('n11'), tt('n11') + 2.5);
  // the crown above the gum, as a solid
  const dy = U.uC.value.w; tTooth.visible = dy > -.5 && t < EDIT; tTooth.position.y = dy * K;
  // highlight: which part is named now
  const HL = [[1, tt('n05'), tt('n06', 1)], [2, tt('n13'), tt('n13', 1)], [3, tt('n14'), tt('n14', 1)], [4, tt('n15'), tt('n15', 1)], [5, tt('n20'), tt('n21', 1)],
    [6, tt('n22'), tt('n22', 1)], [7, tt('n27'), tt('n29', 1)], [8, tt('n31'), tt('n32', 1)]];
  let id = 0, amt = 0; for (const [k, a, b] of HL) { const v = R(t, a, a + .5) * (1 - R(t, b, b + .6)); if (v > amt) { amt = v; id = k; } }
  U.uD.value.y = id; U.uD.value.z = amt * .9;
}

// ───────── camera: [t, x, y, d, elevation, azimuth, offset x, offset y] (x, y in tooth units on the face for the slab; metres for the molar)
const TS = (k) => [tt(k)];
const SHOTS = [
  { S: .06, at: 'gm', k: [[0, -.003, .011, .105, 12, 30, -330, 0], [tt('n03', 1), -.003, .011, .09, 16, -10, -330, 0]] },
  { S: 2.2, at: 'sl', k: [[tt('n04') - 3.6, 0, -.6, 9.5, 30, 34, 0, 0], [tt('n04', 1), 0, -.5, 8.2, 26, 26, 0, 0], [tt('n05'), 0, -.4, 5.2, 12, 14, 0, 0],
    [tt('n06', 1), 0, -.55, 4.6, 8, 6, 0, 0], [tt('n07'), 0, -.2, 6.6, 34, 30, 0, 0], [tt('n08', 1), 0, -.2, 6.0, 30, 22, 0, 0], [tt('n09'), 0, -.7, 3.6, 6, 6, 0, 0], [tt('n09', 1), 0, -.72, 3.3, 5, 2, 0, 0]] },
  { S: 1.3, at: 'sl', k: [[tt('n10') - 3.6, 0, -.7, 3.8, 8, -6, 0, 0], [tt('n10', 1), 0, -.72, 2.9, 5, -2, 0, 0], [tt('n12', 1), 0, -.85, 3.1, 4, 4, 0, 0],
    [tt('n13'), .25, -.75, 2.8, 3, 8, 0, 0], [tt('n16', 1), 0, -.85, 3.6, 5, -4, 0, 0], [tt('n17'), 0, -.8, 3.4, 4, -6, 0, 0], [tt('n18', 1), 0, -.72, 3.0, 3, 4, 0, 0]] },
  { S: 1.1, at: 'sl', k: [[tt('n19') - 3.6, 0, -.7, 3.4, 5, 8, 0, 0], [tt('n19', 1), -.26, -.55, 1.6, 3, 4, 0, 0], [tt('n22', 1), -.26, -.6, 1.5, 3, -2, 0, 0],
    [tt('n23'), 0, -.8, 2.6, 4, -4, 0, 0], [tt('n25', 1), 0, -.8, 3.0, 4, 6, 0, 0], [tt('n26', 1), 0, -1.05, 3.8, 6, 10, 0, 0]] },
  { S: 1.4, at: 'sl', k: [[tt('n27') - 3.6, 0, -1.3, 4.4, 6, 10, 0, 0], [tt('n27', 1), -.2, -1.65, 3.0, 3, 4, 0, 0], [tt('n29', 1), 0, -1.8, 3.6, 3, -4, 0, 0],
    [tt('n30'), .25, -1.9, 2.4, 2, -4, 0, 0], [tt('n31', 1), 0, -1.6, 4.6, 5, 8, 0, 0], [tt('n32', 1), 0, -1.5, 5.0, 6, 12, 0, 0]] },
  { S: 1.8, at: 'sl', k: [[tt('n33') - 3.6, 0, -1.0, 6.0, 10, 18, 0, 0], [tt('n34'), 0, -.9, 5.4, 8, 10, 0, 0], [tt('n37', 1), 0, -.5, 4.8, 8, -6, 0, 0],
    [tt('n38'), 0, -.2, 5.6, 14, -14, 0, 0], [tt('n40', 1), 0, -.3, 6.2, 14, 14, 0, 0], [tt('n41'), 0, -.8, 4.6, 6, 6, 0, 0], [tt('n41', 1), 0, -.9, 4.4, 5, 0, 0, 0]] },
  { S: .06, at: 'gm', k: [[tt('n42') - 1.2, .0, .011, .14, 14, 40, 0, 0], [EDIT, .0, .011, .12, 16, 10, 0, 0], [TOTAL, .0, .011, .11, 18, -4, -380, 0]] },
];
function camAt(t) {
  let A, B, u, S, at;
  for (let i = 0; i < SHOTS.length; i++) {
    const k = SHOTS[i].k, nx = SHOTS[i + 1];
    if (t <= k[k.length - 1][0] || !nx) { let j = 0; while (j < k.length - 2 && t > k[j + 1][0]) j++; A = k[j]; B = k[j + 1] ?? k[j]; u = ss(seg(t, A[0], B[0])); S = SHOTS[i].S; at = SHOTS[i].at; break; }
    if (t < nx.k[0][0]) {                                      // between two shots: hold, then cut on a whoosh (scenes) or glide (same place)
      if (SHOTS[i].at !== nx.at) { const mid = (k[k.length - 1][0] + nx.k[0][0]) / 2; const use = t < mid ? [SHOTS[i], k[k.length - 1]] : [nx, nx.k[0]]; A = B = use[1]; u = 0; S = use[0].S; at = use[0].at; }
      else { A = k[k.length - 1]; B = nx.k[0]; u = eio(seg(t, A[0], B[0])); S = Math.exp(lerp(Math.log(SHOTS[i].S), Math.log(nx.S), u)); at = nx.at; }
      break;
    }
  }
  const v = i => lerp(A[i], B[i], u), d = Math.exp(lerp(Math.log(A[3]), Math.log(B[3]), u));
  const tg = at === 'gm' ? V3(v(1), v(2), 0) : V3(v(1) * K, v(2) * K + YB, 0);
  const dm = at === 'gm' ? d : d * K;
  lights(tg, at === 'gm' ? S : S * K * 2, v(5)); setCam(tg, dm, v(4), v(5), 26, v(6), v(7), 9 * dm);
  return at;
}

// ───────── text layer (16:9, brand.css) ─────────
const STAIN = '#EE6C8A'; document.documentElement.style.setProperty('--stain', STAIN);
const MARK = `<svg class="mk" viewBox="0 0 132 44" width="66" height="22"><rect x="2" y="2" width="128" height="40" rx="2.5" fill="rgba(241,239,233,.08)" stroke="#F1EFE9" stroke-width="3.6"/><path fill-rule="evenodd" fill="${STAIN}" d="M31.6 22a18.4 12.4 0 1 0 36.8 0a18.4 12.4 0 1 0 -36.8 0zM42 22a8 4.2 0 1 1 16 0a8 4.2 0 1 1 -16 0z"/><rect x="94" y="3.6" width="34.4" height="36.8" fill="#F1EFE9"/><rect x="94" y="3.6" width="5.6" height="36.8" fill="${STAIN}"/></svg>`;
const WMK = '<span class="wm"><i>Thin</i><b>Section</b></span>';
const leftShade = div('', '', { position: 'absolute', left: 0, top: 0, width: '1300px', height: '1080px', background: 'linear-gradient(90deg, rgba(11,12,14,.62), rgba(11,12,14,.3) 55%, rgba(11,12,14,0))' });
const topShade = div('', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '220px', background: 'linear-gradient(rgba(11,12,14,.55), rgba(11,12,14,0))' });
const brandEl = div('brand', `${MARK}${WMK}<span class="no">The body · long cut</span>`);
const title = div('lt', `<div class="k">Thin Section · the long cut</div><div class="t">${HOOK}</div><div class="s">From a fold of cells to the first bite</div>`);
const chaps = CHAP.map(c => ({ ...c, d: div('chap', `<div class="k">Chapter ${c.n}</div><div class="t">${c.title}</div>`) }));
const FIGS = [[tt('n04'), tt('n09', 1), '01', 'The dental lamina'], [tt('n10'), tt('n18', 1), '02', 'The tooth germ'], [tt('n19'), tt('n26', 1), '03', 'Dentin, then enamel'],
  [tt('n27'), tt('n32', 1), '04', 'The root and what holds it'], [tt('n33'), tt('n41', 1), '05', 'Eruption']].map(([a, b, n, h]) => ({ a, b, d: div('fig', `<b>Fig. ${n}</b>&nbsp;&nbsp;${h}`) }));
const LAB = [
  ['Oral epithelium', 'the lining of the mouth', 'n05', 'n05', () => F(1.6, .07)],
  ['Dental lamina', 'the ridge', 'n05', 'n06', () => F(.05, -.2)],
  ['Tooth bud', '', 'n10', 'n10', () => FQ(.18, .5)],
  ['Dental papilla', '', 'n11', 'n11', () => FQ(0, .1)],
  ['Enamel organ', 'makes the enamel', 'n13', 'n13', () => FQ(-.4, .45)],
  ['Dental papilla', 'dentin and pulp to be', 'n14', 'n14', () => FQ(0, .05)],
  ['Dental sac', 'cementum, ligament, bone', 'n15', 'n15', () => FQ(.66, .3)],
  ['Odontoblasts', 'make dentin', 'n20', 'n21', () => FQ(-.24, .36)],
  ['Ameloblasts', 'make enamel', 'n22', 'n22', () => FQ(-.33, .62)],
  ['Dentin', '', 'n25', 'n25', () => FQ(.36, .1)],
  ['Enamel', '', 'n25', 'n25', () => FQ(.5, .45)],
  ["Hertwig's root sheath", 'draws the root', 'n28', 'n29', () => FQ(-.33, lerp(-.05, -1.32, U.uC.value.x) + .05)],
  ['Cementum', 'covers the root', 'n30', 'n30', () => FQ(.33, -.6)],
  ['Periodontal ligament', '', 'n31', 'n31', () => FQ(.4, -.45)],
  ['Bone of the socket', '', 'n31', 'n32', () => F(1.1, -1.5)],
].map(([name, sub, a, b, at], i) => {
  const box = div('lab r p', `<span class="i">${String(i + 1).padStart(2, '0')}</span><div class="n">${name}</div>${sub ? `<div class="s">${sub}</div>` : ''}`);
  const NS = 'http://www.w3.org/2000/svg', ln = document.createElementNS(NS, 'line'), c1 = document.createElementNS(NS, 'circle'), c2 = document.createElementNS(NS, 'circle');
  ln.setAttribute('stroke', 'rgba(241,239,233,.75)'); ln.setAttribute('stroke-width', '1.6');
  c1.setAttribute('r', 5); c1.setAttribute('fill', '#f1efe9'); c2.setAttribute('fill', 'none'); c2.setAttribute('stroke', STAIN); c2.setAttribute('stroke-width', '1.8');
  svg.append(ln, c1, c2); return { name, on: tt(a) + .2, out: tt(b, 1) + .4, at, box, ln, c1, c2 };
});
const CHIPS = [
  ['Week <b>5</b>', 'n04', 'n05'], ['Week <b>10</b>', 'n12', 'n12'], ['~<b>6 months</b> · first baby teeth', 'n38', 'n38'], ['<b>20</b> baby teeth', 'n38', 'n38c'],
  ['<b>5–7 years</b> · first permanent molars', 'n39', 'n39'], ['<b>10–13</b> · second molars', 'n39b', 'n39b'], ['<b>17+</b> · wisdom teeth', 'n39c', 'n39c'],
  ['<b>32</b> permanent teeth, usually by <b>21</b>', 'n40', 'n40'], ['ages vary a lot', 'n38', 'n40'],
].map(([h, a, b], i) => ({ on: tt(a) + .3, out: tt(b, 1) + .3, top: h === 'ages vary a lot' ? 276 : h.includes('baby teeth') && !h.includes('first') ? 214 : 152, d: div('chip', h, { left: 'auto', right: '96px', top: '152px' }) }));
for (const c of CHIPS) c.d.style.top = c.top + 'px';
const capEl = div('cap', '');
const endW = div('endw', `${WMK}<div class="tl">The natural world, cut open.</div><div class="hd">@thinsectionfilms</div><div class="so"><b>How a tooth is built</b>&nbsp;·&nbsp;Sources in the description</div>`);
const LW = 1920;
function overlay(t, at) {
  const inT = 1 - ss(seg(t, tt('n03', 1) + .3, tt('n03', 1) + 1.2));
  title.style.opacity = ss(seg(t, .5, 1.3)) * inT;
  const endK = ss(seg(t, EDIT + .2, EDIT + 1.2));
  endW.style.opacity = endK; brandEl.style.opacity = 1 - endK;
  let chapK = 0;
  for (const c of chaps) { const k = ss(seg(t, c.t0 + .1, c.t0 + .6)) * (1 - ss(seg(t, c.t1 - .4, c.t1))); c.d.style.opacity = k; chapK = Math.max(chapK, k); }
  leftShade.style.opacity = Math.max(title.style.opacity, chapK, endK);
  for (const f of FIGS) f.d.style.opacity = ss(seg(t, f.a + .1, f.a + .5)) * (1 - ss(seg(t, f.b - .3, f.b + .3)));
  let slot = 0;
  for (const l of LAB) {
    const vis = at === 'sl' && t >= l.on && t < l.out + .35;
    if (!vis) { l.box.style.opacity = 0; for (const e of [l.ln, l.c1, l.c2]) e.setAttribute('opacity', 0); continue; }
    const [ax, ay] = proj(l.at()), grow = eo(seg(t, l.on, l.on + .38)), txt = ss(seg(t, l.on + .18, l.on + .5)), gone = 1 - ss(seg(t, l.out, l.out + .35));
    const px = 1824, py = 300 + 150 * (slot++ % 3);
    l.box.style.right = (LW - px) + 'px'; l.box.style.top = (py + 10 * (1 - txt)) + 'px'; l.box.style.opacity = txt * gone;
    const r = l.box.getBoundingClientRect(), ex = clamp(ax, r.left - 16, r.right + 16), ey = clamp(ay, r.top - 12, r.bottom + 12);
    l.ln.setAttribute('x1', ax); l.ln.setAttribute('y1', ay); l.ln.setAttribute('x2', ax + (ex - ax) * grow); l.ln.setAttribute('y2', ay + (ey - ay) * grow);
    l.c1.setAttribute('cx', ax); l.c1.setAttribute('cy', ay); l.c2.setAttribute('cx', ax); l.c2.setAttribute('cy', ay); l.c2.setAttribute('r', 5 + 6.5 * grow);
    for (const e of [l.ln, l.c1, l.c2]) e.setAttribute('opacity', gone);
  }
  for (const c of CHIPS) c.d.style.opacity = ss(seg(t, c.on, c.on + .3)) * (1 - ss(seg(t, c.out, c.out + .3)));
  const c = CAPS.find(c => t >= c.t0 && t < c.t1);
  if (c) capEl.innerHTML = `<span>${c.html}</span>`;
  capEl.style.opacity = c ? ss(seg(t, c.t0, c.t0 + .1)) * (1 - ss(seg(t, c.t1 - .1, c.t1))) : 0;
}

function frame(t) {
  state(t); const at = camAt(t);
  SCN.gm.visible = at === 'gm'; SCN.sl.visible = at === 'sl';
  scene.updateMatrixWorld(true); fixInv(gTooth); fixInv(tTooth); post.composer.render(); overlay(t, at);
}
const S0 = +(Q.get('s0') || 0), S1 = +(Q.get('s1') || TOTAL);
window.DUR = EDIT;                         // the mix reads the film's length before the end card
window.render = u => frame(S0 + u);

// ───────── sound and cue events, on the film's clock (read by mix_L02.py) ─────────
{
  const ev = [], at = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o }), rnd = (t, k) => h3(t, k, 1);
  at(.2, 'bed', { t1: tt('n03', 1), lo: 2500, hi: 8000, v: .015 });
  for (const c of CHAP) { at(c.t0 - .1, 'whoosh', { d: 1.1, v: .6 }); at(c.t0 + .4, 'ding', {}); }
  at(tt('n42') - 1.3, 'whoosh', { d: 1.1, v: .6 });
  at(D.lam[0], 'bed', { t1: D.lam[1], lo: 200, hi: 900, v: .03, mod: .4 });                                         // the ridge sinks
  for (let t = D.knots[0]; t < D.knots[1]; t += .5) at(t, 'tick', { v: .25, pan: (rnd(t, 3) - .5) * .6 });             // cells multiply
  for (const k of ['bud', 'cap', 'bell']) { at(D[k][0], 'slide', { v: .35 }); at(D[k][1] - .3, 'plop', { v: .3 }); }
  for (let t = D.den[0]; t < D.den[1]; t += .36) at(t + .06 * rnd(t, 1), 'tick', { v: .12 + .08 * rnd(t, 2), pan: (rnd(t, 4) - .5) * .5 });   // layer after layer
  at(D.root[0], 'bed', { t1: D.root[1], lo: 150, hi: 700, v: .03, mod: .25 });
  at(D.erupt[0], 'bed', { t1: D.erupt[1], lo: 120, hi: 600, v: .04, mod: .15 }); at(D.erupt[1] - 4, 'lift', { v: .6 });
  for (const c of CHIPS) at(c.on, 'label', {});
  for (const l of LAB) at(l.on, 'label', {});
  for (const c of CUES) ev.push({ t: c.t0, type: 'sub', t1: c.t1, text: c.text });
  window.EV = ev.sort((a, b) => a.t - b.t);
}
Promise.all(['600 100px "Newsreader"', '280 34px "Newsreader"', 'italic 500 100px "Newsreader"', '580 54px "Newsreader"', '600 50px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f))).then(() => { frame(S0); window.READY = true; });
