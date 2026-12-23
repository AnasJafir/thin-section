#!/bin/sh
# L02 · How a tooth is built: sound, subtitles and the final file. Called by film.yml (assemble job) in the library folder.
#   PY=<library python> sh ci_assemble.sh <slug>
set -e
L=$(cd "$(dirname "$0")" && pwd); SLUG=$1; export LIB
node core/render/events.mjs "$L" --size 1920x1080
"$PY" "$L/mix_L02.py" | tail -3
"$PY" core/render/srt.py "$L/out/cues.json" "$L/$(echo "$SLUG" | cut -d- -f1-3).en.srt"
cd "$L/out"
FR=$(python3 -c "import re; s=open('$L/narration.js').read(); print(round(float(re.search(r'TOTAL = ([0-9.]+)', s).group(1)) * 24))")
ls pieces/film_*_*.mp4 | grep -v '\.part\.' | sort | sed "s/.*/file '&'/" > film.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i film.txt -c copy film.mp4
N=$(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 film.mp4)
echo "frames $N of $FR"; [ "$N" = "$FR" ] || { for p in pieces/*.mp4; do echo "$p $(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$p")"; done; exit 1; }
J=$(ffmpeg -hide_banner -i mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
set -- $(echo "$J" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['input_i'], d['input_tp'], d['input_lra'], d['input_thresh'], d['target_offset'])")
ffmpeg -loglevel error -y -i mix.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$1:measured_TP=$2:measured_LRA=$3:measured_thresh=$4:offset=$5:linear=true,aresample=192000,alimiter=limit=0.82:attack=1:release=60:level=false,aresample=48000" -ar 48000 master.wav
DUR=$(python3 -c "print($FR / 24)")
ffmpeg -loglevel error -y -i film.mp4 -i master.wav -map 0:v -map 1:a -vf format=yuv420p -c:v libx264 -preset slow -crf 18 -r 24 -c:a aac -b:a 256k -t "$DUR" -movflags +faststart "$L/$SLUG.mp4"
mkdir -p diag; cp "$L/chapters.txt" diag/ 2>/dev/null || true
ls -la "$L/$SLUG.mp4"
