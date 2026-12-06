#!/bin/bash
# Fair browser queue: runs "$@" once it is among the two oldest waiting jobs AND one of two browser slots is free AND at
# least 4 GB of memory is available. Slot 1 is browser.lock itself, so old-style `flock browser.lock ...` jobs share it.
# Usage (from anywhere): S/tools/bslot.sh node tools/cg.js ...      (runs in the current directory)
# Why: plain flock is not first-come-first-served; with 7-13 jobs waiting, some waited over an hour.
S="$(cd "$(dirname "$0")/.." && pwd)"
Q="$S/.bqueue"; mkdir -p "$Q"
T="$(date +%s%N).$$"; touch "$Q/$T"
trap 'rm -f "$Q/$T"' EXIT
trap 'rm -f "$Q/$T"; exit 143' INT TERM
while :; do
  # drop tickets whose process is gone
  for t in "$Q"/*; do [ -e "$t" ] || continue; p="${t##*.}"; kill -0 "$p" 2>/dev/null || rm -f "$t"; done
  if ls "$Q" | sort | head -2 | grep -qx "$T"; then
    avail=$(awk '/MemAvailable/{print int($2/1048576)}' /proc/meminfo)
    if [ "$avail" -ge 4 ]; then
      for lock in "$S/browser.lock" "$S/browser.lock2"; do
        # a second browser only with room for both: each renderer can reach ~4.7 GB, and the cgroup kills over the limit
        if [ "$lock" = "$S/browser.lock2" ] && [ "$avail" -lt 9 ]; then continue; fi
        exec 9>"$lock"
        if flock -n 9; then
          rm -f "$Q/$T"
          "$@"; rc=$?
          exit $rc
        fi
        exec 9>&-
      done
    fi
  fi
  sleep 3
done
