#!/bin/sh
# master the mix to −14 LUFS, join the picture, mux.
# picture (v1.1): frames 0–319 of film.mp4 (the v1.0 render), seg_v11.mp4 (220 new frames: the crusher at its own pace), frames 420–1139 of film.mp4, then the end card
set -e
HERE=$(cd "$(dirname "$0")" && pwd); cd "$HERE/out"
J=$(ffmpeg -hide_banner -i mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
set -- $(echo "$J" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['input_i'], d['input_tp'], d['input_lra'], d['input_thresh'], d['target_offset'])")
ffmpeg -loglevel error -y -i mix.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$1:measured_TP=$2:measured_LRA=$3:measured_thresh=$4:offset=$5:linear=true,aresample=192000,alimiter=limit=0.82:attack=1:release=60:level=false,aresample=48000" -ar 48000 master.wav
ffmpeg -loglevel error -y -i film.mp4 -i seg_v11.mp4 -i endcard_v11.mp4 -i master.wav -filter_complex "[0:v]split[x][y];[x]trim=end_frame=320,setpts=PTS-STARTPTS[a];[y]trim=start_frame=420,setpts=PTS-STARTPTS[c];[a][1:v][c][2:v]concat=n=4:v=1:a=0,format=yuv420p[v]" -map "[v]" -map 3:a -c:v libx264 -preset slow -crf 17 -r 24 -c:a aac -b:a 256k -t 59 -movflags +faststart ../thin-section-001-olive-oil.mp4
