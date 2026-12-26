#!/bin/bash
# Gives a film twice the frames (24 to 48 a second) and leaves its sound alone: scripts/smooth-film.sh in.mp4 out.mp4
# Use it once on every new 24-frame film, before it goes into apps/web/public/films.
set -e
ffmpeg -v error -y -i "$1" -vf "minterpolate=fps=48:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=fdiff" \
  -c:v libx264 -profile:v high -pix_fmt yuv420p -crf 23 -preset medium -g 24 -keyint_min 24 -sc_threshold 0 \
  -c:a copy -movflags +faststart "$2"
