#!/usr/bin/env bash
# Kurze, ruhige Studiofahrt für den Startseiten-Hintergrund (Inhaberauftrag 15.12.2026).
# Quelle: die freigegebenen Klassik-Filme im Repo (Heck, Seite, Tür öffnet, Innenraum).
# Usage: bash scripts/prepare-door-journey.sh [AUSGABE]
set -euo pipefail
cd "$(dirname "$0")/.."
out="${1:-public/media/scroll-film/door-journey}"
desktop=public/media/scroll-film/classic-desktop-1280.mp4
mobile=public/media/scroll-film/classic-mobile-540.mp4
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$out"

# Bild 32 bis 167 (1,33 s bis 7,0 s): ab dem harten Schnitt der Desktopfassung bei
# Bild 31 eine durchgehende Kamerafahrt ohne Bildsprung, 136 Bilder bei 24 Bildern/s.
# Die Kurve senkt Lichter (Softboxen) und Mitteltöne für lesbaren Text darüber.
grade="trim=start_frame=32:end_frame=168,setpts=PTS-STARTPTS,curves=all='0/0 0.25/0.2 0.6/0.5 1/0.8'"

for kind in desktop mobile; do
  src=$desktop; [[ $kind == mobile ]] && src=$mobile
  [[ -z $(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$src") ]] ||
    { echo "Unerwartete Tonspur in $src" >&2; exit 1; }
  # Verlustfreie Zwischenstufe: Poster und MP4 entstehen aus denselben Bildern.
  ffmpeg -hide_banner -loglevel error -y -i "$src" -map 0:v:0 -an -vf "$grade" -c:v ffv1 "$work/$kind.mkv"
done

# Jedes Bild ein Schlüsselbild, keine B-Frames: Scroll-Sprünge brauchen kein Nachdekodieren.
encode() {
  ffmpeg -hide_banner -loglevel error -y -i "$work/$1.mkv" -an -map_metadata -1 \
    -c:v libx264 -preset slow -crf 26 -g 1 -keyint_min 1 -sc_threshold 0 -bf 0 -pix_fmt yuv420p \
    -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart "$2"
}
encode desktop "$out/door-desktop-1280.mp4"
encode mobile "$out/door-mobile-540.mp4"

# Poster = erstes Filmbild, damit der Wechsel zum Film beim ersten Scrollen unsichtbar bleibt.
ffmpeg -hide_banner -loglevel error -y -i "$work/desktop.mkv" -frames:v 1 -c:v libwebp -quality 72 -compression_level 6 "$out/poster-desktop-1280.webp"
ffmpeg -hide_banner -loglevel error -y -i "$work/mobile.mkv" -frames:v 1 -c:v libwebp -quality 60 -compression_level 6 "$out/poster-mobile-540.webp"

for f in "$out"/door-*.mp4; do
  [[ $(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$f") == 136 ]] ||
    { echo "Falsche Bildzahl: $f" >&2; exit 1; }
  ffmpeg -v error -i "$f" -f null - # vollständige Decodierung ohne Fehler
done
ls -l "$out"
