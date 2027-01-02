#!/bin/sh
# sh look.sh out.jpg : four plain pictures of the new figures without a browser
cd "$(dirname "$0")/../../.."; export GLB=${GLB:-out/families/families2.glb}; T=out/families/tmp
node --import ./test/hook.mjs out/families/build/quick.mjs $T/q1.jpg "${2:-7.4,20}" 900 2 "-.1,.5,2,.55" >/dev/null; node --import ./test/hook.mjs out/families/build/quick.mjs $T/q2.jpg "${3:-29,42}" 900 2 "${4:-3.6,-.05,4.8,.72}" >/dev/null; ffmpeg -y -loglevel error -i $T/q1.jpg -i $T/q2.jpg -filter_complex vstack -q:v 3 $1
