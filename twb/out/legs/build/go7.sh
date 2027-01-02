#!/bin/sh
# version 7, from a drape to the glb: go7.sh <state1_drape.npz> <out.glb> [steps d s v m a p g] [over sampling of the paint 1|2]
# d fine net, s sculpt, v what he sees + places in the picture, m few triangles, a light bake, p paint, g glb
cd "$(dirname "$0")"; . ./env7.sh; S=${3:-dsvmapg}; T=../tmp
case $S in *d*) mkdir -p $T/v_go; cp $1 $T/v_go/state1.npz; SIMT=$T/v_go/ $P sim.py 2 | tail -1;; esac
case $S in *s*) $P -c "
import sys;sys.path.append('../../suit/build')
import sculpt5;sculpt5.apply('$T/v_go/state2_drape.npz','$T/state2.npz')";; esac
case $S in *v*) $P vis7.py $T/state2.npz $T/s7/vis.png; $P mesh7.py plan;; esac
case $S in *m*) $P mesh7.py make;; esac
case $S in *a*) $P ao7.py;; esac
case $S in *p*) $P paint7.py ${4:-1} 2>&1 | grep -v -i warn | tail -2;; esac
case $S in *g*) $P glb7.py $T/r7.glb && node pack.mjs $T/r7.glb $2 | tail -1;; esac
echo made
