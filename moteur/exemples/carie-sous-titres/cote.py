"""Vidéo côte à côte : la v2 actuelle à gauche, la v2 aux nouveaux sous-titres à droite. usage : cote.py actuelle.mp4 nouvelle.mp4 sortie.mp4"""
import os, subprocess, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../habillage/thin-section-couleurs')); import textes as T
a, b, out = sys.argv[1:]; im = Image.new('RGB', (1636, 1540), (24, 26, 32)); d = ImageDraw.Draw(im)
for x, t, u in ((24, 'Carie v2', 'actuelle'), (850, 'Carie v2', 'nouveaux sous-titres')): d.text((x, 66), t, font=T.gras(46), fill=(255, 255, 255), anchor='ls'); d.text((x + T.gras(46).getlength(t) + 18, 66), u, font=T.gras(30, 520), fill=(190, 200, 215), anchor='ls')
im.save('fond_cote.png'); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-loop', '1', '-framerate', '24', '-i', 'fond_cote.png', '-i', a, '-i', b, '-filter_complex', '[1:v]scale=810:1440:flags=lanczos[a];[2:v]scale=810:1440:flags=lanczos[b];[0:v][a]overlay=0:100[x];[x][b]overlay=826:100:shortest=1,format=yuv420p[v]', '-map', '[v]', '-map', '2:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '10M', '-bufsize', '20M', '-c:a', 'copy', '-t', '67.29', '-movflags', '+faststart', out], check=True); os.remove('fond_cote.png')
