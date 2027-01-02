#!/bin/sh
# makes everything in out/motion again: downloads the captures if they are missing, stand-in figure, all clips, then the checks
cd "$(dirname "$0")" || exit 1
sh fetch.sh Neutral_FW Heavyset_FW Depressed_FW HandsInPockets_FW LimpLeft_FW Neutral_ID m-idle-neutral-03 m-idle-neutral-04 m-idle-neutral-08 m-idle-waiting-01 m-idle-look-around-03 m-idle-shake-leg-01 m-gestic-talk-neutral-02 m-gestic-talk-relaxed-01 m-gestic-listen-neutral-01 m-gestic-listen-relaxed-01 >/dev/null
python3 -I standin.py && python3 -I export.py | tail -1 | cut -c1-40 && node check.mjs
