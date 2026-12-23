"""Vidéo côte à côte : la carie v2 à gauche, le nouveau style à droite, une seule piste son. usage : cote.py v2.mp4 nouveau.mp4 sortie.mp4"""
import os, subprocess, sys
from PIL import Image
import text as T
old, new, out = sys.argv[1:]; W, H, w, h, y = 1636, 1540, 810, 1440, 100
im = Image.new('RGB', (W, H), (18, 20, 26))
for x, a, b in ((0, 'Carie v2', 'le style actuel'), (826, 'Nouveau style', 'un bloc au soleil')):
    n, p, q = T.small(a, 46, 760, T.WHITE); im.paste(n, (x + 24 - p, int(66 - q)), n); m, p2, q2 = T.small(b, 30, 520, (190, 200, 215)); im.paste(m, (x + 24 + n.width - 2 * p + 18 - p2, int(66 - q2)), m)
im.save('cote_fond.png')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-loop', '1', '-framerate', '24', '-i', 'cote_fond.png', '-i', old, '-i', new, '-filter_complex', f'[1:v]scale={w}:{h}:flags=lanczos[a];[2:v]scale={w}:{h}:flags=lanczos[b];[0:v][a]overlay=0:{y}[x];[x][b]overlay=826:{y}:shortest=1,format=yuv420p[v]', '-map', '[v]', '-map', '2:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-maxrate', '9M', '-bufsize', '18M', '-r', '24', '-c:a', 'copy', '-t', '67.29', '-movflags', '+faststart', out], check=True); os.remove('cote_fond.png')
