#!/bin/sh
# Extrait d'un film Thin Section : image à la qualité finale + son du film complet (mixé, masterisé comme assemble.sh) coupé au même endroit.
#   LIB=<lemo-opuscar> sh pipeline/excerpt.sh <dossier du film> <t0> <t1> <sortie.mp4>
# Le film doit contenir events.json, voice/narration.wav et un mix_*.py.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
FILM=$(cd "$1" && pwd); A=$2; B=$3; OUT=$4
PY="$LIB/.venv/bin/python"; WK=${WORKERS:-2}
mkdir -p "$FILM/out"
D=$(awk "BEGIN{print $B-$A}")
S=$(date +%s)
F0=$(awk "BEGIN{printf \"%d\", $A*24}"); F1=$(awk "BEGIN{printf \"%d\", $B*24}")
node "$HERE/render_range.mjs" "$FILM" "$FILM/out/pieces-$A-$B" --name x --start "$F0" --frames "$F1" --fps 24 --workers "$WK" --piece 24 --size 1080x1920 --q 'pr=1.25&ss=1.25'
ls "$FILM/out/pieces-$A-$B"/x_*_*.mp4 | grep -v '\.part\.' | sort | sed "s/.*/file '&'/" > "$FILM/out/pieces.txt"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$FILM/out/pieces.txt" -c copy "$FILM/out/excerpt-video.mp4"
echo "image: $(( $(date +%s) - S )) s pour $D s de film" | tee "$FILM/out/timing.txt"
S=$(date +%s)
"$PY" "$(ls "$FILM"/mix_*.py | head -1)"
cd "$FILM/out"
J=$(ffmpeg -hide_banner -i mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
set -- $(echo "$J" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['input_i'], d['input_tp'], d['input_lra'], d['input_thresh'], d['target_offset'])")
ffmpeg -loglevel error -y -i mix.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$1:measured_TP=$2:measured_LRA=$3:measured_thresh=$4:offset=$5:linear=true,aresample=192000,alimiter=limit=0.82:attack=1:release=60:level=false,aresample=48000" -ar 48000 master.wav
ffmpeg -loglevel error -y -ss "$A" -t "$D" -i master.wav excerpt.wav
ffmpeg -loglevel error -y -i excerpt-video.mp4 -i excerpt.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -r 24 -c:a aac -b:a 256k -t "$D" -movflags +faststart "$OUT"
echo "son + montage: $(( $(date +%s) - S )) s" | tee -a timing.txt
