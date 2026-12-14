#!/bin/sh
# Thin Section No. 005 — How does plain carbon become a diamond? (1080×1920, about 73 s with the end card, English narration by George)
#   LIB=<Lemo-Opuscar library> sh build.sh     (software GL: LEMO_ANGLE=swiftshader)
# The picture is rendered in short pieces by render.sh, which can be run again after an interruption; assemble.sh joins them.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIB=${LIB:-$HOME/lemo-opuscar}; export LIB; PY="$LIB/.venv/bin/python"; SIZE=1080x1920
cd "$LIB"
"$PY" core/tts/tts.py "$HERE/voice/lines.json" "$HERE/voice/wav"
"$PY" "$HERE/voice_build.py" && (cd "$HERE" && python3 make_narration.py)          # voice/narration.wav, voice/cues.json, narration.js
node core/render/events.mjs "$HERE" --size $SIZE
sh "$HERE/render.sh"
"$PY" "$HERE/mix_005.py"
"$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/thin-section-005.en.srt"
sh "$HERE/assemble.sh"
