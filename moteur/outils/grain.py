"""Mesure le grain qui bouge dans un film fini : ce qui change d'une image à l'autre et revient aussitôt. usage : grain.py film.mp4 [instants...]
Repères du 23 déc. : No.004 d'origine 0,8 ; carie v2 avant adoucissement 5,0 (plans très agrandis)."""
import subprocess, sys
import numpy as np
v = sys.argv[1]; d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v], capture_output=True, text=True).stdout); T = [float(x) for x in sys.argv[2:]] or [d * (i + .5) / 10 for i in range(10)]; w, h = 540, 960
for t in T:
    b = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', f'{t:.3f}', '-i', v, '-frames:v', '5', '-vf', f'crop=iw/2:ih/2,scale={w}:{h}:flags=neighbor,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout; x = np.frombuffer(b, np.uint8).reshape(-1, h, w).astype(float)
    if len(x) < 3: continue
    print(f'{t:6.1f} s  {np.mean([np.abs(x[i - 1] - 2 * x[i] + x[i + 1]).mean() for i in range(1, len(x) - 1)]):.2f}')
