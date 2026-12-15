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

// ═════════════════════════ No. 006 · HOW DOES A PLAIN ROCK FILL UP WITH CRYSTALS? ═════════════════════════
// The geode on the table is life size (14 cm). The cavity in lava, the water, the silica and the crystals are shown magnified, as a section.
// The person and the gypsum crystals of the Pulpí geode are to scale (1.75 m, 2 m).
const YS = { life: 0, cav: -10, big: -20 };
const SCN = {};
const CU = Object.fromEntries(CUES.map(c => [c.id, c]));
const A = (id, dt = 0) => CU[id].t0 + dt, Z = (id, dt = 0) => CU[id].t1 + dt, F = (id, f) => CU[id].t0 + f * (CU[id].t1 - CU[id].t0);
const R = (t, a, b) => ss(seg(t, a, b));
const _v = V3(0, 0, 0), _y = V3(0, 1, 0), _c = new THREE.Color();
const VIO = '#8C8CFF';
const bond = (m, i, a, b, r = 1, s = 1) => {                       // a cylinder of height 1 laid from a to b
  _v.subVectors(b, a); const L = _v.length(); _q.setFromUnitVectors(_y, _v.normalize());
  setIQ(m, i, _p.addVectors(a, b).multiplyScalar(.5), _q, r * s, L * s, r * s);
};

// ───────── a geode, cut in half: the face (rind bands, quartz teeth), the hollow, the crystals, the rough skin ─────────
// Its cut face lies in its own plane z = 0 and looks along +z; the half that is kept is z < 0.
function bandTex() {                                              // u (across): 0 = the hollow, 1 = the outer skin
  const c = document.createElement('canvas'); c.width = 1024; c.height = 16; const g = c.getContext('2d');
  const B = [[0, '#ddd6e6'], [.3, '#ddd6e6'], [.32, '#7f8da0'], [.37, '#c9d3e2'], [.42, '#9aa9bf'], [.46, '#efece6'], [.5, '#b9785a'], [.53, '#a6b6cc'],
    [.6, '#e9e7e2'], [.66, '#8aa0bd'], [.72, '#cfd8e4'], [.8, '#93a3b8'], [.88, '#d9dde2'], [.92, '#8a7563'], [1, '#6e5f52']];
  for (let i = 0; i < B.length - 1; i++) { g.fillStyle = B[i][1]; g.fillRect(B[i][0] * 1024, 0, (B[i + 1][0] - B[i][0]) * 1024 + 1, 16); }
  for (let x = 330; x < 940; x += 3 + 5 * h3(x, 1, 9)) { g.fillStyle = `rgba(255,255,255,${.05 + .12 * h3(x, 2, 9)})`; g.fillRect(x, 0, 1, 16); }   // the fine growth lines of chalcedony
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const BANDS = bandTex();
const UQ = .32;                                                   // where the quartz layer meets the rind, across the face
function makeGeode(o) {
  const { R: RO, ri: RI, seed = 0, n = 220, skin = true } = o;
  const g = new THREE.Group();
  const nz = (d, s, a) => 1 + a * 2 * (noise3(d.x * 1.6 + s, d.y * 1.6, d.z * 1.6 + s * .7) - .5);
  const rOut = d => RO * nz(d, seed, .07), rIn = d => RI * nz(d, seed + 5, .1), rRind = d => rIn(d) + UQ * (rOut(d) - rIn(d));
  const U = { uFill: { value: 1 }, uGrow: { value: 1 }, uPur: { value: 1 }, uBand: { value: 1 }, uHole: { value: new THREE.Color('#1d1e20') } };
  // the face: a polar grid from the hollow to the skin
  const NA = 220, NR = 28, pos = [], uv = [], idx = [];
  for (let i = 0; i <= NA; i++) {
    const a = i / NA * TAU, d = V3(Math.cos(a), Math.sin(a), 0), r0 = rIn(d), r1 = rOut(d);
    for (let j = 0; j <= NR; j++) { const u = j / NR, r = r0 + (r1 - r0) * u; pos.push(d.x * r, d.y * r, 0); uv.push(u, i / NA); }
  }
  for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx); fg.computeVertexNormals();
  const faceM = new THREE.MeshStandardMaterial({ map: BANDS, roughness: .42, metalness: 0, side: THREE.DoubleSide });
  faceM.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFill, uGrow, uPur, uBand; uniform vec3 uHole;\nfloat hq(float x){ return fract(sin(x * 91.7) * 43758.5); }')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float u = vMapUv.x, v = vMapUv.y;
        float k = floor(v * 64.), f = fract(v * 64.);
        float tooth = ${UQ.toFixed(3)} * (.25 + .75 * (1. - abs(f * 2. - 1.)) * (.55 + .45 * hq(k)));
        if (u < ${UQ.toFixed(3)}) {                                    // the quartz layer: crystals cut along their length, pointing to the hollow
          if (u < ${UQ.toFixed(3)} - tooth * uGrow) discard;
          float sh = .82 + .18 * (1. - abs(f * 2. - 1.));
          diffuseColor.rgb = mix(vec3(.86, .85, .9), vec3(.42, .2, .62), uPur * (.55 + .45 * smoothstep(${UQ.toFixed(3)}, 0., u))) * sh;
        } else {
          if (u < 1. - uFill * ${(1 - UQ).toFixed(3)}) discard;   // the rind grows inward from the wall
          float lum = dot(diffuseColor.rgb, vec3(.3, .55, .15));
          diffuseColor.rgb = mix(vec3(.55, .6, .67) * (.7 + .45 * lum), diffuseColor.rgb, uBand);
        }`);
  };
  faceM.customProgramCacheKey = () => 'geodeFace';
  const face = new THREE.Mesh(fg, faceM); face.receiveShadow = true; g.add(face);
  // the hollow: the back half of a sphere, from the wall (no rind yet) to the inner side of the rind
  const hg = new THREE.SphereGeometry(1, 96, 48, Math.PI, Math.PI), hp_ = hg.attributes.position, inner = [];
  for (let i = 0; i < hp_.count; i++) { const d = V3(hp_.getX(i), hp_.getY(i), hp_.getZ(i)).normalize(), a = rOut(d) * .999, b = rRind(d); hp_.setXYZ(i, d.x * a, d.y * a, d.z * a); inner.push(d.x * b, d.y * b, d.z * b); }
  hg.morphAttributes.position = [new THREE.Float32BufferAttribute(inner, 3)]; hg.computeVertexNormals();
  const holeM = new THREE.MeshStandardMaterial({ color: '#2a2b2d', roughness: .8, side: THREE.DoubleSide });
  const hole = new THREE.Mesh(hg, holeM); hole.morphTargetInfluences = [1]; hole.receiveShadow = true; g.add(hole);
  // the crystals: a hexagonal prism with a pyramid tip, base on the rind, pointing into the hollow
  const prism = new THREE.CylinderGeometry(1, 1, .78, 6, 1).translate(0, .39 - .12, 0), tip = new THREE.ConeGeometry(1, .34, 6, 1).translate(0, .78 - .12 + .17, 0);
  const cg = mergeGeometries([prism.toNonIndexed(), tip.toNonIndexed()]); cg.computeVertexNormals();
  const cM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .1, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, flatShading: true, envMapIntensity: 1.6, emissive: '#000000' });
  const clipL = new THREE.Plane(V3(0, 0, -1), 0), clipW = new THREE.Plane(); cM.clippingPlanes = [clipW];
  const cr = inst(cg, cM, n, g), CR = [];
  for (let i = 0; i < n; i++) {
    const u1 = h3(i, seed, 1), u2 = h3(i, seed, 2), zz = -Math.pow(u1, .8), ph = TAU * u2, s = Math.sqrt(1 - zz * zz);
    const d = V3(s * Math.cos(ph), s * Math.sin(ph), zz).normalize(), base = d.clone().multiplyScalar(rRind(d) * 1.01);
    const ax = d.clone().negate().add(V3(h3(i, seed, 3) - .5, h3(i, seed, 4) - .5, h3(i, seed, 5) - .5).multiplyScalar(.55)).normalize();
    const L = rRind(d) * (.28 + .34 * h3(i, seed, 6)), w = L * (.13 + .08 * h3(i, seed, 7));
    CR.push({ base, q: new THREE.Quaternion().setFromUnitVectors(_y, ax).multiply(new THREE.Quaternion().setFromAxisAngle(_y, TAU * h3(i, seed, 8))), L, w, del: h3(i, seed, 9) * .45 });
    const l = .82 + .3 * h3(i, seed, 10); cr.setColorAt(i, new THREE.Color(l, l, l));
  }
  // the skin: the rough outer surface of the half
  let skinM = null;
  if (skin) {
    const sg = new THREE.SphereGeometry(1, 96, 48, Math.PI, Math.PI), sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const d = V3(sp.getX(i), sp.getY(i), sp.getZ(i)).normalize(), bump = .045 * (noise3(d.x * 9 + seed, d.y * 9, d.z * 9) - .5) + .025 * (noise3(d.x * 23, d.y * 23 + seed, d.z * 23) - .5);
      const r = rOut(d) * (1.004 + bump * Math.min(1, -d.z * 6)); sp.setXYZ(i, d.x * r, d.y * r, d.z * r);
    }
    sg.computeVertexNormals();
    skinM = new THREE.MeshStandardMaterial({ color: '#9a8c7d', roughness: .93, side: THREE.DoubleSide });
    const sk = new THREE.Mesh(sg, skinM); sk.castShadow = sk.receiveShadow = true; g.add(sk); g.userData.skin = sk;
  }
  const api = {
    g, U, face, hole, cr, skinM, rOut, rIn, rRind,
    set({ fill = 1, grow = 1, pur = 1, band = 1, holeCol } = {}) {
      U.uFill.value = fill; U.uGrow.value = grow; U.uPur.value = pur; U.uBand.value = band;
      hole.morphTargetInfluences[0] = fill;
      holeM.color.lerpColors(C(holeCol ?? '#2a2b2d'), C('#7d8796'), ss(fill));
      cM.color.lerpColors(C('#eeeaf2'), C('#8f52c9'), pur); cM.emissive.set('#3a1060'); cM.emissiveIntensity = .22 * pur;
      for (let i = 0; i < n; i++) {
        const c = CR[i], k = eo(clamp((grow - c.del) / (1 - c.del + 1e-6))), kk = Math.max(k, 1e-4);
        setIQ(cr, i, c.base, c.q, c.w * Math.sqrt(kk), c.L * kk, c.w * Math.sqrt(kk));
      }
      cr.instanceMatrix.needsUpdate = true; cr.visible = grow > .001;
      g.updateMatrixWorld(true); clipW.copy(clipL).applyMatrix4(g.matrixWorld);
    },
  };
  return api;
}

// ── 1 · two halves of an amethyst geode on the table, life size (14 cm across)
const life = SCN.life = grp(scene, [0, YS.life, 0]); floorAt(YS.life, 0, 3);
const GA = makeGeode({ R: .07, ri: .046, seed: 3 }), GB = makeGeode({ R: .066, ri: .042, seed: 11 });
life.add(GA.g, GB.g);
GA.g.position.set(.012, .071, 0); GA.g.rotation.set(deg(-8), deg(14), deg(3));          // standing on its rounded back, cut face to us
GB.g.position.set(-.09, .066, .085); GB.g.rotation.set(deg(-78), deg(0), deg(25));       // lying cut face up, in front
const GAW = () => GA.g.localToWorld(V3(0, 0, 0));
// the grape and a geode smaller than it (1 cm), to the right on the same table
const small = grp(life, [.6, 0, 0]);
const grape = mesh(new THREE.SphereGeometry(.0105, 48, 32).scale(1, 1.12, 1), new THREE.MeshPhysicalMaterial({ color: '#6f9a2c', roughness: .28, clearcoat: .8, clearcoatRoughness: .3, sheen: .6, sheenColor: new THREE.Color('#c9e08a') }), small, [-.008, .0118, 0]);
const GS = makeGeode({ R: .0048, ri: .0031, seed: 21, n: 90 }); small.add(GS.g); GS.g.position.set(.012, .0046, .004); GS.g.rotation.set(deg(-55), deg(-10), deg(0));

// ── 2 · the cavity, magnified: a slab of rock cut through a gas bubble in lava; later the water, the rind, the crystals
const cav = SCN.cav = grp(scene, [0, YS.cav, 0]);
const GC = makeGeode({ R: .56, ri: .37, seed: 7, n: 320 }); cav.add(GC.g);
const SL = { x0: -1.3, x1: 1.3, y0: -1.6, y1: 1.85, d: .9 };
function rockTex(base, spots, n, seed, layered) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  if (layered) layered.forEach(([y0, y1, col]) => { g.fillStyle = col; g.fillRect(0, y0 * 1024, 1024, (y1 - y0) * 1024 + 1); });
  for (let i = 0; i < n; i++) { const x = h3(i, seed, 1) * 1024, y = h3(i, seed, 2) * 1024, r = .6 + 2.4 * h3(i, seed, 3) ** 3; g.fillStyle = spots[Math.floor(h3(i, seed, 4) * spots.length)]; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const outline = (G, k = 1, N = 200) => { const s = new THREE.Path(); for (let i = 0; i <= N; i++) { const a = -i / N * TAU, d = V3(Math.cos(a), Math.sin(a), 0), r = G.rOut(d) * k; i ? s.lineTo(d.x * r, d.y * r) : s.moveTo(d.x * r, d.y * r); } return s; };
const slabShape = (x0, x1, y0, y1, hole) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.lineTo(x0, y0); if (hole) s.holes.push(hole); return s; };
const extr = (shape, d) => { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 64 }); g.translate(0, 0, -d); return g; };
const LAVA = { heat: { value: 0 }, crust: { value: 99 } };
function lavaMat(tex, rep = .55) {
  tex.repeat.set(rep, rep);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: .82, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uHeat: LAVA.heat, uCrust: LAVA.crust });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP2;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP2 = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP2; uniform float uHeat, uCrust;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float cool = smoothstep(uCrust - .06, uCrust + .06, vWP2.y);
        float glow = uHeat * (1. - cool);
        float vein = .75 + .25 * sin(vWP2.x * 9. + sin(vWP2.y * 7.) * 2.) * sin(vWP2.y * 11. - vWP2.x * 3.);
        totalEmissiveRadiance += vec3(1., .3, .05) * glow * .75 * vein;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .03, .01), glow * .9);
        if (!gl_FrontFacing) diffuseColor.rgb = vec3(.15, .15, .16) * vein;`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (!gl_FrontFacing) { normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); nonPerturbedNormal = normal; }');
  };
  m.customProgramCacheKey = () => 'lava'; return m;
}
const ERO = new THREE.Plane(V3(0, -1, 0), 99);                    // erosion: the rock above this height is gone
const basalt = lavaMat(rockTex('#58595c', ['#45464a', '#6b6c6f', '#77736b', '#38393c', '#8a857d'], 9000, 1), .5); basalt.clippingPlanes = [ERO];
const slab = mesh(extr(slabShape(SL.x0, SL.x1, SL.y0, SL.y1, outline(GC)), SL.d), basalt, cav);
const lavaCap = mesh(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); outline(GC, 1.001).getPoints(200).forEach((p, i) => i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y)); return s; })(), 96), lavaMat(rockTex('#3a3b3d', ['#2a2b2d'], 10, 2), .5), cav, [0, 0, .002]);
lavaCap.castShadow = false;
// gas bubbles in the molten rock: the big one stays, trapped under the crust; the small ones escape
const bubM = new THREE.MeshStandardMaterial({ color: '#0d0705', roughness: .35, emissive: '#ff6a1a', emissiveIntensity: 0 });
const BUB = [{ x: 0, y0: -1.45, y1: 0, r0: .16, r1: .56, d0: .02, d1: .55, main: true }];
for (let i = 0; i < 7; i++) BUB.push({ x: -1 + 2 * h3(i, 3, 31), y0: -1.7 - .3 * h3(i, 4, 31), y1: 2.1, r0: .05 + .06 * h3(i, 5, 31), r1: .07 + .07 * h3(i, 6, 31), d0: .1 * i, d1: .25 + .1 * i });
const bubG = new THREE.CircleGeometry(1, 64);
BUB.forEach(b => { b.m = mesh(bubG, bubM, cav, [b.x, b.y0, .004]); b.m.castShadow = false; b.rim = mesh(new THREE.RingGeometry(.94, 1, 64), new THREE.MeshBasicMaterial({ color: '#ffb070', transparent: true, opacity: .6 }), cav, [b.x, b.y0, .005]); b.rim.castShadow = false; });
// cracks in the rock, and the groundwater that comes down them
const CRK = [[[-1.1, 1.85], [-.85, 1.2], [-.62, .75], [-.42, .38]], [[.3, 1.85], [.18, 1.25], [.05, .85], [.02, .55]], [[1.3, 1.1], [.95, .78], [.65, .52], [.42, .38]], [[-1.3, -.4], [-.95, -.25], [-.7, -.18], [-.55, -.1]]]
  .map(p => new THREE.CatmullRomCurve3(p.map(([x, y]) => V3(x, y, .002))));
const crackM = new THREE.MeshStandardMaterial({ color: '#0c0c0d', roughness: .9 }); crackM.clippingPlanes = [ERO];
const cracks = CRK.map(c => { const m = mesh(new THREE.TubeGeometry(c, 80, .012, 6, false), crackM, cav); m.castShadow = false; return m; });
const NW = 90, WP = [];
for (let i = 0; i < NW; i++) WP.push({ c: i % CRK.length, o: h3(i, 1, 41), sp: .16 + .1 * h3(i, 2, 41), si: h3(i, 3, 41) < .4, end: V3(h3(i, 4, 41) - .5, h3(i, 5, 41) - .5, -.3 - .4 * h3(i, 6, 41)) });
const water = inst(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .1, clearcoat: 1, emissive: '#1a5fc8', emissiveIntensity: .5 }), NW, cav);
WP.forEach((w, i) => water.setColorAt(i, C(w.si ? '#f4f1ea' : '#6fb4ff')));
// silica, magnified: one silicon atom and two oxygen atoms, on the water in the top crack
const MOLP = CRK[1].getPointAt(.55).clone().setZ(.09);
const mol = grp(cav, [MOLP.x, MOLP.y, MOLP.z]); mol.rotation.set(deg(10), deg(-20), deg(25));
const siA = mesh(new THREE.SphereGeometry(.05, 40, 24), new THREE.MeshPhysicalMaterial({ color: '#c9c3b5', roughness: .28, clearcoat: 1 }), mol);
const OX = [V3(-.085, .03, 0), V3(.085, .03, 0)].map(p => mesh(new THREE.SphereGeometry(.037, 40, 24), new THREE.MeshPhysicalMaterial({ color: '#e0483a', roughness: .3, clearcoat: 1 }), mol, [p.x, p.y, p.z]));
const molB = inst(new THREE.CylinderGeometry(.011, .011, 1, 12), { color: '#d8dbe0', rough: .3 }, 2, mol);
OX.forEach((o, i) => bond(molB, i, V3(0, 0, 0), o.position));
// the shell in a softer rock, to the right: a hollow left as it rots away
const sed = grp(cav, [3.4, 0, 0]);
const sedTex = rockTex('#b9a685', ['#a8956f', '#cbb995', '#968466', '#d9cba9'], 6000, 4, [[0, .14, '#c4b18f'], [.14, .2, '#a39071'], [.2, .38, '#c9b796'], [.38, .44, '#9c8a6d'], [.44, .62, '#bfac89'], [.62, .7, '#d6c7a6'], [.7, .86, '#b29f7d'], [.86, 1, '#c7b593']]);
const SH_R = .42, shellHole = new THREE.Path(); for (let i = 0; i <= 120; i++) { const a = -i / 120 * TAU, r = SH_R * (1 + .05 * Math.sin(a * 3 + 1)); i ? shellHole.lineTo(Math.cos(a) * r, Math.sin(a) * r * .82) : shellHole.moveTo(Math.cos(a) * r, Math.sin(a) * r * .82); }
const sedM = new THREE.MeshStandardMaterial({ map: sedTex, roughness: .9 }); sedTex.repeat.set(.36, .36);
mesh(extr(slabShape(-1.1, 1.1, -1.6, 1.85, shellHole), .7), sedM, sed);
{ const hg = new THREE.SphereGeometry(1, 64, 32, Math.PI, Math.PI); hg.scale(SH_R, SH_R * .82, SH_R * .7); mesh(hg, new THREE.MeshStandardMaterial({ color: '#4a4134', roughness: .9, side: THREE.DoubleSide }), sed); }
const shellG = (() => { const g = new THREE.SphereGeometry(1, 96, 48, 0, TAU, 0, Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), rib = 1 + .045 * Math.max(0, Math.cos(a * 22)); p.setXYZ(i, x * .36 * rib, y * .14 * rib, z * .3 * rib); }
  g.computeVertexNormals(); return g; })();
const shellM = new THREE.MeshPhysicalMaterial({ color: '#e6d3b6', roughness: .45, clearcoat: .4, transparent: true, opacity: 1 });
const shellP = grp(sed, [0, -.04, -.12]); shellP.rotation.set(deg(70), 0, deg(8));
const clam = mesh(shellG, shellM, shellP);
const root = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-1.1, .95, -.05), V3(-.7, .7, -.05), V3(-.45, .62, -.05), V3(-.2, .3, -.05)]), 60, .025, 8, false), new THREE.MeshStandardMaterial({ color: '#6b4d33', roughness: .8, transparent: true }), sed);
// rock chips that fall away as the slab wears down
const NCH = 60, CH = [];
for (let i = 0; i < NCH; i++) CH.push({ x: SL.x0 + (SL.x1 - SL.x0) * h3(i, 1, 71), t: h3(i, 2, 71), s: .03 + .05 * h3(i, 3, 71) });
const chips = inst(displace(mergeVertices((() => { const g = new THREE.IcosahedronGeometry(1, 2); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; })()), .25, 2, 3), { color: '#3a3b3d', rough: .85 }, NCH, cav);
floorAt(YS.cav + SL.y0, 0, 14);

// ── 3 · to scale: a person beside the gypsum crystals of the Pulpí geode, Spain (crystals up to 2 m)
const big = SCN.big = grp(scene, [0, YS.big, 0]);
const manM = new THREE.MeshStandardMaterial({ color: '#a7abb2', roughness: .6 });
const man = grp(big, [-.45, 0, .45]); man.rotation.y = deg(15);
{
  const cap = (r, h, x, y, z, rz = 0) => { const m = mesh(new THREE.CapsuleGeometry(r, h, 8, 24), manM, man, [x, y, z]); m.rotation.z = rz; return m; };
  cap(.065, .72, -.09, .44, 0); cap(.065, .72, .09, .44, 0);              // legs
  cap(.16, .42, 0, 1.12, 0);                                                // body
  cap(.045, .56, -.24, 1.08, 0, deg(-8)); cap(.045, .56, .24, 1.08, 0, deg(8));   // arms
  mesh(new THREE.SphereGeometry(.11, 32, 24), manM, man, [0, 1.62, 0]);     // head: 1.75 m in all
}
const gypM = new THREE.MeshPhysicalMaterial({ color: '#f2f4f6', roughness: .06, clearcoat: 1, transparent: true, opacity: .62, envMapIntensity: 2, flatShading: true, emissive: '#c9d4e6', emissiveIntensity: .12 });
const blade = L => { const g = new THREE.CylinderGeometry(.5, .5, 1, 6, 1).scale(.34, L, .16).translate(0, L / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > L * .99) p.setXYZ(i, p.getX(i) * .4, p.getY(i), p.getZ(i) * .4); g.computeVertexNormals(); return g; };
const GYP = [[2.0, .45, .05, -.1, -22, 8], [1.7, .95, -.5, -.3, -40, -20], [1.3, .1, -.7, .3, 14, 30], [1.8, 1.35, -.1, .35, -52, 12], [1.1, .7, .4, .6, -62, -10], [1.5, -1.2, -.6, .2, 30, 20], [1.0, -.9, .1, -.4, 55, -15]]
  .map(([L, x, z, rx, rz, ry]) => { const m = mesh(blade(L), gypM, big, [x, 0, z]); m.rotation.set(deg(rx * 10), deg(ry), deg(rz)); return m; });
const wall = mesh(displace(mergeVertices((() => { const g = new THREE.SphereGeometry(3.2, 64, 32, Math.PI, Math.PI); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; })()), .25, .9, 4), new THREE.MeshStandardMaterial({ color: '#6c6258', roughness: .95, side: THREE.DoubleSide }), big, [0, 0, -.4]);
wall.scale.set(1, .8, .5);
mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rockTex('#6a6159', ['#5a524b', '#7a7066', '#4c4540', '#8a8178'], 9000, 6), roughness: .95 }), big, [0, .001, 0]);

// ───────── the film runs on the narration's clock: t in seconds, 0 … EDIT ─────────
scene.updateMatrixWorld(true);
GA.set(); GB.set(); GS.set();
const GAP = GAW();
const SM = small.localToWorld(V3(0, .009, 0));
const SH = [
  { S: .2, k: [[0, GAP.x - .015, GAP.y + .004, .66, 14, 20, 0, -300], [Z('n01', -.1), GAP.x - .015, GAP.y + .004, .6, 12, 12, 0, -300]] },
  { S: 2.4, k: [[A('n02', .1), 0, YS.cav + .1, 6.4, 6, -8, 0, -40], [Z('n02', .2), 0, YS.cav + .05, 5.9, 5, -2, 0, -40]] },
  { S: 2.4, k: [[A('n03', .2), 0, YS.cav + .1, 6.2, 4, -4, 0, -40], [Z('n03', .1), 0, YS.cav + .05, 5.8, 4, 2, 0, -40]] },
  { S: 2.2, k: [[A('n04', .1), 3.4, YS.cav + .1, 5.2, 5, -6, 0, -40], [Z('n04', .1), 3.4, YS.cav + .05, 4.6, 4, 4, 0, -40]] },
  { S: 2.4, k: [[A('n05', .1), .0, YS.cav + .35, 6.0, 6, 6, 0, -40], [Z('n05', .1), 0, YS.cav + .35, 5.4, 5, 0, 0, -40]] },
  { S: .6, k: [[A('n06', .15), MOLP.x, YS.cav + MOLP.y, 1.7, 6, -10, 0, -40], [Z('n06', .1), MOLP.x, YS.cav + MOLP.y, 1.5, 4, 8, 0, -40]] },
  { S: 1.6, k: [[A('n07', .15), 0, YS.cav, 3.4, 6, -12, 0, -40], [Z('n07'), 0, YS.cav, 3.0, 5, -4, 0, -40], [Z('n08'), 0, YS.cav, 2.6, 4, 6, 0, -40]] },
  { S: 1.4, k: [[A('n09', .1), -.2, YS.cav - .05, 2.7, 4, 10, 0, -40], [Z('n09'), -.2, YS.cav - .05, 2.5, 3, 4, 0, -40], [Z('n10', .1), 0, YS.cav, 2.8, 4, -6, 0, -40]] },
  { S: 2.6, k: [[A('n11', .1), 0, YS.cav + .1, 6.2, 8, -6, 0, -40], [Z('n11', .1), 0, YS.cav - .1, 4.6, 14, 30, 0, -40]] },
  { S: .04, k: [[A('n12', .05), SM.x, SM.y, .16, 14, -6, 0, -40], [F('n12', .3), SM.x, SM.y, .14, 12, 4, 0, -40]] },
  { S: 2.4, k: [[F('n12', .36), .2, YS.big + 1.1, 7.4, 5, 8, 0, -60], [Z('n12', .2), .2, YS.big + 1.05, 6.8, 6, 0, 0, -60]] },
  { S: .2, k: [[A('n13', .1), GAP.x - .03, GAP.y, .78, 18, -20, 0, -150], [EDIT, GAP.x - .015, GAP.y + .004, .6, 13, 10, 0, -150]] },
];
const CUTSET = new Set([1, 3, 4, 5, 8, 9, 10, 11]);              // shots that open on a cut, not a move
function camAt(t) {
  let a, b, u, S;
  for (let i = 0; i < SH.length; i++) {
    const k = SH[i].k, nx = SH[i + 1];
    if (t <= k[k.length - 1][0] || !nx) {
      let j = 0; while (j < k.length - 2 && t > k[j + 1][0]) j++;
      a = k[j]; b = k[j + 1] ?? k[j]; u = ss(seg(t, a[0], b[0])); S = SH[i].S; break;
    }
    if (t < nx.k[0][0]) {
      if (CUTSET.has(i + 1)) { const mid = (k[k.length - 1][0] + nx.k[0][0]) / 2; if (t < mid) { a = b = k[k.length - 1]; S = SH[i].S; } else { a = b = nx.k[0]; S = nx.S; } u = 0; break; }
      a = k[k.length - 1]; b = nx.k[0]; u = eio(seg(t, a[0], b[0])); S = Math.exp(lerp(Math.log(SH[i].S), Math.log(nx.S), u)); break;
    }
  }
  const v = i => lerp(a[i], b[i], u), tg = V3(v(1), v(2), 0);
  const d = Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), u));
  lights(tg, S, v(5)); setCam(tg, d, v(4), v(5), 26, v(6), v(7), 9 * d);
}
const HEAT0 = A('n03', -.2), HEAT1 = A('n03', .25), BUBUP = F('n03', .62), CRUST0 = F('n03', .3), CRUST1 = Z('n03', .2);
const FILL0 = F('n07', .3), FILL1 = Z('n07', .25), GROW0 = F('n08', .12), GROW1 = Z('n08', .6), BAND0 = F('n09', .2), BAND1 = F('n09', .75), PUR0 = F('n10', .55), PUR1 = Z('n10', -.2);
const ERO0 = F('n11', .1), ERO1 = F('n11', .8), WAT0 = A('n05', -.2), WAT1 = Z('n08');
function state(t) {
  TIME.value = t;
  // 2 · the lava: it glows, the bubbles rise, a crust forms from the top and the big bubble is trapped
  const heat = R(t, HEAT0, HEAT1) * (t < Z('n03', 1) ? 1 : 0);
  LAVA.heat.value = heat; LAVA.crust.value = YS.cav + lerp(SL.y1 + .2, SL.y0 - .2, eio(seg(t, CRUST0, CRUST1)));
  const molten = t > HEAT0 && t < BUBUP;
  lavaCap.visible = molten && heat > .02;
  BUB.forEach(b => {
    const u = eio(seg(t, F('n03', b.d0), b.main ? BUBUP : F('n03', b.d1))), on = t > HEAT0 && t < (b.main ? BUBUP + .05 : F('n03', b.d1));
    const y = lerp(b.y0, b.y1, u), r = lerp(b.r0, b.r1, b.main ? ss(u) : u);
    b.m.position.y = b.rim.position.y = y; b.m.scale.setScalar(r); b.rim.scale.setScalar(r);
    b.m.visible = b.rim.visible = on && heat > .02;
    b.rim.material.opacity = .55 * heat;
  });
  const fill = R(t, FILL0, FILL1), grow = clamp((t - GROW0) / (GROW1 - GROW0)), band = R(t, BAND0, BAND1), pur = R(t, PUR0, PUR1);
  GC.set({ fill, grow, pur, band, holeCol: heat > .02 ? '#1b0c06' : '#26272a' });
  // the water and the silica come down the cracks and spread over the walls of the hollow
  const wv = R(t, WAT0, WAT0 + .6) * (1 - R(t, WAT1 - .6, WAT1));
  cracks.forEach(c => { c.visible = t > A('n04', 0); });
  WP.forEach((w, i) => {
    const ph = (t * w.sp + w.o) % 1, c = CRK[w.c];
    let p;
    if (ph < .7) p = c.getPointAt(ph / .7).clone().setZ(.03);
    else { const e = ss((ph - .7) / .3), s = c.getPointAt(1); p = V3(lerp(s.x, w.end.x * .5, e), lerp(s.y, w.end.y * .5, e), lerp(.03, w.end.z * .4, e)); }
    const sz = (w.si ? .014 : .024) * wv * (1 - ss(seg(ph, .9, 1)));
    setI(water, i, p.x, p.y, p.z, sz > 1e-4 ? sz : 0);
  });
  water.instanceMatrix.needsUpdate = true;
  const mk = R(t, F('n06', .05), F('n06', .28)) * (1 - R(t, Z('n06', -.2), Z('n06', .3)));
  mol.scale.setScalar(Math.max(mk, 1e-4)); mol.visible = mk > .001; mol.rotation.y = deg(-20) + .5 * t;
  // the shell rots away and leaves its hollow; the root goes too
  const rot = R(t, F('n04', .5), Z('n04', -.2));
  shellM.color.lerpColors(C('#e6d3b6'), C('#4a3a28'), rot); shellM.opacity = 1 - ss(seg(rot, .5, 1)); clam.visible = rot < .999;
  shellP.scale.setScalar(1 - .35 * rot);
  root.material.opacity = 1 - R(t, F('n04', .55), Z('n04', 0)); root.visible = root.material.opacity > .01;
  // the slab wears away from the top; the geode, with its tough rind, stays
  const ey = lerp(SL.y1 + .1, -.36, eio(seg(t, ERO0, ERO1)));
  ERO.constant = YS.cav + ey;
  if (GC.g.userData.skin) GC.g.userData.skin.visible = t > ERO0 - .2;
  CH.forEach((c, i) => {
    const tt = ERO0 + (ERO1 - ERO0) * c.t, u = seg(t, tt, tt + .9), y0 = lerp(SL.y1 + .1, -.36, eio(c.t));
    setI(chips, i, c.x, y0 - 2.6 * u * u, .2 + .3 * u, u > 0 && u < 1 && Math.abs(c.x) > .55 * (y0 < .6 && y0 > -.6 ? 1 : 0) ? c.s : 0, u * 6, c.x * 3, 0);
  });
  chips.instanceMatrix.needsUpdate = true;
}

// ───────── text layer: Thin Section (brand.css) ─────────
const STAIN = '#8C8CFF'; document.documentElement.style.setProperty('--stain', STAIN);
const MARK = `<svg class="mk" viewBox="0 0 132 44" width="66" height="22"><rect x="2" y="2" width="128" height="40" rx="2.5" fill="rgba(241,239,233,.08)" stroke="#F1EFE9" stroke-width="3.6"/><path fill-rule="evenodd" fill="${STAIN}" d="M31.6 22a18.4 12.4 0 1 0 36.8 0a18.4 12.4 0 1 0 -36.8 0zM42 22a8 4.2 0 1 1 16 0a8 4.2 0 1 1 -16 0z"/><rect x="94" y="3.6" width="34.4" height="36.8" fill="#F1EFE9"/><rect x="94" y="3.6" width="5.6" height="36.8" fill="${STAIN}"/></svg>`;
div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '460px', background: 'linear-gradient(rgba(11,12,14,.8), rgba(11,12,14,.62) 300px, rgba(11,12,14,0))' });
const scrim = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '820px', background: 'linear-gradient(rgba(11,12,14,.62), rgba(11,12,14,.38) 62%, rgba(11,12,14,0))' });
div('brand', `${MARK}<span class="wm"><i>Thin</i><b>Section</b></span><span class="no">No. 006</span>`);
const hookEl = div('hook', HOOK);
const KICKS = [[A('n02', -.1), Z('n02', .3), '01', 'Rock with a hole · magnified'], [A('n03', -.1), Z('n03', .3), '02', 'Lava · a gas bubble'],
  [A('n04', -.1), Z('n04', .3), '03', 'Soft rock · a shell'], [A('n05', -.1), Z('n06', .3), '04', 'Groundwater and silica'],
  [A('n07', -.1), Z('n08', .3), '05', 'Rind, then crystals'], [A('n09', -.1), Z('n10', .3), '06', 'Bands and colour'],
  [A('n11', -.1), Z('n11', .3), '07', 'The rock wears away'], [A('n12', -.1), F('n12', .33), '08', 'Grape and geode · life size'],
  [F('n12', .36), Z('n12', .4), '09', 'Pulpí geode, Spain · to scale']]
  .map(([a, b, n, h]) => ({ a, b, d: div('fig', `<b>Fig. ${n}</b>&nbsp;&nbsp;${h}`) }));
const onRing = (G, a, u, z = 0) => { const d = V3(Math.cos(deg(a)), Math.sin(deg(a)), 0), r = G.rIn(d) + u * (G.rOut(d) - G.rIn(d)); return G.g.localToWorld(V3(d.x * r, d.y * r, z)); };
const LAB = [
  { id: 'hole', plate: 1, i: '01', name: 'Empty hole', sub: 'inside a rock', on: F('n02', .45), out: Z('n02', .1), at: () => onRing(GC, -35, 1, -.2), pin: [1000, 1180] },
  { id: 'bubble', i: '01', name: 'Gas bubble', sub: 'trapped under the crust', on: F('n03', .66), out: Z('n03'), at: () => cav.localToWorld(V3(.32, .3, 0)), pin: [560, 470] },
  { id: 'shell', plate: 1, i: '01', name: 'Shell', sub: 'rots away, leaves a hole', on: F('n04', .25), out: Z('n04'), at: () => sed.localToWorld(V3(.12, -.05, -.05)), pin: [1000, 1180] },
  { id: 'water', i: '01', name: 'Groundwater', sub: 'carries dissolved silica', on: F('n05', .35), out: Z('n05', .1), at: () => cav.localToWorld(CRK[0].getPointAt(.4)), pin: [560, 470] },
  { id: 'si', plate: 1, i: '01', name: 'Silicon', on: F('n06', .42), out: Z('n06'), at: () => mol.localToWorld(V3(0, 0, 0)), pin: [1000, 1180] },
  { id: 'o', i: '02', name: 'Oxygen', sub: '× 2', on: F('n06', .62), out: Z('n06'), at: () => mol.localToWorld(OX[1].position.clone()), pin: [560, 470] },
  { id: 'rind', i: '01', name: 'Chalcedony', sub: 'a hard rind of quartz', on: F('n07', .72), out: Z('n07', .2), at: () => onRing(GC, 200, .6), pin: [560, 470] },
  { id: 'quartz', plate: 1, i: '02', name: 'Quartz crystals', sub: 'growing inward', on: F('n08', .55), out: Z('n08', .1), at: () => onRing(GC, -30, .12, .002), pin: [1000, 1180] },
  { id: 'band', i: '01', name: 'One band', sub: 'one flow of water', on: F('n09', .7), out: Z('n09'), at: () => onRing(GC, 160, .52), pin: [560, 470] },
  { id: 'amethyst', plate: 1, i: '02', name: 'Amethyst', sub: 'purple quartz', on: F('n10', .78), out: Z('n10'), at: () => onRing(GC, -40, .1, .002), pin: [1000, 1180] },
  { id: 'small', i: '01', name: 'Geode', sub: 'under 1 cm', on: F('n12', .12), out: F('n12', .3), at: () => GS.g.localToWorld(V3(0, 0, 0)), pin: [560, 470] },
  { id: 'gypsum', plate: 1, i: '01', name: 'Gypsum crystal', sub: 'up to 2 m long', on: F('n12', .55), out: Z('n12'), at: () => GYP[0].localToWorld(V3(0, 1.5, 0)), pin: [1000, 1180] },
  { id: 'person', i: '02', name: 'A person', sub: '1.75 m', on: F('n12', .72), out: Z('n12'), at: () => man.localToWorld(V3(0, 1.62, 0)), pin: [560, 470] },
].map(l => {
  const box = div('lab r' + (l.plate ? ' p' : ''), `<span class="i">${l.i}</span><div class="n">${l.name}</div>${l.sub ? `<div class="s">${l.sub}</div>` : ''}`);
  const NS = 'http://www.w3.org/2000/svg', ln = document.createElementNS(NS, 'line'), c1 = document.createElementNS(NS, 'circle'), c2 = document.createElementNS(NS, 'circle');
  ln.setAttribute('stroke', 'rgba(241,239,233,.72)'); ln.setAttribute('stroke-width', '1.6');
  c1.setAttribute('r', 5); c1.setAttribute('fill', '#f1efe9'); c2.setAttribute('fill', 'none'); c2.setAttribute('stroke', STAIN); c2.setAttribute('stroke-width', '1.8');
  svg.append(ln, c1, c2); return { ...l, box, ln, c1, c2 };
});
const TAGS = [{ h: 'lava rock: <b>basalt</b>', on: F('n03', .3), out: Z('n03', .1) }, { h: 'silica = <b>SiO₂</b>', on: F('n06', .75), out: Z('n06', .2) },
  { h: 'from the walls <b>inward</b>', on: F('n08', .35), out: Z('n08', .2) }, { h: '<b>iron</b> + natural radiation', on: F('n10', .3), out: Z('n10', .2) },
  { h: 'the tough rind <b>stays</b>', on: F('n11', .5), out: Z('n11', .2) }, { h: 'crystals up to <b>2 m</b>', on: F('n12', .5), out: Z('n12', .2) }]
  .map(g => ({ ...g, d: div('chip', g.h, { left: 'auto', right: '80px', top: '268px' }) }));
const capEl = div('cap', '');
const cover = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '1920px', background: '#0B0C0E', opacity: 0 });
function overlay(t) {
  const hk = 1 - ss(seg(t, Z('n01', -.45), Z('n01', -.1))); hookEl.style.opacity = hk; scrim.style.opacity = hk;
  for (const k of KICKS) k.d.style.opacity = ss(seg(t, k.a + .1, k.a + .5)) * (1 - ss(seg(t, k.b - .4, k.b)));
  for (const l of LAB) {
    const vis = t >= l.on && t < l.out + .35;
    if (!vis) { l.box.style.opacity = 0; for (const el of [l.ln, l.c1, l.c2]) el.setAttribute('opacity', 0); continue; }
    const [ax, ay] = proj(l.at()), grow = eo(seg(t, l.on, l.on + .38)), txt = ss(seg(t, l.on + .18, l.on + .5)), gone = 1 - ss(seg(t, l.out, l.out + .35)), [px, py] = l.pin;
    l.box.style.right = (W - px) + 'px'; l.box.style.top = (py + 10 * (1 - txt)) + 'px'; l.box.style.opacity = txt * gone;
    const r = l.box.getBoundingClientRect(), ex = clamp(ax, r.left - 16, r.right + 16), ey = clamp(ay, r.top - 12, r.bottom + 12);
    l.ln.setAttribute('x1', ax); l.ln.setAttribute('y1', ay); l.ln.setAttribute('x2', ax + (ex - ax) * grow); l.ln.setAttribute('y2', ay + (ey - ay) * grow);
    l.c1.setAttribute('cx', ax); l.c1.setAttribute('cy', ay); l.c2.setAttribute('cx', ax); l.c2.setAttribute('cy', ay); l.c2.setAttribute('r', 5 + 6.5 * grow);
    for (const el of [l.ln, l.c1, l.c2]) el.setAttribute('opacity', gone);
  }
  for (const g of TAGS) g.d.style.opacity = ss(seg(t, g.on, g.on + .3)) * (1 - ss(seg(t, g.out, g.out + .3)));
  const c = CAPS.find(c => t >= c.t0 && t < c.t1 && c.t0 < EDIT);
  if (c) capEl.innerHTML = `<span>${c.html}</span>`;
  capEl.style.opacity = c ? ss(seg(t, c.t0, c.t0 + .1)) * (1 - ss(seg(t, c.t1 - .1, c.t1))) : 0;
  cover.style.opacity = ss(seg(t, EDIT - .32, EDIT - .04));          // dip to the stage colour before the end card
}

function frame(t) {
  state(t); camAt(t);
  for (const k in SCN) SCN[k].visible = Math.abs(camera.position.y - SCN[k].position.y) < 6;     // draw only the scene the camera is at
  scene.updateMatrixWorld(true); post.composer.render(); overlay(t);
}
const S0 = +(Q.get('s0') || 0), S1 = +(Q.get('s1') || EDIT);          // ?s0=&s1= renders a slice of the film
window.DUR = S1 - S0;
window.render = u => frame(S0 + u);

// ───────── sound and cue events, on the film's clock (read by mix_006.py) ─────────
{
  const ev2 = [], at2 = (t, type, o = {}) => ev2.push({ t: +t.toFixed(3), type, ...o }), rnd = (t, k) => h3(t, k, 1);
  at2(.2, 'bed', { t1: Z('n01', .3), lo: 2500, hi: 8000, v: .015 });                                                     // a quiet room
  for (const id of ['n02', 'n03', 'n04', 'n05', 'n06', 'n07', 'n09', 'n11', 'n12', 'n13']) at2(A(id, -.55), 'whoosh', { d: 1.0, v: .6 });   // the camera moves on
  at2(F('n12', .34) - .3, 'whoosh', { d: 1.0, v: .55 });
  at2(A('n02', 0), 'bed', { t1: Z('n02', .2), lo: 80, hi: 400, v: .02, mod: .2 });                                       // deep in rock
  at2(HEAT0, 'bed', { t1: Z('n03', .4), lo: 40, hi: 300, v: .05, mod: .8 });                                                // molten rock
  BUB.forEach((b, i) => at2(F('n03', b.main ? .1 : b.d0 + .05), 'plop', { v: b.main ? .8 : .35 + .1 * (i % 3), pan: b.x * .4 }));   // gas bubbles
  at2(BUBUP, 'land', { v: .5 });                                                                                             // the crust closes over the bubble
  at2(F('n04', .55), 'crack', { v: .35, pan: .3 }); at2(F('n04', .7), 'crack', { v: .25, pan: .2 });                       // the shell breaks down
  at2(WAT0 + .2, 'pour', { t1: Z('n06', -.5) });                                                                           // water seeps in
  at2(F('n06', .42), 'label', { id: 'si' });
  at2(FILL0, 'bed', { t1: FILL1 + .3, lo: 300, hi: 1200, v: .02 });                                                       // the rind lines the walls
  for (let i = 0; i < 16; i++) { const tt = GROW0 + (GROW1 - GROW0) * (i / 15) * .9 + .05 * rnd(i, 1); at2(tt, 'tick', { v: .16 + .12 * rnd(i, 2), pan: (rnd(i, 3) - .5) * .8 }); }   // crystals lock on
  for (let i = 0; i < 5; i++) at2(BAND0 + i * (BAND1 - BAND0) / 4, 'ding', {});                                              // one band after another
  at2(PUR0, 'hum', { t1: Z('n10', .4), f: 220, v: .03, harm: [1, .5, .3] });                                              // the colour comes
  at2(ERO0, 'bed', { t1: ERO1 + .4, lo: 200, hi: 1800, v: .04, mod: .5 });                                                // wind and rain wear the rock
  for (let i = 0; i < 12; i++) at2(ERO0 + (ERO1 - ERO0) * (i + rnd(i, 4)) / 12 + .3, 'roll', { v: .3 + .2 * rnd(i, 5), pan: (rnd(i, 6) - .5) });   // chips fall
  at2(F('n12', .4), 'beat', { v: .5 });
  at2(A('n13', 0), 'bed', { t1: EDIT - .3, lo: 2500, hi: 8000, v: .015 });
  for (const l of LAB) if (l.id !== 'si') at2(l.on, 'label', { id: l.id });
  for (const c of CUES) ev2.push({ t: c.t0, type: 'sub', t1: c.t1, text: c.text });
  window.EV = ev2.sort((a, b) => a.t - b.t);
}
Promise.all(['600 100px "Newsreader"', '280 34px "Newsreader"', 'italic 500 100px "Newsreader"', '580 54px "Newsreader"', '600 50px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f))).then(() => { frame(S0); window.READY = true; });
