#!/usr/bin/env bash
# Derive both scroll cuts from the approved, matching 24 fps studio films.
set -euo pipefail
cd "$(dirname "$0")/../public/media/scroll-film/studio-journey"
for size in mobile-540 desktop-1280; do
  # First 3 s at triple speed, then the final 2.25 s with a 6-frame dissolve.
  ffmpeg -hide_banner -loglevel error -nostdin -y -i "classic-$size.mp4" \
    -filter_complex "[0:v]split[car][cabin];\
[car]trim=end_frame=72,select='not(mod(n,3))',settb=1/24,setpts=N,fps=24[outside];\
[cabin]trim=start_frame=138,settb=1/24,setpts=N,fps=24[inside];\
[outside][inside]xfade=transition=fade:offset=0.75:duration=0.25,format=yuv420p[out]" \
    -map '[out]' -an -c:v libx264 -preset slow -crf 21 -g 4 -keyint_min 4 \
    -sc_threshold 0 -bf 0 -movflags +faststart "short-$size.mp4"
done
