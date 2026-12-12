#!/bin/sh
# Petits fichiers de contrôle d'un rendu (lisibles depuis le repo, sans télécharger la vidéo) :
# planche de 6 images, spectrogramme du son, mesures de volume et recherche de clics / coupures.
#   sh pipeline/diag.sh <video.mp4> <dossier de sortie>
set -e
V=$1; O=$2; mkdir -p "$O"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
ffmpeg -loglevel error -y -i "$V" -vf "fps=6/$D,scale=270:480,tile=3x2" -frames:v 1 -q:v 4 "$O/planche.jpg"
ffmpeg -loglevel error -y -i "$V" -lavfi "showspectrumpic=s=1200x400:legend=1" "$O/spectre.png"
ffmpeg -hide_banner -i "$V" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' > "$O/volume.txt"
ffmpeg -loglevel error -y -i "$V" -vn -ac 1 -ar 48000 "$O/a.wav"
"${PY:-$LIB/.venv/bin/python}" "$(dirname "$0")/audio_check.py" "$O/a.wav" > "$O/son.txt"; rm -f "$O/a.wav"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate:format=duration -of default=nw=1 "$V" > "$O/fichier.txt"
