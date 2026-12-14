#!/bin/sh
# master the mix to −14 LUFS, join the picture pieces (render.sh) and the end card, mux
set -e
HERE=$(cd "$(dirname "$0")" && pwd); cd "$HERE/out"
# the film's length comes from narration.js (EDIT, in seconds): frames = round(EDIT × 24), plus 168 for the 7 s end card
FR=$(sed -n 's/^export const EDIT = \([0-9.]*\),.*/\1/p' ../narration.js | python3 -c "import sys; print(round(float(sys.stdin.read()) * 24))"); DUR=$(python3 -c "print(round(($FR + 168) / 24, 4))")
J=$(ffmpeg -hide_banner -i mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
set -- $(echo "$J" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['input_i'], d['input_tp'], d['input_lra'], d['input_thresh'], d['target_offset'])")
ffmpeg -loglevel error -y -i mix.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$1:measured_TP=$2:measured_LRA=$3:measured_thresh=$4:offset=$5:linear=true,aresample=192000,alimiter=limit=0.82:attack=1:release=60:level=false,aresample=48000" -ar 48000 master.wav
ls pieces/film_*_*.mp4 | grep -v '\.part\.' | sort | sed "s/.*/file '&'/" > film.txt
ls pieces/end_*_*.mp4 | grep -v '\.part\.' | sort | sed "s/.*/file '&'/" > endcard.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i film.txt -c copy film.mp4
ffmpeg -loglevel error -y -f concat -safe 0 -i endcard.txt -c copy endcard.mp4
count() { ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$1"; }
[ "$(count film.mp4)" = "$FR" ] && [ "$(count endcard.mp4)" = 168 ] || { echo "frames missing: run render.sh again"; exit 1; }
ffmpeg -loglevel error -y -i film.mp4 -i endcard.mp4 -i master.wav -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -preset slow -crf 17 -r 24 -c:a aac -b:a 256k -t "$DUR" -movflags +faststart ../thin-section-005-diamond.mp4
