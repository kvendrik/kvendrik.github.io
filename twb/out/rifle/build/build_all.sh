#!/bin/sh
# Builds out/rifle/rifle.glb from nothing: model -> hidden faces out + UVs -> gauze -> snow -> bakes -> wear map -> painting -> glb -> meshopt.
# Needs: a Python with bpy 4.x/5.x, numpy and Pillow (set PY=...), gcc, node and the npm package meshoptimizer (MIT; its folder in MESHOPT=...). About 12 minutes on 4 cores. SIZE=2048 gives a lighter file.
# Without MESHOPT the file is written uncompressed (about 3 MB more, same picture).
set -e
B=$(cd "$(dirname "$0")" && pwd); PY=${PY:-/tmp/twb-extra/models/venv/bin/python}; H="sh $B/../../../tools/heavy.sh"; [ -f "$B/../../../tools/heavy.sh" ] || H=""
mkdir -p "$B/../work"; cd "$B/../work"
[ -f tex.so ] || gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC "$B/tex.c" -o tex.so -lm
"$PY" "$B/finish.py" | grep TOTAL
"$PY" "$B/prep.py" | grep -E "kept|fill|dumped"
"$PY" "$B/cloth.py"
"$PY" "$B/glass.py"     # lens pictures and the frost on the rear glass
"$PY" "$B/frost.py"     # needs cloth.npz: the snow lies on the gauze
for k in bevel ao wide; do n=2; [ $k = bevel ] && n=1; $H "$PY" "$B/bake.py" 2048 $k $n | grep cover; done
"$PY" "$B/wear.py"      # reads where the paint is worn from ref/ref-gear.jpg
# painting at 4096 takes about 6 GB of memory per sheet, so one at a time and in the queue
$H "$PY" "$B/paint.py" ${SIZE:-4096} A; $H "$PY" "$B/paint.py" ${SIZE:-4096} B
"$PY" "$B/export.py" raw.glb
if [ -n "$MESHOPT" ]; then node "$B/pack.mjs" raw.glb "$B/../rifle.glb"; else cp raw.glb "$B/../rifle.glb"; fi
