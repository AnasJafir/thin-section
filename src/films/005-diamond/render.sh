#!/bin/sh
# Thin Section No. 005: resumable picture render (the film, round(EDIT × 24) frames, then the end card, 168 frames).
# Finished pieces go to out/pieces/. After an interruption, run this again: it carries on where it stopped.
#   LIB=<Lemo-Opuscar library> sh render.sh     (software GL: LEMO_ANGLE=swiftshader)
HERE=$(cd "$(dirname "$0")" && pwd); LIB=${LIB:-$HOME/lemo-opuscar}; export LIB; TOOLS="$HERE/../../tools"
FR=$(sed -n 's/^export const EDIT = \([0-9.]*\),.*/\1/p' "$HERE/narration.js" | python3 -c "import sys; print(round(float(sys.stdin.read()) * 24))")
node "$TOOLS/render_resumable.mjs" "$HERE" "$HERE/out/pieces" --name film --frames "$FR" --fps 24 --workers "${WORKERS:-2}" --size 1080x1920 --q 'pr=1.25&ss=1.25' || exit 1
node "$TOOLS/render_resumable.mjs" "$HERE/endcard" "$HERE/out/pieces" --name end --frames 168 --fps 24 --workers "${WORKERS:-2}" --size 1080x1920 --q 'pr=1.5&ss=1.5' || exit 1
echo ALL_PIECES_DONE
