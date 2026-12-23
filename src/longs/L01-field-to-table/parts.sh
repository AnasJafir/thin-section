#!/bin/sh
# Field to table: render part P of the plan (plan.json, made by links/make_narration.py) into OUT. Called by film.yml in the library folder.
#   sh parts.sh <P> <OUT>          (needs GITHUB_WORKSPACE, LEMO_ANGLE; WORKERS defaults to 1)
set -e
F=$(cd "$(dirname "$0")" && pwd)
set -- "$1" "$2" $(python3 -c "import json,sys; p=json.load(open(sys.argv[1]))['parts'][int(sys.argv[2])]; print(p['name'], p['m'], p['seg'], p['start'], p['end'])" "$F/links/plan.json" "$1")
echo "part $1: $3 ($4, $5) frames $6..$7"
node "$GITHUB_WORKSPACE/pipeline/render_range.mjs" "$F/page" "$2" --name "$3" --start "$6" --frames "$7" --fps 24 --workers "${WORKERS:-1}" --size 1920x1080 --q "m=$4&seg=$5&pr=1.25&ss=1.25"
