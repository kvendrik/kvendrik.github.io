#!/bin/sh
# sculpt + grey pictures: pv.sh [views] ; GR = growth, LAM = width of the folds, TA = strength of drawn folds
cd "$(dirname "$0")"; . ./env7.sh; $P -c "
import sys;sys.path.append('../../suit/build')
import sculpt5;sculpt5.apply('../tmp/v_go/state2_drape.npz','../tmp/state2.npz')" | grep -v ease && $P look7.py ../tmp/state2.npz ../../../shots/body/c.png ${1:-BFG} 2>/dev/null
