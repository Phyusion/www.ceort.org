#!/usr/bin/env bash
# Prepare the homepage CEO film and leadership headshots for the site.
# Run from the repository root on a machine that has ffmpeg (brew install ffmpeg).
#
#   tools/prep-media.sh film     "/path/to/CEORT website film v16.mp4"
#   tools/prep-media.sh headshot sean-khozin /path/to/sean.jpg
#   tools/prep-media.sh headshot jon-mcdunn  /path/to/jon.jpg
set -euo pipefail

case "${1:-}" in
  film)
    src="$2"; mkdir -p videos
    # H.264/AAC, 1080p max, web-optimised. GitHub rejects files over 100 MB;
    # raise -crf (e.g. 26) if the output is still too large.
    ffmpeg -y -i "$src" -vf "scale='min(1920,iw)':-2" -c:v libx264 -preset slow -crf 23 \
      -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart videos/ceort-film.mp4
    ffmpeg -y -ss 3 -i videos/ceort-film.mp4 -frames:v 1 -vf "scale=1600:-2" -q:v 3 videos/ceort-film-poster.jpg
    ls -lh videos/
    ;;
  headshot)
    name="$2"; src="$3"; mkdir -p images/team
    # Centre square crop, 480x480 JPEG.
    ffmpeg -y -i "$src" -vf "crop='min(iw,ih)':'min(iw,ih)':(iw-min(iw\,ih))/2:0,scale=480:480" \
      -q:v 3 "images/team/$name.jpg"
    ;;
  *) echo "usage: $0 film <video> | headshot <name> <image>"; exit 1;;
esac
