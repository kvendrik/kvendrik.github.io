#!/bin/sh
# Heavy work (Blender renders, bakes, simulations, browser pictures) takes one of three turns, so five builders do not choke four cores. Who waits longest goes first.
# usage: sh tools/heavy.sh <command...>
D=$(dirname "$0"); mkdir -p "$D/.wait"; ME="$D/.wait/$(date +%s%N).$$"; : > "$ME"; trap 'rm -f "$ME"' EXIT; trap 'exit 143' TERM INT HUP
first(){ n=0; for f in "$D"/.wait/*; do p=${f##*.}; if ! kill -0 "$p" 2>/dev/null; then rm -f "$f"; continue; fi; n=$((n+1)); [ "$f" = "$ME" ] && return 0; [ $n -ge 3 ] && return 1; done; return 0; }
while :; do if first; then for i in 1 2 3; do exec 9>"$D/.turn$i"; if flock -n 9; then rm -f "$ME"; "$@"; exit $?; fi; done; fi; sleep .5; done
