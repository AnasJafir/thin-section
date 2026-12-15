"""Thin Section L01 « Field to table »: build the 16:9 page from the three 9:16 films and their end cards.
One page (page/index.html) holds every part of the long film; ?m= picks the module:
  ch1 ch2 ch3                          the films No. 001, 002, 003, same scenes and timing, reframed for 1920×1080 (no end card)
  link_olive link_chocolate link_milk  the end-card slide of each film, held under the linking narration (?seg= picks the segment)
The film sources are read, never changed. Every substitution is counted, so a change in a film's code stops the build here.
usage:  python3 tools/widen.py            (run from anywhere; writes page/)"""
import pathlib, re, shutil

HERE = pathlib.Path(__file__).resolve().parent.parent
FILMS = HERE.parent.parent / 'films'
PAGE = HERE / 'page'
SRC = {1: '001-olive-oil', 2: '002-chocolate', 3: '003-milk'}
LINKS = {'olive': '001-olive-oil', 'chocolate': '002-chocolate', 'milk': '003-milk'}

def sub(s, old, new, n=None, regex=False, who=''):
    k = len(re.findall(old, s)) if regex else s.count(old)
    if (n is not None and k != n) or k == 0:
        raise SystemExit(f'{who}: expected {n if n is not None else "≥1"} × {old!r}, found {k}')
    return re.sub(old, new, s) if regex else s.replace(old, new)

# reframing, shared by the films and the slides (the 9:16 values stay in the code, these map them)
WIDE = r"""
// ── 16:9 version for the long film « Field to table » (written by tools/widen.py): same scenes, same clock, reframed ──
const WK = +(Q.get('wk') || 1.45);                   // vertical view = the 9:16 film's horizontal view × WK
const WF = f => 2 * Math.atan(Math.tan(f * Math.PI / 360) * (1080 / 1920) * WK) * 180 / Math.PI;
const _ws = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
let WT = 0;                                         // the film's clock, set by frame()
const WHX = +(Q.get('whx') || -380);                // while the question is on screen the subject sits right of centre
const WX = ox => ox * .45 + WHX * (1 - _ws(WT, 2.7, 3.7));
const WY = oy => oy * .3;
const WP = ([x, y]) => [Math.round(Math.min(1820, Math.max(440, 960 + (x - 540) * 2.1))), Math.round(Math.min(860, Math.max(170, 540 + (y - 880) * .6)))];
"""
LWIDE = r"""
// ── 16:9 slide for the links of « Field to table » (written by tools/widen.py) ──
const WK = +(Q.get('wk') || .95);                    // the slide fills more of the frame than the films' subjects
const WF = f => 2 * Math.atan(Math.tan(f * Math.PI / 360) * (1080 / 1920) * WK) * 180 / Math.PI;
const LX = +(Q.get('lx') || -430);                  // the slide sits right of centre, the words on the left
const WX = ox => ox + LX, WY = oy => oy * .3;
"""

def common(s, who):
    s = sub(s, 'const W = 1080, H = 1920', 'const W = 1920, H = 1080', 1, who=who)
    s = sub(s, 'c.width = 1080; c.height = 1920;', 'c.width = W; c.height = H;', 1, who=who)
    s = sub(s, 'createRadialGradient(540, 860, 80, 540, 960, 1500)', 'createRadialGradient(W / 2, H * .45, 80, W / 2, H / 2, 1500)', who=who)
    s = sub(s, 'g.fillRect(0, 0, 1080, 1920)', 'g.fillRect(0, 0, W, H)', 1, who=who)
    s = sub(s, 'camera.fov = fov;', 'camera.fov = WF(fov);', 1, who=who)
    s = sub(s, 'camera.setViewOffset(W, H, ox, oy, W, H)', 'camera.setViewOffset(W, H, WX(ox), WY(oy), W, H)', 1, who=who)
    s = sub(s, "width: '1080px', height: '1920px'", "width: '1920px', height: '1080px'", 1, who=who)
    return s

def film(n):
    d = FILMS / SRC[n]; s = (d / 'film.js').read_text(encoding='utf-8'); who = f'ch{n}'
    s = sub(s, "from './narration.js'", f"from './ch{n}_narration.js'", 1, who=who)
    if n == 1: s = sub(s, "from './timeline.js'", "from './ch1_timeline.js'", 1, who=who)
    s = common(s, who)
    s = sub(s, 'TAU = Math.PI * 2;', 'TAU = Math.PI * 2;' + WIDE + "for (const c of CAPS) c.html = c.html.replace(/<br\\s*\\/?>/g, ' ');   // a wide line needs no breaks\n", 1, who=who)
    if n == 1:
        s = sub(s, 'camera.fov = 26;', 'camera.fov = WF(26);', 1, who=who)
        s = sub(s, 'camera.setViewOffset(W, H, c.ox, c.oy, W, H)', 'camera.setViewOffset(W, H, WX(c.ox), WY(c.oy), W, H)', 1, who=who)
        s = sub(s, 'function frame(tau) { const t = T_OF(tau);', 'function frame(tau) { WT = tau; const t = T_OF(tau);', 1, who=who)
    else:
        s = sub(s, r'function frame\(t\) \{', 'function frame(t) { WT = t;', 1, regex=True, who=who)
    s = sub(s, r'\[px, py\] = l\.pin', '[px, py] = WP(l.pin)', 1, regex=True, who=who)
    if n == 1: s = sub(s, "pin: [430, 440] }", "pin: [330, 440] }", 1, who=who)  # Skin label clear of the olive
    if n == 3: s = sub(s, 'aper: 35,', 'aper: 9,', 2, who=who)        # grass and glass both sharp (No. 003 was soft there; CoC = aper × (1/focus − 1/z))
    if n == 3: s = sub(s, 'glass.material.depthWrite = false;', 'glass.material.depthWrite = true;', 1, who=who)  # the glass in the depth pass, so DOF keeps it as sharp as the milk
    if n == 2: s = sub(s, 'aper: 110,', 'aper: 40,', 1, who=who)       # the pod sharp too
    s = sub(s, "width: '1080px', height: '460px', background: 'linear-gradient(rgba(11,12,14,.8), rgba(11,12,14,.62) 300px, rgba(11,12,14,0))'",
            "width: '1920px', height: '250px', background: 'linear-gradient(rgba(11,12,14,.74), rgba(11,12,14,.5) 140px, rgba(11,12,14,0))'", 1, who=who)
    s = sub(s, "width: '1080px', height: '820px', background: 'linear-gradient(rgba(11,12,14,.62), rgba(11,12,14,.38) 62%, rgba(11,12,14,0))'",
            "width: '1300px', height: '1080px', background: 'linear-gradient(90deg, rgba(11,12,14,.68), rgba(11,12,14,.42) 58%, rgba(11,12,14,0))'", 1, who=who)
    s = sub(s, "{ left: 'auto', right: '80px', top: '268px' }", "{ left: 'auto', right: '96px', top: '58px' }", 1, who=who)
    s = sub(s, f'<span class="no">No. 00{n}</span>', f'<span class="no">Field to table · {n}/3</span>', 1, who=who)
    left = [m.start() for m in re.finditer(r'\b(1080|1920)\b', s)]
    for i in left:                                   # what is left must be the WIDE block's own ratio, or the toolkit's unused helpers
        line = s[s.rfind('\n', 0, i) + 1:s.find('\n', i)]
        if '1080 / 1920' not in line and 'const W = 1920, H = 1080' not in line: raise SystemExit(f'{who}: size left in: {line.strip()[:120]}')
    (PAGE / f'ch{n}.js').write_text(s, encoding='utf-8')
    shutil.copy(d / 'narration.js', PAGE / f'ch{n}_narration.js')
    if n == 1: shutil.copy(d / 'timeline.js', PAGE / 'ch1_timeline.js')

def link(name):
    d = FILMS / LINKS[name] / 'endcard'; s = (d / 'frames.js').read_text(encoding='utf-8'); who = f'link_{name}'
    s = common(s, who)
    s = sub(s, 'TAU = Math.PI * 2;', 'TAU = Math.PI * 2;' + LWIDE, 1, who=who)
    s = sub(s, "import { div, WM, STAIN, fontsReady } from './overlay.js';", "import { div, WM, STAIN, fontsReady, linkLayer } from './overlay.js';", 1, who=who)
    s = sub(s, "import { CAPS, EDIT, END } from './narration.js';",
            "import { SEGS } from './links.js';\nconst SEG = SEGS[Q.get('seg') || 'intro'], END = SEG.len, EDIT = 0, CAPS = SEG.caps;", 1, who=who)
    s = sub(s, r"  const end = div\('end'.*\n", "  const LK = linkLayer(SEG);\n", 1, regex=True, who=who)
    s = sub(s, "const capEl = div('cap', '', { bottom: 'auto', top: '262px' });", "const capEl = div('cap', '');", 1, who=who)
    s = sub(s, "cover.style.opacity = 1 - ss(seg(u, 0, .45));", "cover.style.opacity = Math.max(1 - ss(seg(u, 0, .45)), ss(seg(u, END - .42, END - .04)));", 1, who=who)
    s = sub(s, r"    end\.style\.opacity = .*\n", "    LK(u);\n", 1, regex=True, who=who)
    for m in re.finditer(r'\b(1080|1920)\b', s):
        line = s[s.rfind('\n', 0, m.start()) + 1:s.find('\n', m.start())]
        if '1080 / 1920' not in line and 'const W = 1920, H = 1080' not in line: raise SystemExit(f'{who}: size left in: {line.strip()[:120]}')
    (PAGE / f'link_{name}.js').write_text(s, encoding='utf-8')

INDEX = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Thin Section · Field to table (16:9)</title>
<link rel="stylesheet" href="brand.css">
<style>
  html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#0B0C0E}
  #stage,#ov{position:absolute;left:0;top:0;width:1920px;height:1080px}
  #stage canvas{display:block;width:1920px!important;height:1080px!important}
</style>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
</head><body><div id="stage"></div><div id="ov" class="ts-ov"><svg id="lines" width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible"></svg></div>
<script type="module">
  const m = new URLSearchParams(location.search).get('m') || 'ch1';     // ch1 ch2 ch3 link_olive link_chocolate link_milk
  if (!/^(ch[123]|link_(olive|chocolate|milk))$/.test(m)) throw new Error('unknown part ' + m);
  import('./' + m + '.js');
</script></body></html>
"""

def main():
    PAGE.mkdir(exist_ok=True)
    for n in SRC: film(n)
    for k in LINKS: link(k)
    (PAGE / 'index.html').write_text(INDEX, encoding='utf-8')
    css = (FILMS / '001-olive-oil' / 'brand.css').read_text(encoding='utf-8')
    (PAGE / 'brand.css').write_text(css + '\n' + (HERE / 'tools' / 'wide.css').read_text(encoding='utf-8'), encoding='utf-8')
    if not (PAGE / 'fonts').exists(): shutil.copytree(FILMS / '001-olive-oil' / 'fonts', PAGE / 'fonts')
    ov = (FILMS / '001-olive-oil' / 'endcard' / 'overlay.js').read_text(encoding='utf-8')
    ov = sub(ov, 'W = 1080;', 'W = 1920;', 1, who='overlay')
    ov += '\n' + (HERE / 'tools' / 'link_layer.js').read_text(encoding='utf-8')
    (PAGE / 'overlay.js').write_text(ov, encoding='utf-8')
    print('page written:', sorted(p.name for p in PAGE.iterdir()))

main()
