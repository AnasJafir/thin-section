#!/bin/sh
# L02 · How a tooth is built: render part P (frames P×210 … P×210+210 of the whole film, end card included) into OUT. Called by film.yml in the library folder.
#   sh parts.sh <P> <OUT>          (needs GITHUB_WORKSPACE, LEMO_ANGLE; WORKERS defaults to 1). P = "end" renders nothing (the end card is in the film).
set -e
F=$(cd "$(dirname "$0")" && pwd)
[ "$1" = end ] && exit 0
FR=$(python3 -c "import re; s=open('$F/narration.js').read(); print(round(float(re.search(r'TOTAL = ([0-9.]+)', s).group(1)) * 24))")
A=$(( $1 * 210 )); B=$(( ($1 + 1) * 210 )); [ $B -gt $FR ] && B=$FR
[ $A -lt $FR ] || exit 0
echo "part $1: frames $A..$B of $FR"
node "$GITHUB_WORKSPACE/pipeline/render_range.mjs" "$F" "$2" --name film --start $A --frames $B --fps 24 --workers "${WORKERS:-1}" --size 1920x1080 --q 'pr=1.25&ss=1.25'
