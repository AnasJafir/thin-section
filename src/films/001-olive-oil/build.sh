#!/bin/sh
# Thin Section No. 001 — Where does an olive keep its oil? (1080×1920, English narration by George)
# v1.0 was 54 s. v1.1 is 59 s: the crusher passage is re-timed (film.js: A, B, DELTA) and one line is added (n04b, placed in voice/narration.wav
# with the same chain as the others: highpass 70 Hz, acompressor -22 dB 3:1 makeup 4, gain 0.843, ceiling 0.841).
# v1.1 as delivered reuses the v1.0 picture: out/film.mp4 below is the v1.0 render (47.5 s); only the slice s0=13.333333333, s1=22.5 was rendered again
# (out/seg_v11.mp4, same --q plus s0 and s1) and the end card with the handle (out/endcard_v11.mp4). assemble.sh joins them.
# From scratch, the two video lines below render the whole v1.1 film in one piece: then pass film.mp4 and endcard.mp4 alone to assemble.sh.
#   LIB=<Lemo-Opuscar library> sh build.sh     (needs the hdri, the VCSL + VSCO 2 CE sample packs and the voice deps; software GL: LEMO_ANGLE=swiftshader)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIB=${LIB:-$HOME/lemo-opuscar}; export LIB; PY="$LIB/.venv/bin/python"; SIZE=1080x1920
cd "$LIB"
"$PY" core/tts/tts.py "$HERE/voice/lines.json" "$HERE/voice/wav"            # then voice/narration.wav is assembled from voice/cues.json (see the pilot notes)
node core/render/events.mjs "$HERE" --size $SIZE
node core/render/video.mjs "$HERE" --fps 24 --workers "${WORKERS:-2}" --size $SIZE --q 'pr=1.25&ss=1.25' --out "$HERE/out/film.mp4"
node core/render/video.mjs "$HERE/endcard" --fps 24 --workers "${WORKERS:-2}" --size $SIZE --q 'pr=1.5&ss=1.5' --out "$HERE/out/endcard.mp4"
"$PY" "$HERE/mix_en.py"
sh "$HERE/assemble.sh"
