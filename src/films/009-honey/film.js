// Thin Section No. 009 — How do bees turn nectar into honey? The flower, the honey stomach, mouth to mouth, invertase, the wax cell, fanning, the cap (67.5 s; the end card is a separate scene).
// The toolkit below (renderer, studio, cut faces, geometry, text helpers) is the one No. 001 to No. 008 use.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from '/core/three/post.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EDIT, HOOK, CAPS, CUES } from './narration.js';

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


// ═════════════════════════ No. 009 · HOW DO BEES TURN NECTAR INTO HONEY? ═════════════════════════
// The honeybee is a teaching model (simplified anatomy). The steps follow NC State University (2013) and the Natural History Museum, London.
const YS = { fl: 0, bm: -10, mo: -20, cb: -30 };
const SCN = {};
const sst = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const R = (t, a, b) => ss(seg(t, a, b));
cutPlane('bm', 1e4);
const ellip = (rx, ry, rz, n = 48) => { const g = new THREE.SphereGeometry(1, n, Math.round(n * .7)); g.scale(rx, ry, rz); return g; };
const vcol = (g, f) => { const p = g.attributes.position, c = []; const o = new THREE.Color(); for (let i = 0; i < p.count; i++) { f(p.getX(i), p.getY(i), p.getZ(i), o); c.push(o.r, o.g, o.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
const AMB = C('#c98a2a'), DRK = C('#22160d');
// a wing: a soft-edged oval with veins, seen through
const wingTex = (() => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 192);
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(256, 96, 250, 86, 0, 0, TAU); g.fill();
  const a = new THREE.CanvasTexture(c);
  const c2 = document.createElement('canvas'); c2.width = 512; c2.height = 192; const h = c2.getContext('2d');
  h.fillStyle = '#eef6f7'; h.fillRect(0, 0, 512, 192); h.strokeStyle = 'rgba(60,45,30,.85)'; h.lineWidth = 4;
  h.beginPath(); h.moveTo(6, 96); h.bezierCurveTo(150, 40, 320, 50, 500, 90); h.stroke();
  h.lineWidth = 2.5; for (const [x0, y0, x1, y1] of [[60, 80, 200, 150], [150, 62, 300, 130], [240, 56, 390, 120], [320, 60, 470, 100], [120, 70, 250, 30], [260, 55, 420, 40]]) { h.beginPath(); h.moveTo(x0, y0); h.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 20, x1, y1); h.stroke(); }
  const m = new THREE.CanvasTexture(c2); m.colorSpace = THREE.SRGBColorSpace; return [m, a];
})();
const wingMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: wingTex[0], alphaMap: wingTex[1], transparent: true, opacity: .42, roughness: .08, clearcoat: 1, clearcoatRoughness: .05, iridescence: .7, iridescenceIOR: 1.35, side: THREE.DoubleSide, depthWrite: false });
const hairGeo = new THREE.ConeGeometry(.003, .03, 4).translate(0, .017, 0);
// the honeybee, body length 1 (head toward +x, back toward +y); o.cut opens the abdomen to show the honey stomach
function makeBee(K, o = {}) {
  const g = grp(scene), b = grp(g); b.scale.setScalar(K);
  const cut = o.cut ? 'bm' : null;
  const fur = phys({ color: '#8c5a2b', rough: .75, sheen: 1, cut: null }); fur.sheenColor = C('#ffd27a'); fur.sheenRoughness = .5;
  const thx = mesh(displace(ellip(.19, .17, .17), .01, 9, 2), fur, b, [.16, .02, 0]);
  const hairs = inst(hairGeo, phys({ color: '#d8b27a', rough: .85, sheen: .6 }), 900, b);
  for (let i = 0; i < 900; i++) { const u = h3(i, 1, 2) * 2 - 1, a = h3(i, 3, 4) * TAU, r = Math.sqrt(1 - u * u), n = V3(r * Math.cos(a), u, r * Math.sin(a)); if (n.x > .75) n.x = .75;
    const p = V3(.16 + n.x * .19, .02 + n.y * .17, n.z * .17); const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n.clone().add(V3(h3(i, 5, 1) - .5, h3(i, 6, 1) - .5, h3(i, 7, 1) - .5).multiplyScalar(.5)).add(V3(-.6, 0, 0)).normalize()); setIQ(hairs, i, p, q, .7 + .6 * h3(i, 8, 1)); }
  const headM = phys({ color: '#2a1c12', rough: .45, cc: .4 });
  const head = mesh(ellip(.11, .14, .15), headM, b, [.42, .0, 0]);
  const eyeM = phys({ color: '#17110c', rough: .2, cc: 1, ccr: .1 });
  for (const s of [-1, 1]) mesh(ellip(.06, .1, .045), eyeM, b, [.43, .03, s * .11], [0, s * .25, 0]);
  const antM = phys({ color: '#1d140d', rough: .5 });
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([V3(.5, .07, s * .04), V3(.57, .2, s * .07), V3(.6, .26, s * .09), V3(.7, .25, s * .12)]); mesh(new THREE.TubeGeometry(c, 24, .009, 8), antM, b); }
  const prob = grp(b, [.5, -.1, 0]); prob.rotation.z = deg(-72);
  mesh(new THREE.CylinderGeometry(.006, .014, 1, 12).translate(0, .5, 0).rotateZ(-Math.PI / 2), phys({ color: '#3a2716', rough: .35, cc: .6 }), prob).scale.set(.38, 1, 1);
  const abdM = phys({ color: '#ffffff', rough: .5, sheen: .5, cc: .25, cut, cap: '#eedcc0', capR: .6 });
  abdM.vertexColors = true; abdM.sheenColor = C('#ffcf80');
  const abd = mesh(vcol(ellip(.33, .2, .2, 64).translate(-.25, -.03, 0), (x, y, z, c) => c.copy(AMB).lerp(DRK, sst(.3, .7, .5 + .5 * Math.sin((x + .14) * 31)) * sst(-.05, -.18, x) * (x > -.52 ? 1 : .6) + (x < -.5 ? .4 : 0))), abdM, b);
  abd.rotation.z = deg(8);
  const wings = [];
  for (const s of [-1, 1]) for (const [L, Wd, x, sweep] of [[.5, .17, .2, 22], [.34, .12, .12, 30]]) {
    const w = grp(b, [x, .15, s * .08]); const pl = new THREE.Mesh(new THREE.PlaneGeometry(L, Wd).translate(-L / 2, 0, 0).rotateX(-Math.PI / 2), wingMat); pl.renderOrder = 5; w.add(pl);
    w.userData = { s, sweep }; wings.push(w);
  }
  const legM = phys({ color: '#1e140c', rough: .55 });
  for (const s of [-1, 1]) for (const [x, sp] of [[.27, 30], [.16, 0], [.05, -28]]) {
    const pts = [V3(x, -.1, s * .1), V3(x + .05 * Math.sin(deg(sp)), -.2, s * .23), V3(x + .16 * Math.sin(deg(sp)) - .02, -.4, s * .27)];
    for (let k = 0; k < 2; k++) { const a = pts[k], c = pts[k + 1], d = c.clone().sub(a), m = mesh(new THREE.CylinderGeometry(.018 - .004 * k, .024 - .005 * k, 1, 8), legM, b); m.scale.set(1, d.length(), 1); m.position.copy(a).add(c).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); }
  }
  const out = { g, b, prob, wings, K, head, abd };
  if (o.cut) {     // inside the opened abdomen: the gullet, the honey stomach (crop), the valve, the midgut
    out.crop = mesh(ellip(1, .85, .88, 48), phys({ color: '#f1dfae', rough: .2, cc: .8, cut, cap: '#f0a52a', capR: .12, mode: 4 }), b, [-.06, -.02, 0]);
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(.42, -.05, 0), V3(.25, .0, 0), V3(.08, -.01, 0), V3(.0, -.02, 0)]), 32, .016, 12), phys({ color: '#e7c08f', rough: .5, cut, cap: '#c98b62' }), b);
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-.15, -.03, 0), V3(-.27, .04, 0), V3(-.37, -.06, 0), V3(-.3, -.12, 0), V3(-.45, -.1, 0), V3(-.55, -.06, 0)]), 64, .026, 14), phys({ color: '#c98673', rough: .55, cut, cap: '#b0705c' }), b);
    out.valve = mesh(ellip(.03, .035, .035), phys({ color: '#9a5a44', rough: .5, cut, cap: '#7a3e30' }), b, [-.17, -.025, 0]);
  }
  return out;
}
function flap(bee, t, amp = 1, rate = 0) {       // amp 0: wings folded back over the abdomen; amp 1, rate (Hz): spread and beating
  for (const w of bee.wings) { const { s, sweep } = w.userData, beat = rate ? Math.sin(t * TAU * rate + (s > 0 ? 0 : .3)) : 0;
    w.rotation.set(s * deg(6 + amp * 48 * beat), s * deg(lerp(sweep * .4, 70, amp)), deg(-4), 'YXZ'); }
}
const orient = (bee, xA, yA) => { bee.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, xA.clone().cross(yA))); };

// ── 1 · life size: a flower, a bee on it
const fl = SCN.fl = grp(scene, [0, YS.fl, 0]); floorAt(YS.fl, 0, 1);
const FY = .058, DISC = .0125;
mesh(cylY(.0022, 0, FY), phys({ color: '#4e6b2e', rough: .6 }), fl);
const disc = mesh(ellip(DISC, DISC * .5, DISC, 64), phys({ color: '#b5650f', rough: .7, sheen: .6 }), fl, [0, FY, 0]);
const flo = inst(new THREE.SphereGeometry(.00055, 10, 8).scale(1, 1.5, 1).translate(0, .0004, 0), phys({ color: '#d98a1a', rough: .6, sheen: .6 }), 1400, fl);
for (let i = 0; i < 1400; i++) { const r = DISC * Math.sqrt((i + .5) / 1400) * .96, a = i * 2.39996, x = r * Math.cos(a), z = r * Math.sin(a), y = FY + DISC * .5 * Math.sqrt(Math.max(0, 1 - (r / DISC) ** 2));
  const n = V3(x / DISC ** 2, (y - FY) / (DISC * .5) ** 2, z / DISC ** 2).normalize(); setIQ(flo, i, V3(x, y, z), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n), 1 + .3 * h3(i, 2, 3)); }
const petM = phys({ color: '#d8649e', rough: .5, sheen: .8 }); petM.sheenColor = C('#ffc2dc');
const petG = vcol(ellip(.016, .0011, .0052, 32).translate(.0175, 0, 0), (x, y, z, c) => c.set('#c94d8c').lerp(C('#f2a7cb'), sst(.004, .03, x)));
petM.vertexColors = true; petM.color.set('#ffffff');
for (let i = 0; i < 15; i++) { const p = mesh(petG, petM, fl, [0, FY - .002, 0]); p.rotation.set(0, i / 15 * TAU + .1 * h3(i, 1, 1), deg(-18 - 8 * h3(i, 2, 1)), 'YXZ'); p.rotation.order = 'YZX'; }
const nectarM = new THREE.MeshPhysicalMaterial({ color: '#fff2c4', roughness: .02, clearcoat: 1, transparent: true, opacity: .75, ior: 1.36 });
const nDrop = mesh(new THREE.SphereGeometry(1, 32, 24), nectarM, fl, [.0042, FY + DISC * .5 - .0002, .001]); nDrop.scale.set(.0011, .0008, .0011);
const KF = .013, beeF = makeBee(KF); fl.add(beeF.g); beeF.g.position.set(-.0035, FY + DISC * .5 + .4 * KF, 0); beeF.g.rotation.set(0, deg(-8), deg(-7));
flap(beeF, 0, 0, 0);

// ── 2 · the teaching model, ≈ 0.9 m long, the abdomen opened; then a second bee, mouth to mouth
const bm = SCN.bm = grp(scene, [0, YS.bm, 0]); floorAt(YS.bm, 0, 14);
const KM = .9, beeA = makeBee(KM, { cut: true }); bm.add(beeA.g); beeA.g.position.set(0, .4 * KM, 0); flap(beeA, 0, 0, 0);
const beeB = makeBee(KM); bm.add(beeB.g); beeB.g.position.set(1.2, .4 * KM, 0); beeB.g.rotation.y = Math.PI; flap(beeB, 0, 0, 0);
const dropB = mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshPhysicalMaterial({ color: '#f3d27a', roughness: .03, clearcoat: 1, transparent: true, opacity: .85, emissive: '#3a2200' }), bm);
const BM = (x, y, z = 0) => V3(x, y + YS.bm, z);

// ── 3 · inside the nectar: sucrose, water, an enzyme (ball and stick, ≈ 10⁸ ×)
const mo = SCN.mo = grp(scene, [0, YS.mo, 0]);
const atomM = { C: phys({ color: '#34373c', rough: .35, cc: .6 }), O: phys({ color: '#d4463c', rough: .3, cc: .6 }), H: phys({ color: '#eeeeea', rough: .35, cc: .5 }) };
const bondM = phys({ color: '#b7bbc0', rough: .35, cc: .4 });
const SPH = new THREE.SphereGeometry(1, 28, 20), CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
function bond(parent, a, c, r = .04) { const d = c.clone().sub(a), m = mesh(CYL, bondM, parent); m.scale.set(r, d.length(), r); m.position.copy(a).add(c).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return m; }
function ring(parent, n, rad) {          // a sugar ring: n − 1 carbons and an oxygen, each carbon with an OH pointing out
  const g = grp(parent), P = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.PI / 2, p = V3(rad * Math.cos(a), rad * Math.sin(a), .08 * (i % 2 ? 1 : -1)); P.push(p); const e = i === 0 ? 'O' : 'C'; mesh(SPH, atomM[e], g).position.copy(p); g.children.at(-1).scale.setScalar(e === 'O' ? .15 : .14); }
  for (let i = 0; i < n; i++) bond(g, P[i], P[(i + 1) % n]);
  for (let i = 1; i < n; i++) { const d = P[i].clone().setZ(0).normalize(), o = P[i].clone().addScaledVector(d, .3).add(V3(0, 0, (i % 2 ? .18 : -.18))), h = o.clone().addScaledVector(d, .18);
    mesh(SPH, atomM.O, g).position.copy(o); g.children.at(-1).scale.setScalar(.13); mesh(SPH, atomM.H, g).position.copy(h); g.children.at(-1).scale.setScalar(.075); bond(g, P[i], o, .035); bond(g, o, h, .03); }
  return { g, P };
}
function sucrose(parent, pos, rot, s = 1) {
  const g = grp(parent); g.position.copy(pos); g.rotation.set(...rot); g.scale.setScalar(s);
  const glu = ring(g, 6, .42), fru = ring(g, 5, .36);
  glu.g.position.set(-.72, 0, 0); fru.g.position.set(.66, -.05, 0); glu.g.rotation.z = deg(-30); fru.g.rotation.z = deg(12);
  const bridge = mesh(SPH, atomM.O, g, [-.02, -.3, .05]); bridge.scale.setScalar(.15);
  glu.g.updateMatrix(); fru.g.updateMatrix();
  const ga = glu.P[3].clone().applyMatrix4(glu.g.matrix), fa = fru.P[2].clone().applyMatrix4(fru.g.matrix);
  const b1 = bond(g, ga, bridge.position), b2 = bond(g, bridge.position, fa);
  return { g, glu: glu.g, fru: fru.g, bridge, b1, b2, gp: glu.g.position.clone(), fp: fru.g.position.clone(), bp: bridge.position.clone() };
}
const SUC = [sucrose(mo, V3(0, 0, 0), [deg(8), deg(-10), 0]), sucrose(mo, V3(-2.0, 2.3, -2.2), [.6, .3, .9], .8), sucrose(mo, V3(2.3, -2.0, -1.8), [-.4, 1.1, .2], .8),
  sucrose(mo, V3(-2.4, -2.6, -2.8), [1.2, -.5, .4], .75), sucrose(mo, V3(2.0, 2.6, -3.0), [.3, 2.1, -.6], .75)];
const watG = mergeGeometries([vcol(new THREE.SphereGeometry(.12, 16, 12), (x, y, z, c) => c.set('#d4463c')), vcol(new THREE.SphereGeometry(.07, 12, 10).translate(.13, .09, 0), (x, y, z, c) => c.set('#eeeeea')), vcol(new THREE.SphereGeometry(.07, 12, 10).translate(-.13, .09, 0), (x, y, z, c) => c.set('#eeeeea'))]);
const watM = phys({ color: '#ffffff', rough: .3, cc: .6 }); watM.vertexColors = true;
const NW = 140, WAT = inst(watG, watM, NW, mo);
const enzM = phys({ color: '#35BFA9', rough: .55, sheen: .8, cc: .2 }); enzM.sheenColor = C('#b8fff0');
const enz = mesh(displace(mergeVertices(new THREE.IcosahedronGeometry(1, 6).deleteAttribute('normal').deleteAttribute('uv')), .12, 1.6, 7), enzM, mo); enz.scale.set(.8, .66, .7);
const spark = mesh(SPH, new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: 0, depthWrite: false }), mo); spark.renderOrder = 6;

// ── 4 · the comb: wax cells, ripening nectar, fanning bees, caps (≈ 30 ×)
const cb = SCN.cb = grp(scene, [0, YS.cb, 0]); floorAt(YS.cb, 0, 16);
const KC = .42, CR = .415 * KC / Math.sqrt(3), CD = .36, CC = 1.15;                 // bee scale, cell radius (to a corner), cell depth, comb centre height
const CELLS = [];
const comb = (() => {
  const shp = new THREE.Shape(); const RX = 1.35, RY = 1.1, N = 64;
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, r = 1 + .04 * Math.sin(a * 5) + .03 * Math.sin(a * 3 + 1); const x = RX * r * Math.cos(a), y = RY * r * Math.sin(a); i ? shp.lineTo(x, y) : shp.moveTo(x, y); }
  const hr = CR * .88;
  for (let c = -12; c <= 12; c++) for (let rI = -10; rI <= 10; rI++) {
    const x = c * 1.5 * CR, y = (rI + (c & 1 ? .5 : 0)) * Math.sqrt(3) * CR;
    if ((x / (RX - .12)) ** 2 + (y / (RY - .12)) ** 2 > 1) continue;
    const h = new THREE.Path(); for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU; const px = x + hr * Math.cos(a), py = y + hr * Math.sin(a); k ? h.lineTo(px, py) : h.moveTo(px, py); }
    shp.holes.push(h); CELLS.push({ x, y, h: h3(c, rI, 9), d: Math.hypot(x, y) });
  }
  const g = new THREE.ExtrudeGeometry(shp, { depth: CD, bevelEnabled: true, bevelThickness: .008, bevelSize: .006, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -CD);
  return g;
})();
const waxM = phys({ color: '#e9c46a', rough: .42, sheen: .5, cc: .25, ccr: .3 }); waxM.sheenColor = C('#fff0b0');
const combG = grp(cb, [0, CC, 0]);
mesh(comb, waxM, combG);
mesh(new THREE.BoxGeometry(2.9, 2.4, .04).translate(0, 0, -CD - .02), waxM, combG).scale.set(.95, .95, 1);
const NC = CELLS.length;
const honM = new THREE.MeshPhysicalMaterial({ color: '#f3e3a8', roughness: .04, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .8, emissive: '#000000', ior: 1.49 });
const HON = new THREE.InstancedMesh(new THREE.CylinderGeometry(CR * .87, CR * .87, 1, 6).rotateX(Math.PI / 2).translate(0, 0, .5), honM, NC); HON.frustumCulled = false; combG.add(HON);
const capM = phys({ color: '#efdba6', rough: .62, sheen: .6 }); capM.sheenColor = C('#fff6d8');
const CAP = inst(new THREE.SphereGeometry(1, 6, 6, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).rotateZ(Math.PI / 6 * 0), capM, NC, combG);
const vapM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .2, depthWrite: false });
const NV = 260, VAP = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), vapM, NV); VAP.frustumCulled = false; combG.add(VAP); VAP.renderOrder = 4;
const FIL = CELLS.map(c => .35 + .35 * c.h);                                         // nectar depth in each cell (0 … 1), before
const DEP = CELLS.reduce((b, c, i) => Math.hypot(c.x - .25, c.y - .05) < Math.hypot(CELLS[b].x - .25, CELLS[b].y - .05) ? i : b, 0);   // the cell the processor bee fills
const beeP = makeBee(KC); cb.add(beeP.g); flap(beeP, 0, 0, 0);
const xP = V3(.55, -.25, -1).normalize(), yP = V3(0, 1, 0).sub(xP.clone().multiplyScalar(xP.y)).normalize(); orient(beeP, xP, yP);
const DC = V3(CELLS[DEP].x, CELLS[DEP].y + CC, 0);
const dropP = mesh(new THREE.SphereGeometry(1, 24, 18), new THREE.MeshPhysicalMaterial({ color: '#f6e4a6', roughness: .03, clearcoat: 1, transparent: true, opacity: .85 }), cb);
const FAN = [[-.3, -.52, deg(10)], [.32, .12, deg(-14)], [-.06, .66, deg(4)]].map(([x, y, tilt]) => { const b = makeBee(KC); cb.add(b.g); const xa = V3(Math.sin(tilt), Math.cos(tilt), 0), ya = V3(0, 0, 1); orient(b, xa, ya); b.g.position.set(x, y + CC, .4 * KC); return b; });
const CB = (x, y, z = 0) => V3(x, y + CC + YS.cb, z);

// ───────── the film runs on the narration's clock ─────────
// shots: [t, x, y, d, elevation, azimuth, ox, oy]
const FTOP = YS.fl + FY + .006, BC = YS.bm + .4 * KM, MC = YS.mo, CBC = YS.cb + CC;
const SH = [
  { S: .05, k: [[0, .001, FTOP, .1, 16, 28, 0, -250], [3.7, .001, FTOP, .088, 18, 20, 0, -250], [4.3, .002, FTOP + .002, .072, 8, 12, 0, -40], [8.3, .003, FTOP + .002, .064, 6, 24, 0, -40]] },
  { S: 1.0, k: [[8.9, 0, BC, 5.4, 8, 0, 0, -40], [14.2, -.05, BC, 5.0, 6, -6, 0, -40], [14.8, -.2, BC - .02, 2.5, 4, -2, 0, -40], [20.2, -.2, BC - .02, 2.3, 4, 4, 0, -40],
    [20.9, .6, BC + .06, 4.6, 8, 12, 0, -40], [26.1, .6, BC + .06, 4.2, 8, 20, 0, -40]] },
  { S: 2.4, k: [[26.8, 0, MC + .3, 11.5, 4, 0, 0, -40], [31.9, 0, MC + .3, 10.2, 4, 10, 0, -40], [32.4, 0, MC, 9.4, 5, 10, 0, -40], [38.2, 0, MC, 9.8, 6, -8, 0, -40]] },
  { S: 1.2, k: [[38.9, .3, CBC, 2.3, 10, 38, 0, -40], [43.5, .28, CBC, 2.0, 10, 30, 0, -40], [44.1, 0, CBC, 3.5, 8, 14, 0, -40], [48.8, 0, CBC, 3.2, 8, 4, 0, -40],
    [49.3, -.15, CBC - .2, 1.6, 8, -8, 0, -40], [54.3, -.15, CBC - .2, 1.4, 8, -2, 0, -40], [54.9, .15, CBC - .1, 1.05, 14, 10, 0, -40], [57.6, .15, CBC - .1, .95, 14, 16, 0, -40],
    [58.2, 0, CBC, 2.0, 8, -6, 0, -40], [62.0, 0, CBC, 1.8, 8, 4, 0, -40], [62.7, 0, CBC, 3.8, 10, 14, 0, -40], [EDIT, 0, CBC, 4.3, 12, 20, 0, -40]] },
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
const _q2 = new THREE.Quaternion();
function state(t) {
  TIME.value = t;
  // 1 · the bee reaches its tongue into the flower, the drop of nectar goes
  beeF.prob.scale.setScalar(.35 + .65 * R(t, 4.6, 6.0)); nDrop.scale.set(.0011, .0008, .0011).multiplyScalar(1 - .85 * R(t, 6.2, 8.2));
  flap(beeF, t, 0, 0); beeF.b.rotation.z = deg(1.5 * Math.sin(t * 2.1));
  // 2 · the model opens; the honey stomach fills; the second bee comes in; a drop passes mouth to mouth
  CUTS.bm.set(t < 10.2 ? 1e4 : lerp(.6, 0, eio(seg(t, 10.2, 11.2))));
  const fill = .35 + .65 * R(t, 15.2, 18.5); beeA.crop.scale.set(.1 + .09 * fill, .08 + .07 * fill, .09 + .07 * fill); beeA.crop.position.x = -.05 - .05 * fill;
  beeB.g.visible = t > 20.4; beeB.g.position.x = 1.2 + 1.6 * (1 - eo(seg(t, 20.6, 22.2)));
  const tr = seg(t, 22.6, 25.2); dropB.visible = tr > 0 && tr < 1;
  const mA = V3(.5 + .07, .4 * KM - .14 * KM, 0), mB = V3(1.2 - .57, .4 * KM - .14 * KM, 0); dropB.position.copy(mA.clone().lerp(mB, ss(tr))).add(V3(0, .02 * Math.sin(tr * Math.PI), 0));
  dropB.scale.setScalar(.03 * Math.sin(Math.PI * clamp(tr * 1.2)) + .01);
  beeA.prob.scale.setScalar(.25 + .2 * R(t, 22.3, 22.8) * (1 - R(t, 25.2, 25.8))); beeB.prob.scale.setScalar(.25 + .2 * R(t, 22.3, 22.8) * (1 - R(t, 25.2, 25.8)));
  beeA.crop.scale.multiplyScalar(1 - .25 * R(t, 22.8, 25.0));
  // 3 · water jostles; the enzyme comes to the main sucrose, the bond breaks (n07), more break after
  for (let i = 0; i < NW; i++) { const a = h3(i, 1, 1) * TAU, rr = 1.2 + 3.6 * Math.sqrt(h3(i, 2, 1)), z = -4 + 5.2 * h3(i, 3, 1);
    const x = rr * Math.cos(a) + .25 * Math.sin(t * .9 + i), y = rr * Math.sin(a) * 1.4 + .25 * Math.cos(t * .7 + i * 1.3);
    setI(WAT, i, x, y, z, 1, t * .8 + i, t * .6 + i * 2, i); }
  WAT.instanceMatrix.needsUpdate = true;
  const ez = eo(seg(t, 27.6, 30.6)), go = R(t, 36.0, 38.4);
  enz.position.set(lerp(-3.6, -.05, ez) + 2.6 * go, lerp(3.2, .95, ez) + 1.4 * go, lerp(-1.2, .1, ez)); enz.rotation.set(t * .15, t * .2, 0);
  SUC.forEach((s, k) => {
    const sp = k === 0 ? R(t, 33.4, 35.2) : R(t, 35.2 + .5 * k, 37.0 + .5 * k);
    s.glu.position.copy(s.gp).add(V3(-.35 * sp, .6 * sp, .2 * sp)); s.fru.position.copy(s.fp).add(V3(.35 * sp, -.5 * sp, -.2 * sp));
    s.glu.rotation.z = deg(-30) + .5 * sp; s.fru.rotation.z = deg(12) - .4 * sp; s.bridge.position.copy(s.bp).add(V3(.3 * sp, -.4 * sp, 0));
    s.b1.visible = sp < .02; s.b2.visible = sp < .02;
    if (k) s.g.rotation.y += 0; s.g.position.y += 0;
  });
  const f0 = seg(t, 33.3, 34.0); spark.material.opacity = .85 * Math.sin(Math.PI * f0); spark.scale.setScalar(.1 + .5 * f0); spark.position.set(-.3, -.33, .1);
  // 4 · the processor bee puts its drop in a cell; the bees fan; the water goes; the caps close
  const pv = t > 38.6 && t < 44.0; beeP.g.visible = pv;
  const into = eo(seg(t, 39.0, 40.8)) - .3 * R(t, 42.6, 43.8);
  beeP.g.position.copy(V3(DC.x, DC.y, 0)).addScaledVector(xP, -.5 * KC - .25 * (1 - into) + .02);
  beeP.prob.scale.setScalar(.25 + .2 * R(t, 40.4, 40.9));
  const dp = seg(t, 40.9, 42.6); dropP.visible = dp > 0 && dp < 1; dropP.position.copy(V3(DC.x, DC.y, 0)).addScaledVector(xP, -.02 + (CD * .4) * ss(dp)); dropP.scale.setScalar(.045 * (1 - .6 * ss(dp)));
  const fan = R(t, 44.3, 45.0) * (1 - R(t, 54.5, 55.2)); FAN.forEach((b, k) => { flap(b, t + k * .13, fan, fan > .01 ? 7.3 : 0); b.g.visible = t > 43.8; });
  const dry = R(t, 49.6, 54.3), top = R(t, 55.0, 57.0), capOn = t > 58.0;
  honM.color.lerpColors(C('#f2dc8c'), C('#dc8d18'), dry); honM.opacity = lerp(.8, .93, dry); honM.emissive.lerpColors(C('#000000'), C('#3a1b00'), dry); honM.roughness = lerp(.06, .02, dry);
  for (let i = 0; i < NC; i++) {
    const c = CELLS[i]; let f = FIL[i] * (1 - .18 * dry); if (i === DEP) f = clamp(f * .6 + .45 * R(t, 41.2, 42.8)); f = lerp(f, .93, top);
    setIQ(HON, i, V3(c.x, c.y, -CD + .002), _q2.identity(), 1, 1, Math.max(.001, f * (CD - .01)));
    const cp = R(t, 58.6 + 2.8 * (c.d / 1.3) + .3 * c.h, 59.4 + 2.8 * (c.d / 1.3) + .3 * c.h);
    setIQ(CAP, i, V3(c.x, c.y, -.006), _q2.identity(), CR * .9 * Math.max(.001, cp), CR * .9 * Math.max(.001, cp), .025 * Math.max(.001, cp));
  }
  HON.instanceMatrix.needsUpdate = CAP.instanceMatrix.needsUpdate = true; CAP.visible = capOn;
  for (let i = 0; i < NV; i++) { const c = CELLS[(i * 7) % NC], ph = (t * .45 + h3(i, 1, 4)) % 1, on = R(t, 44.6, 45.6) * (1 - R(t, 53.8, 54.6)) * (1 - .6 * dry);
    setI(VAP, i, c.x + .5 * ph * ph + .02 * Math.sin(t * 3 + i), c.y + .25 * ph, .02 + .45 * ph, .007 * on * Math.sin(Math.PI * ph) * (1 + h3(i, 2, 4))); }
  VAP.instanceMatrix.needsUpdate = true;
}

// ───────── text layer: Thin Section (brand.css) ─────────
const STAIN = '#35BFA9'; document.documentElement.style.setProperty('--stain', STAIN);
const MARK = `<svg class="mk" viewBox="0 0 132 44" width="66" height="22"><rect x="2" y="2" width="128" height="40" rx="2.5" fill="rgba(241,239,233,.08)" stroke="#F1EFE9" stroke-width="3.6"/><path fill-rule="evenodd" fill="${STAIN}" d="M31.6 22a18.4 12.4 0 1 0 36.8 0a18.4 12.4 0 1 0 -36.8 0zM42 22a8 4.2 0 1 1 16 0a8 4.2 0 1 1 -16 0z"/><rect x="94" y="3.6" width="34.4" height="36.8" fill="#F1EFE9"/><rect x="94" y="3.6" width="5.6" height="36.8" fill="${STAIN}"/></svg>`;
div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '460px', background: 'linear-gradient(rgba(11,12,14,.8), rgba(11,12,14,.62) 300px, rgba(11,12,14,0))' });
const scrim = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '820px', background: 'linear-gradient(rgba(11,12,14,.62), rgba(11,12,14,.38) 62%, rgba(11,12,14,0))' });
div('brand', `${MARK}<span class="wm"><i>Thin</i><b>Section</b></span><span class="no">No. 009</span>`);
const hookEl = div('hook', HOOK);
const KICKS = [[4.3, 8.3, '01', 'A honeybee on a flower'], [8.9, 26.1, '02', 'Inside the bee · teaching model'], [26.8, 38.2, '03', 'Inside the nectar'], [38.9, 62.0, '04', 'In the hive']]
  .map(([a, b, n, h]) => ({ a, b, d: div('fig', `<b>Fig. ${n}</b>&nbsp;&nbsp;${h}`) }));
const wp = (o, x, y, z = 0) => () => o.localToWorld(V3(x, y, z));
const LAB = [
  { id: 'tongue', i: '01', name: 'Proboscis', sub: 'a tube-like tongue', on: 5.6, out: 8.1, at: () => beeF.prob.localToWorld(V3(.2, 0, 0)), pin: [1000, 1180], plate: 1 },
  { id: 'crop', i: '01', name: 'Honey stomach', sub: 'the crop: stores, does not digest', on: 16.6, out: 20.0, at: () => beeA.crop.getWorldPosition(V3(0, 0, 0)), pin: [1000, 1180], plate: 1 },
  { id: 'gut', i: '02', name: 'Midgut', sub: 'digestion happens here', on: 17.4, out: 20.0, at: wp(beeA.b, -.42, -.08, 0), pin: [440, 1180], plate: 1 },
  { id: 'proc', i: '01', name: 'Processor bee', sub: 'works inside the hive', on: 22.4, out: 25.8, at: wp(beeB.b, .16, .12, .1), pin: [1000, 470] },
  { id: 'enz', i: '01', name: 'Invertase', sub: 'an enzyme', on: 29.2, out: 31.8, at: () => enz.getWorldPosition(V3(0, 0, 0)), pin: [1000, 470] },
  { id: 'suc', i: '01', name: 'Sucrose', sub: 'table sugar', on: 32.4, out: 34.6, at: () => SUC[0].bridge.getWorldPosition(V3(0, 0, 0)), pin: [1000, 1180], plate: 1 },
  { id: 'glu', i: '02', name: 'Glucose', sub: '', on: 35.3, out: 38.0, at: () => SUC[0].glu.getWorldPosition(V3(0, 0, 0)), pin: [440, 1180], plate: 1 },
  { id: 'fru', i: '03', name: 'Fructose', sub: '', on: 35.6, out: 38.0, at: () => SUC[0].fru.getWorldPosition(V3(0, 0, 0)), pin: [1000, 1180], plate: 1 },
  { id: 'cell', i: '01', name: 'Wax cell', sub: 'six-sided', on: 41.2, out: 43.4, at: () => cb.localToWorld(V3(DC.x - CR * .9, DC.y, 0)), pin: [1000, 1180], plate: 1 },
  { id: 'fan', i: '01', name: 'Fanning', sub: 'moving air dries the nectar', on: 45.6, out: 48.6, at: () => FAN[1].wings[2].getWorldPosition(V3(0, 0, 0)), pin: [1000, 470] },
  { id: 'cap', i: '01', name: 'Wax cap', sub: 'seals the cell', on: 60.0, out: 62.0, at: () => cb.localToWorld(V3(CELLS[0].x * 0 + .0, CC, .02)), pin: [1000, 1180], plate: 1 },
].map(l => {
  const box = div('lab r' + (l.plate ? ' p' : ''), `<span class="i">${l.i}</span><div class="n">${l.name}</div>${l.sub ? `<div class="s">${l.sub}</div>` : ''}`);
  const NS = 'http://www.w3.org/2000/svg', ln = document.createElementNS(NS, 'line'), c1 = document.createElementNS(NS, 'circle'), c2 = document.createElementNS(NS, 'circle');
  ln.setAttribute('stroke', 'rgba(241,239,233,.72)'); ln.setAttribute('stroke-width', '1.6');
  c1.setAttribute('r', 5); c1.setAttribute('fill', '#f1efe9'); c2.setAttribute('fill', 'none'); c2.setAttribute('stroke', STAIN); c2.setAttribute('stroke-width', '1.8');
  svg.append(ln, c1, c2); return { ...l, box, ln, c1, c2 };
});
const TAGS = [{ h: 'nectar: about <b>70%</b> water', on: 10.6, out: 14.2 }, { h: '<b>mouth to mouth</b>', on: 23.0, out: 26.0 },
  { h: '1 sugar → <b>2</b> sugars', on: 35.0, out: 38.1 }, { h: 'honey: under <b>18.6%</b> water', on: 55.2, out: 57.8 }]
  .map(g => ({ ...g, d: div('chip', g.h, { left: 'auto', right: '80px', top: (g.top ?? 268) + 'px' }) }));
const gauge = div('chip', '', { left: 'auto', right: '80px', top: '268px', fontSize: '64px', padding: '18px 34px' });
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
  const w = Math.round(lerp(70, 18, R(t, 50.0, 54.0)));
  gauge.innerHTML = `water&nbsp;&nbsp;<b>${w}%</b>`; gauge.style.opacity = ss(seg(t, 49.4, 49.8)) * (1 - ss(seg(t, 54.6, 54.9)));
  const c = CAPS.find(c => t >= c.t0 && t < c.t1 && c.t0 < EDIT);
  if (c) capEl.innerHTML = `<span>${c.html}</span>`;
  capEl.style.opacity = c ? ss(seg(t, c.t0, c.t0 + .1)) * (1 - ss(seg(t, c.t1 - .1, c.t1))) : 0;
  cover.style.opacity = ss(seg(t, EDIT - .32, EDIT - .04));
}

function frame(t) {
  state(t); camAt(t);
  for (const k in SCN) SCN[k].visible = Math.abs(camera.position.y - SCN[k].position.y) < 6;
  scene.updateMatrixWorld(true); post.composer.render(); overlay(t);
}
const S0 = +(Q.get('s0') || 0), S1 = +(Q.get('s1') || EDIT);
window.DUR = S1 - S0;
window.render = u => frame(S0 + u);

// ───────── sound and cue events, on the film's clock (read by mix_009.py) ─────────
{
  const ev = [], at = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o }), rnd = (t, k) => h3(t, k, 1);
  at(.2, 'bed', { t1: 8.2, lo: 180, hi: 900, v: .02, mod: 7 });                                                   // a bee's hum at the flower
  for (const a of [4.3, 26.4, 38.6, 62.4]) at(a - .05, 'whoosh', { d: 1.0, v: .6 });
  for (const a of [8.6, 14.5, 20.5, 44.0, 49.0, 54.6, 58.0]) at(a - .05, 'whoosh', { d: .8, v: .35 });
  at(10.2, 'cut'); at(10.25, 'slide', { v: .5 });
  at(15.2, 'bed', { t1: 18.6, lo: 200, hi: 1400, v: .03, mod: .7 });                                               // the crop fills
  at(22.6, 'slide', { v: .3 }); at(25.1, 'plop', { v: .3 });                                                          // mouth to mouth
  at(30.5, 'land', { v: .4 }); at(33.4, 'tick', { v: .5 }); at(33.45, 'plop', { v: .35 });                           // the enzyme binds, the bond breaks
  for (let k = 1; k < 5; k++) at(35.3 + .5 * k, 'tick', { v: .22, pan: (rnd(k, 3) - .5) * .6 });
  at(40.9, 'plop', { v: .35 });                                                                                       // the drop into the cell
  at(44.3, 'bed', { t1: 54.4, lo: 140, hi: 700, v: .04, mod: 14 });                                                  // fanning
  at(45.0, 'bed', { t1: 54.0, lo: 2500, hi: 8000, v: .012 });                                                         // air
  for (let t = 58.7; t < 61.9; t += .26) at(t + .06 * rnd(t, 1), 'tick', { v: .1 + .08 * rnd(t, 2), pan: (rnd(t, 3) - .5) * .5 });   // caps
  at(62.8, 'bed', { t1: 67.0, lo: 2500, hi: 8000, v: .015 });
  for (const l of LAB) at(l.on, 'label', { id: l.id });
  for (const c of CUES) ev.push({ t: c.t0, type: 'sub', t1: c.t1, text: c.text });
  window.EV = ev.sort((a, b) => a.t - b.t);
}
Promise.all(['600 100px "Newsreader"', '280 34px "Newsreader"', 'italic 500 100px "Newsreader"', '580 54px "Newsreader"', '600 50px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f))).then(() => { frame(S0); window.READY = true; });
