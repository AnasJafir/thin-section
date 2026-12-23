"""Monte le film : images (tranches), grain adouci, textes, son, puis couverture et sous-titres dans <film>/construit/livrable/.
usage : monter.py <dossier du film> <dossier des tranches> [image de fin]
Tranches : fichiers i_<f0>_<f1>.mkv, rangés par run dans des sous-dossiers ; quand deux tranches couvrent la même image, le dossier au nom le plus grand (le run le plus récent) gagne.
Son : construit/mix.wav (mixage) ramené à −14 LUFS ; ou, si film.json a « son_fini », ce fichier copié tel quel."""
import glob, json, os, re, shutil, subprocess, sys
F, SEG = os.path.abspath(sys.argv[1]), sys.argv[2]; D = f'{F}/construit'; J = json.load(open(f'{D}/film.json')); M = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W, H = J['format_px']; FPS = J['fps']; N = int(sys.argv[3]) if len(sys.argv) > 3 else J['images']; L = f'{D}/livrable'; shutil.rmtree(L, ignore_errors=True); os.makedirs(L)
src = [None] * J['images']
for p in sorted(glob.glob(f'{SEG}/**/i_*_*.mkv', recursive=True), key=lambda p: (int(re.sub(r'\D', '', os.path.relpath(os.path.dirname(p), SEG)) or 0), p)):
    a, b = map(int, re.search(r'i_(\d+)_(\d+)\.mkv$', p).groups()); n = int(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', p], capture_output=True, text=True, check=True).stdout.strip().strip(',') or 0)
    if n != b - a: print(f'tranche incomplète, ignorée : {p} ({n}/{b - a})'); continue
    for f in range(a, b): src[f] = (p, a)
trou = [f for f in range(N) if src[f] is None]
if trou: raise SystemExit(f'{len(trou)} images manquent (de {trou[0]} à {trou[-1]}) : relancer avec « images_de » pour ne calculer que celles-là')
# le son
def ff(*a, **k): return subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *a], check=True, **k)
if J.get('son_fini'): son, codec = os.path.join(F, J['son_fini']), ['-c:a', 'copy']
else:
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{D}/mix.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr; q = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
    ff('-i', f'{D}/mix.wav', '-af', f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={q['input_i']}:measured_TP={q['input_tp']}:measured_LRA={q['input_lra']}:measured_thresh={q['input_thresh']}:offset={q['target_offset']}:linear=true,aresample=192000,alimiter=limit=0.82:attack=1:release=60:level=false,aresample=48000", '-ar', '48000', f'{D}/master.wav'); son, codec = f'{D}/master.wav', ['-c:a', 'aac', '-b:a', '256k']
# les images : décodage -> grain adouci -> textes -> h264
vf = f'scale={W}:{H}:flags=lanczos,format=yuv444p'; g = J.get('grain', 'normal')      # « grain » : normal, fort (plans très agrandis) ou aucun
if g != 'aucun': a, b = ('0.05', '0.10') if g == 'normal' else ('0.08', '0.16'); vf += ',removegrain=4:4:4,atadenoise=' + ':'.join(f'{i}a={a}:{i}b={b}' for i in range(3)) + ':s=5'
raw = ['-f', 'rawvideo', '-pix_fmt', 'rgb24']; probe = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src[0][0]], capture_output=True, text=True, check=True).stdout.strip().strip(',').split(',')
mp4 = f"{L}/{J['slug']}.mp4"
A = subprocess.Popen(['ffmpeg', '-loglevel', 'error', *raw, '-s', 'x'.join(probe), '-r', str(FPS), '-i', '-', '-vf', vf, *raw, '-'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
B = subprocess.Popen([sys.executable, f"{M}/habillage/{J['habillage']}/textes.py", 'film', D, '0'], stdin=A.stdout, stdout=subprocess.PIPE); A.stdout.close()
C = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', *raw, '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', son, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-maxrate', '12M', '-bufsize', '24M', '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', *codec, '-t', f'{N / FPS:.4f}', '-movflags', '+faststart', mp4], stdin=B.stdout); B.stdout.close()
f = 0
while f < N:
    p, a = src[f]; e = f
    while e < N and src[e] == (p, a): e += 1
    d = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', p, '-vf', f'select=between(n\\,{f - a}\\,{e - a - 1})', '-fps_mode', 'passthrough', *raw, '-'], stdout=subprocess.PIPE); shutil.copyfileobj(d.stdout, A.stdin, 1 << 22)
    if d.wait(): raise SystemExit(f'décodage raté : {p}')
    f = e
A.stdin.close()
if any([A.wait(), B.wait(), C.wait()]): raise SystemExit('montage raté')
n = int(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', mp4], capture_output=True, text=True, check=True).stdout.strip().strip(','))
if n != N: raise SystemExit(f'{n} images dans le film au lieu de {N}')
ff('-ss', str(J.get('couverture', 1.8)), '-i', mp4, '-frames:v', '1', '-q:v', '2', f"{L}/TS-{J['no']}-cover.jpg")
for s in glob.glob(f'{D}/*.srt'): shutil.copy(s, L)
print(f'{mp4} : {n} images, {os.path.getsize(mp4) / 1e6:.1f} Mo')
