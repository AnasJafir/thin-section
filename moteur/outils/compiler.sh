#!/bin/sh
# Compile un film (g++ seul, aucune bibliothèque) : compiler.sh <dossier du film>   ->  <film>/construit/film
# À lancer après preparer.py, qui écrit construit/temps.h.
set -e
F=$(cd "$1" && pwd); M=$(cd "$(dirname "$0")/.." && pwd); H=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]+'/construit/film.json'))['habillage'])" "$F")
g++ -std=c++17 -O3 -march=x86-64-v3 -ffast-math -fno-finite-math-only -pthread -I"$F/construit" -I"$F" -I"$M/habillage/$H" -I"$M/coeur" -o "$F/construit/film" "$M/coeur/main.cpp"
