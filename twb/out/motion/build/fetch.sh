#!/bin/sh
# downloads the capture files once into out/motion/dl (engine variant: plain glTF, 60 fps)
cd "$(dirname "$0")/../dl" || exit 1
H=https://huggingface.co/datasets/codepawl
get(){ [ -s "$2" ] || curl -sSfL --retry 3 --max-time 55 -o "$2.part" "$1" && { [ -s "$2.part" ] && mv "$2.part" "$2"; }; }
for n in "$@"; do case $n in
  m-*) get "$H/rocketbox-motions-glb/resolve/main/engine/$n/$n.glb" "$n.glb";;
  [0-9]*) get "$H/cmu-mocap-glb/resolve/main/engine/$n/$n.glb" "$n.glb";;
  *) get "$H/100style-glb/resolve/main/engine/$n/$n.glb" "$n.glb";;
esac; done; ls -la
