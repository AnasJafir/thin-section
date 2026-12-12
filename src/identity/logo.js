// Thin Section — logo sheets: ?f=5 avatar (1024×1024) · 6 lockup (1600×640) · 7 the four stains (1600×560). Screenshot at the matching --size.
import { STAINS, fontsReady } from './overlay.js';
const F = +new URLSearchParams(location.search).get('f');
const stage = document.getElementById('stage'); document.getElementById('ov').style.display = 'none';
document.body.style.cssText = 'margin:0;overflow:hidden;background:#0B0C0E'; document.documentElement.style.cssText = 'width:auto;height:auto';
Object.assign(stage.style, { position: 'absolute', left: 0, top: 0, width: 'auto', height: 'auto', overflow: 'visible' });
// the slide mark at any size; lit = the specimen glows
const slideV1 = (w, stain, lit = true, id = 's') => `<svg viewBox="0 0 660 260" width="${w}" height="${w * 260 / 660}" style="overflow:visible;display:block">
  <defs><radialGradient id="g${id}"><stop offset="0" stop-color="${stain}" stop-opacity=".5"/><stop offset=".5" stop-color="${stain}" stop-opacity=".14"/><stop offset="1" stop-color="${stain}" stop-opacity="0"/></radialGradient></defs>
  ${lit ? `<circle cx="244" cy="130" r="200" fill="url(#g${id})"/>` : ''}
  <rect x="10" y="20" width="640" height="220" rx="34" fill="rgba(241,239,233,.07)" stroke="#F1EFE9" stroke-width="19"/>
  <circle cx="244" cy="130" r="63" fill="${stain}"/>
  <ellipse cx="244" cy="130" rx="21" ry="33" fill="none" stroke="#0B0C0E" stroke-opacity=".78" stroke-width="9"/>
  <rect x="466" y="54" width="148" height="152" rx="14" fill="#F1EFE9"/>
  <rect x="488" y="84" width="74" height="13" rx="3" fill="#0B0C0E" fill-opacity=".8"/><rect x="488" y="112" width="104" height="9" rx="3" fill="#0B0C0E" fill-opacity=".45"/><rect x="488" y="133" width="88" height="9" rx="3" fill="#0B0C0E" fill-opacity=".45"/>
  <rect x="466" y="182" width="148" height="24" fill="${stain}" clip-path="inset(0 round 0 0 14px 14px)"/></svg>`;
// the slide mark at any size; lit = the specimen glows. v2: square-cornered glass, a full frosted end, a ring for the specimen, a cover slip — a slide, not a switch.
export const slide = (w, stain, lit = true, id = 's', detail = w >= 100) => `<svg viewBox="0 0 660 220" width="${w}" height="${w / 3}" style="overflow:visible;display:block">
  <defs><radialGradient id="g${id}"><stop offset="0" stop-color="${stain}" stop-opacity=".5"/><stop offset=".5" stop-color="${stain}" stop-opacity=".14"/><stop offset="1" stop-color="${stain}" stop-opacity="0"/></radialGradient></defs>
  ${lit ? `<circle cx="250" cy="110" r="210" fill="url(#g${id})"/>` : ''}
  <rect x="9" y="9" width="642" height="202" rx="12" fill="rgba(241,239,233,.07)" stroke="#F1EFE9" stroke-width="18"/>
  ${detail ? '<rect x="118" y="34" width="264" height="152" rx="5" fill="rgba(241,239,233,.05)" stroke="#F1EFE9" stroke-opacity=".5" stroke-width="5"/>' : ''}
  <path fill-rule="evenodd" fill="${stain}" d="M158 110a92 62 0 1 0 184 0a92 62 0 1 0 -184 0zM210 110a40 21 0 1 1 80 0a40 21 0 1 1 -80 0z"/>
  <rect x="470" y="17" width="173" height="186" fill="#F1EFE9"/>
  <rect x="470" y="17" width="28" height="186" fill="${stain}"/>
  ${detail ? '<rect x="522" y="58" width="72" height="15" rx="3" fill="#0B0C0E" fill-opacity=".8"/><rect x="522" y="96" width="96" height="10" rx="3" fill="#0B0C0E" fill-opacity=".42"/><rect x="522" y="122" width="80" height="10" rx="3" fill="#0B0C0E" fill-opacity=".42"/>' : ''}</svg>`;
const wm = px => `<span style="font-family:Newsreader,serif;font-size:${px}px;line-height:1;letter-spacing:-.02em;font-variation-settings:'opsz' 72;color:#F1EFE9;white-space:nowrap"><span style="font-weight:240;margin-right:.2em">Thin</span><span style="font-weight:640">Section</span></span>`;
await fontsReady(); await document.fonts.load('240 200px "Newsreader"'); await document.fonts.load('640 200px "Newsreader"');
if (F === 5) {
  stage.innerHTML = `<div style="width:1024px;height:1024px;background:radial-gradient(circle at 50% 46%,#202327 0,#111316 46%,#0B0C0E 78%);display:grid;place-items:center"><div style="transform:rotate(-27deg)">${slide(720, STAINS.field)}</div></div>`;
} else if (F === 6) {
  stage.innerHTML = `<div style="width:1600px;height:640px;background:#0B0C0E;display:flex;align-items:center;justify-content:center;gap:64px">${slide(300, STAINS.field)}${wm(190)}</div>`;
} else if (F === 9 || F === 10) {
  // page banners. 9: YouTube 2560×1440, everything inside the 1546×423 centre band that phones show. 10: Facebook cover 1640×720, inside the 1280×624 centre shared by desktop and mobile crops.
  const [W, H, sw, wp, tp, gap] = F === 9 ? [2560, 1440, 250, 160, 50, 40] : [1640, 720, 210, 134, 42, 32];
  const guide = new URLSearchParams(location.search).get('guide') ? (F === 9
    ? '<div style="position:absolute;left:507px;top:508px;width:1546px;height:423px;outline:2px dashed rgba(242,180,65,.7)"></div><div style="position:absolute;left:0;top:508px;width:2560px;height:423px;outline:2px dashed rgba(241,239,233,.35)"></div>'
    : '<div style="position:absolute;left:180px;top:48px;width:1280px;height:624px;outline:2px dashed rgba(242,180,65,.7)"></div>') : '';
  stage.innerHTML = `<div style="position:relative;width:${W}px;height:${H}px;background:radial-gradient(ellipse 46% 60% at 50% 50%,#1d2024 0,#121417 48%,#0B0C0E 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${gap}px">
    <div style="display:flex;align-items:center;gap:${Math.round(sw * .22)}px">${slide(sw, STAINS.field)}${wm(wp)}</div>
    <div style="font-family:Newsreader,serif;font-style:italic;font-weight:330;font-size:${tp}px;line-height:1;letter-spacing:-.005em;color:rgba(241,239,233,.72);font-variation-settings:'opsz' 36">The natural world, cut open.</div>${guide}</div>`;
  await document.fonts.load(`italic 330 ${tp}px "Newsreader"`);
} else if (F === 11) {
  // the introduction card, 1080×1350 (4:5): what the page is, its four series, the handle
  const names = { field: 'Field to table', body: 'The body', animal: 'Animals', earth: 'The Earth' };
  stage.innerHTML = `<div style="position:relative;width:1080px;height:1350px;background:radial-gradient(ellipse 70% 46% at 50% 30%,#1f2226 0,#131518 50%,#0B0C0E 100%);display:flex;flex-direction:column;align-items:center">
    <div style="margin-top:224px;display:flex;align-items:center;gap:42px">${slide(204, STAINS.field)}${wm(126)}</div>
    <div style="margin-top:40px;font-family:Newsreader,serif;font-style:italic;font-weight:330;font-size:48px;line-height:1;color:rgba(241,239,233,.78);font-variation-settings:'opsz' 36">The natural world, cut open.</div>
    <div style="margin-top:104px;width:820px;font:440 37px/1.42 'IBM Plex Sans',sans-serif;color:rgba(241,239,233,.9);text-align:center">Short 3D films that cut living things and the Earth open to show how they work.</div>
    <div style="margin-top:170px;display:grid;grid-template-columns:repeat(4,1fr);width:980px">${Object.entries(names).map(([k, n]) =>
      `<div style="display:flex;flex-direction:column;align-items:center;gap:26px">${slide(168, STAINS[k], true, 'i' + k)}<div style="font:560 33px/1.1 Newsreader,serif;color:#F1EFE9;letter-spacing:-.01em;white-space:nowrap">${n}</div></div>`).join('')}</div>
    <div style="position:absolute;left:0;right:0;bottom:184px;text-align:center;font:500 22px/1 'IBM Plex Mono',monospace;letter-spacing:.13em;color:rgba(241,239,233,.56)">A NEW FILM EVERY TWO DAYS&nbsp;&nbsp;·&nbsp;&nbsp;SOURCES IN EVERY CAPTION</div>
    <div style="position:absolute;left:0;right:0;bottom:112px;text-align:center;font:500 30px/1 'IBM Plex Mono',monospace;letter-spacing:.03em;color:#F1EFE9">@thinsectionfilms</div></div>`;
  await Promise.all(['italic 330 46px "Newsreader"', '440 35px "IBM Plex Sans"', '560 31px "Newsreader"', '500 22px "IBM Plex Mono"'].map(f => document.fonts.load(f)));
} else if (F === 8) {
  const row = (fn, label) => `<div style="display:flex;align-items:center;gap:44px;height:150px"><div style="width:150px;font:500 20px/1 'IBM Plex Mono',monospace;letter-spacing:.1em;color:rgba(241,239,233,.6)">${label}</div>` +
    [28, 44, 66, 120, 260].map((w, i) => fn(w, STAINS.field, false, label + i)).join('') +
    [44, 104].map((d, i) => `<div style="width:${d}px;height:${d}px;border-radius:50%;background:#16181b;display:grid;place-items:center;overflow:hidden;outline:1px solid rgba(241,239,233,.18)"><div style="transform:rotate(-27deg)">${fn(d * .72, STAINS.field, false, label + 'a' + i)}</div></div>`).join('') + '</div>';
  stage.innerHTML = `<div style="width:1320px;height:380px;background:#0B0C0E;padding:40px 50px;box-sizing:border-box">${row(slideV1, 'BEFORE')}${row(slide, 'AFTER')}</div>`;
} else {
  const names = { field: ['Field to table', 'Amber'], body: ['The body', 'Eosin'], animal: ['Animals', 'Teal'], earth: ['The Earth', 'Violet'] };
  stage.innerHTML = `<div style="width:1600px;height:560px;background:#0B0C0E;display:grid;grid-template-columns:repeat(4,1fr);align-items:center">${Object.entries(names).map(([k, [n, c]]) =>
    `<div style="display:flex;flex-direction:column;align-items:center;gap:34px">${slide(250, STAINS[k], true, k)}<div style="text-align:center"><div style="font:580 46px/1.1 Newsreader,serif;color:#F1EFE9;letter-spacing:-.012em">${n}</div><div style="font:500 21px/1 'IBM Plex Mono',monospace;letter-spacing:.1em;color:${STAINS[k]};margin-top:14px">${c.toUpperCase()} · ${STAINS[k]}</div></div></div>`).join('')}</div>`;
}
window.DUR = 1; window.render = () => {}; window.READY = true;
