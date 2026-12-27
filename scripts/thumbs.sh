#!/bin/sh
# Writes a small WebP preview for every screenshot, used by the website grid. Needs ImageMagick.
cd "$(dirname "$0")/.." || exit 1
mkdir -p assets/thumbs
for f in assets/shots/*; do
  n=${f##*/}; out="assets/thumbs/${n%.*}.webp"
  [ -f "$out" ] && [ "$out" -nt "$f" ] && continue
  magick "${f}[0]" -auto-orient -resize '720x720>' -strip -quality 76 "$out"
done
