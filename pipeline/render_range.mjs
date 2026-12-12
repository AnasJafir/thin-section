// Copie de src/tools/render_resumable.mjs pour les serveurs GitHub (rendu logiciel lent) :
//   --start <image> : ne rend que les images start..frames (un extrait) ;
//   délai d'attente des captures porté à 20 min par image (30 s par défaut dans Playwright).
// Resumable picture render for a Lemo-Opuscar page.
//   LIB=<Lemo-Opuscar library> node render_resumable.mjs <page dir> <pieces dir> --name film --frames 1560
//        [--fps 24] [--workers 2] [--piece 30] [--size 1080x1920] [--q 'k=v&…']
// The film is rendered in short pieces (30 frames by default). Each finished piece is a file of its own,
// <name>_<first frame>_<end frame>.mp4, in <pieces dir>. Frames that a piece already covers are skipped,
// so after an interruption the same command carries on where the render stopped: at most one piece per
// worker is lost. The browsers stay open from one piece to the next, so a piece costs no start-up time.
// The page is opened without ?s0=&s1=, so frame f is window.render(f / fps) of the whole film.
import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process'; import { pathToFileURL } from 'url';

const LIB = process.env.LIB || path.join(process.env.HOME, 'lemo-opuscar');
const { openDemo, closeServer, requireDemo, takeSize, glLost, GL_LOST_HELP } = await import(pathToFileURL(path.join(LIB, 'core/render/page.mjs')).href);
const args = process.argv.slice(2), { w: W, h: H } = takeSize(args), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dir = args[0], outDir = path.resolve(args[1] || ''); requireDemo(dir);
const START = +opt('--start', 0), NAME = opt('--name', 'film'), TOTAL = +opt('--frames'), FPS = +opt('--fps', 24), WK = +opt('--workers', 2), PIECE = +opt('--piece', 30), Q = opt('--q', '');
if (!args[1] || !(TOTAL > 0) || !(FPS > 0) || !(PIECE > 0) || !(WK >= 1)) { console.error('usage: render_resumable.mjs <page dir> <pieces dir> --name film --frames N [--fps 24] [--workers 2] [--piece 30] [--size WxH] [--q …]'); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });

const pad = n => String(n).padStart(5, '0'), RE = new RegExp(`^${NAME}_(\\d+)_(\\d+)\\.mp4$`);
const covered = new Uint8Array(TOTAL);
for (const n of fs.readdirSync(outDir)) {
  if (n.startsWith(NAME + '_') && n.endsWith('.part.mp4')) { fs.rmSync(path.join(outDir, n), { force: true }); continue; }   // left by an interrupted run
  const m = n.match(RE); if (m) covered.fill(1, +m[1], Math.min(TOTAL, +m[2]));
}
const todo = [];
for (let a = START; a < TOTAL; a += PIECE) {
  const b = Math.min(TOTAL, a + PIECE);
  for (let s = a; s < b;) { while (s < b && covered[s]) s++; if (s >= b) break; let e = s; while (e < b && !covered[e]) e++; todo.push([s, e]); s = e; }
}
const left = todo.reduce((n, [a, b]) => n + b - a, 0), t0 = Date.now();
console.log(`${NAME}: ${TOTAL - START - left}/${TOTAL - START} frames already rendered, ${left} to go in ${todo.length} pieces`);
if (!left) process.exit(0);

let failed = null, doneFrames = 0;
await Promise.all([...Array(Math.min(WK, todo.length))].map(async (_, w) => {
  const { browser, page } = await openDemo(dir, { w: W, h: H, q: Q }); page.setDefaultTimeout(20 * 60 * 1000);
  while (todo.length && !failed) {
    const [a, b] = todo.shift(), part = `${NAME}_${pad(a)}_${pad(b)}.part.mp4`, fin = `${NAME}_${pad(a)}_${pad(b)}.mp4`;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', part], { cwd: outDir, stdio: ['pipe', 'inherit', 'inherit'] });
    let dead = null, done; const closed = new Promise(r => { done = r; }); ff.on('close', code => done(code));
    ff.on('error', e => { dead = e.message; done(-1); }); ff.stdin.on('error', () => { dead ??= 'ffmpeg closed its input early'; });
    try {
      for (let f = a; f < b && !dead && !failed; f++) {
        await page.evaluate(t => window.render(t), f / FPS);
        const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
        if (dead) break;
        if (!ff.stdin.write(buf)) await Promise.race([new Promise(r => ff.stdin.once('drain', r)), closed]);
      }
    } catch (e) { failed ??= `render stopped in frames ${a}–${b}: ${String(e.message || e).split('\n')[0]}`; }
    ff.stdin.end(); const code = await closed;
    const lost = failed ? null : await glLost(page).catch(() => 'page closed');
    if (lost) failed ??= `the WebGL context (${lost}) was lost during frames ${a}–${b}: ${GL_LOST_HELP}`;
    if (dead || code !== 0) failed ??= `ffmpeg failed for frames ${a}–${b}: ${dead || 'exit code ' + code}`;
    if (failed) { fs.rmSync(path.join(outDir, part), { force: true }); break; }
    fs.renameSync(path.join(outDir, part), path.join(outDir, fin)); doneFrames += b - a;
    const el = (Date.now() - t0) / 1000;
    console.log(`${fin}  ${doneFrames}/${left}  ${el.toFixed(0)}s  ${(el / doneFrames).toFixed(2)} s/frame  about ${(((left - doneFrames) * el / doneFrames) / 60).toFixed(0)} min left`);
  }
  await browser.close().catch(() => {});
}));
closeServer();
if (failed) { console.error(failed); process.exit(1); }
console.log(`${NAME}: done`);
process.exit(0);   // the page server can keep the process alive after the last frame
