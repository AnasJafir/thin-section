"""Vidéo côte à côte : l'ancienne à gauche, la nouvelle à droite, une seule piste son. usage : cote.py ancien.mp4 nouveau.mp4 sortie.mp4"""
import os, subprocess, sys
from PIL import Image, ImageDraw
import text as T
old, new, out = sys.argv[1:]; W, H, w, h, y = 1636, 1540, 810, 1440, 100
im = Image.new('RGB', (W, H), T.STAGE); t = T.T(W, 100); f, g = T.font('serif', 44, 600, 60), T.font('mono', 23)
for x, a, b in ((0, 'Avant', 'No. 004 publié · lemo-opuscar'), (826, 'Après', 'refait de zéro, sans skill')): e = t.text(x + 24, 64, [(a, f, -.4, T.GLASS, 1)]); t.text(e + 20, 63, [(b, g, 0, T.STAIN, 1)])
l = t.done(); im.paste(l, (0, 0), l); im.save('cote_fond.png')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-loop', '1', '-framerate', '24', '-i', 'cote_fond.png', '-i', old, '-i', new, '-filter_complex', f'[1:v]scale={w}:{h}:flags=lanczos[a];[2:v]scale={w}:{h}:flags=lanczos[b];[0:v][a]overlay=0:{y}[x];[x][b]overlay=826:{y}:shortest=1,format=yuv420p[v]', '-map', '[v]', '-map', '2:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-maxrate', '9M', '-bufsize', '18M', '-r', '24', '-c:a', 'copy', '-t', '67.29', '-movflags', '+faststart', out], check=True); os.remove('cote_fond.png')
