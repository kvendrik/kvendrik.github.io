#!/bin/sh
# all capture files, politely: one at a time, a pause between files, a long pause after "too many requests"
cd "$(dirname "$0")/../dl" || exit 1
H=https://huggingface.co/datasets/codepawl
for n in "$@"; do
  case $n in m-*) d=rocketbox-motions-glb;; [0-9]*) d=cmu-mocap-glb;; *) d=100style-glb;; esac
  for try in 1 2 3 4 5 6; do [ -s "$n.glb" ] && break
    if curl -sSfL --max-time 120 -o "$n.part" "$H/$d/resolve/main/engine/$n/$n.glb"; then mv "$n.part" "$n.glb"; echo "$n ok"; sleep 6; else echo "$n try $try failed"; sleep 65; fi; done; done; echo ALL
