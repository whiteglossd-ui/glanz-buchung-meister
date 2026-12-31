#!/usr/bin/env bash
# Die drei freigegebenen, stummen Originale bleiben auch für die Galerie erhalten.
set -euo pipefail
cd "$(dirname "$0")/.."
dest=public/videos
mkdir -p "$dest"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
sources=(customer-beading customer-interior customer-exterior)
inputs=()
filters=""
frames=()
for i in "${!sources[@]}"; do
  src="public/media/${sources[i]}.mp4"
  inputs+=(-i "$src")
  [[ -z $(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$src") ]] ||
    { echo "Neue Tonspur in $src. Bitte vor dem Schnitt prüfen." >&2; exit 1; }
  frames+=("$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$src")")
  [[ $(ffprobe -v error -select_streams v:0 -show_entries stream=avg_frame_rate -of csv=p=0 "$src") == 30/1 ]]
  filters+="[$i:v]scale=720:1280:force_original_aspect_ratio=increase:flags=lanczos,crop=720:1280,setsar=1,setpts=PTS-STARTPTS,fps=30,format=yuv444p[v$i];"
done
# Zehn Bilder Überlappung pro Schnitt. Nur den Höhenüberstand von 480×854 entfernen.
seconds() { LC_ALL=C awk -v frames="$1" 'BEGIN { printf "%.6f",frames/30 }'; }
fade=10
offset1=$(seconds "$((frames[0]-fade))")
offset2=$(seconds "$((frames[0]+frames[1]-2*fade))")
filters+="[v0][v1]xfade=transition=fade:duration=$(seconds "$fade"):offset=$offset1[mix];"
filters+="[mix][v2]xfade=transition=fade:duration=$(seconds "$fade"):offset=$offset2,format=yuv420p[out]"
ffmpeg -hide_banner -loglevel warning -y "${inputs[@]}" -filter_complex_threads 2 -filter_complex "$filters" \
  -map '[out]' -an -map_metadata -1 -c:v libx264 -preset slow -crf 21 -maxrate 2200k -bufsize 2700k -g 60 -pix_fmt yuv420p \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart "$work/film.mp4"
[[ $(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$work/film.mp4") == "$((frames[0]+frames[1]+frames[2]-2*fade))" ]]
ffmpeg -hide_banner -loglevel error -y -i "$work/film.mp4" -frames:v 1 -c:v libwebp -quality 92 -compression_level 6 "$work/poster.webp"
mv "$work/film.mp4" "$dest/white-gloss-showcase.mp4"
mv "$work/poster.webp" "$dest/white-gloss-showcase.webp"
