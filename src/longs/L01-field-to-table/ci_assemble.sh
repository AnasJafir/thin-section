#!/bin/sh
# Field to table: sound, subtitles and the final file. Called by film.yml (assemble job) in the library folder.
#   PY=<library python> sh ci_assemble.sh <slug>
# 1. the three films' own mixes (their events and score, as published), cut at the end of each film
# 2. the links' sound (links/mix_links.py)  3. join, subtitles, chapters  4. picture in plan order, master to −14 LUFS, mux
set -e
L=$(cd "$(dirname "$0")" && pwd); SLUG=$1; W=$GITHUB_WORKSPACE; export LIB
for f in 001-olive-oil 002-chocolate 003-milk; do
  Fd="$W/src/films/$f"
  [ -f "$Fd/events.json" ] || node core/render/events.mjs "$Fd" --size 1080x1920
  "$PY" "$Fd"/mix_*.py | tail -2
done
"$PY" "$L/links/mix_links.py"
"$PY" "$L/tools/join_audio.py" "$W"
"$PY" core/render/srt.py "$L/out/cues.json" "$L/$(echo "$SLUG" | cut -d- -f1-3).en.srt"
cd "$L/out"
python3 - "$L/links/plan.json" <<'PYX'
import json, os, sys, subprocess
plan = json.load(open(sys.argv[1])); names = sorted(os.listdir('pieces'))
lst = open('film.txt', 'w')
for it in plan['items']:
    ps = sorted(n for n in names if n.startswith(f"s{it['n']}_") and n.endswith('.mp4') and '.part.' not in n)
    got = 0
    for n in ps:
        a, b = map(int, n[:-4].split('_')[1:3]); got += b - a; lst.write(f"file 'pieces/{n}'\n")
    assert got == it['frames'], f"{it['seg']}: {got} frames of {it['frames']}"
lst.close(); print('pieces ok:', plan['frames'], 'frames')
PYX
ffmpeg -loglevel error -y -f concat -safe 0 -i film.txt -c copy film.mp4
N=$(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 film.mp4)
FR=$(python3 -c "import json; print(json.load(open('$L/links/plan.json'))['frames'])"); [ "$N" = "$FR" ] || { echo "frames: $N of $FR"; exit 1; }
J=$(ffmpeg -hide_banner -i mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
set -- $(echo "$J" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['input_i'], d['input_tp'], d['input_lra'], d['input_thresh'], d['target_offset'])")
ffmpeg -loglevel error -y -i mix.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$1:measured_TP=$2:measured_LRA=$3:measured_thresh=$4:offset=$5:linear=true,aresample=192000,alimiter=limit=0.82:attack=1:release=60:level=false,aresample=48000" -ar 48000 master.wav
DUR=$(python3 -c "print($FR / 24)")
ffmpeg -loglevel error -y -i film.mp4 -i master.wav -map 0:v -map 1:a -vf format=yuv420p -c:v libx264 -preset slow -crf 18 -r 24 -c:a aac -b:a 256k -t "$DUR" -movflags +faststart "$L/$SLUG.mp4"
mkdir -p diag; cp chapters.txt diag/ 2>/dev/null || true
ls -la "$L/$SLUG.mp4"
