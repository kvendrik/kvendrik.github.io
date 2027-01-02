#!/bin/sh
# the same pictures before and after: sh out/place/light/pics.sh <folder> naked1|naked2|scope1|scope2 [more options for views.mjs]
cd /tmp/twb; O=$1; S=$2; shift 2; mkdir -p $O; r(){ python3 -c "import math,sys;y,p,r=map(float,sys.argv[1:]);print('r:%.5f,%.5f,%.5f'%(math.radians(p),-math.radians(y),math.radians(r)))" $1 $2 ${3:-0}; }
V="sh tools/heavy.sh timeout 280 node out/place/build/views.mjs $O/$S.jpg --size ${SIZE:-1688x780} --each $O"; E=.03,.43,-.67
case $S in
naked1) $V "$@" "n06|.03,.8,-.02|$(r 5 -21)|48|7" "n18|-.02,.61,-.21|$(r -1 -56 -2)|45|7" "n30|-.22,.7,-.31|$(r -41 -47 4)|54|7" "n57|0,.8,0|$(r -5 -15)|48|7" "n72|-.04,.61,-.31|$(r -5 -10 3)|48|7" "n60L|-.05,.6,-.33|$(r -60 -20 3)|48|7";;
naked2) $V "$@" "n45|0,.8,0|$(r 0 -22)|48|7" "n85|-.08,.5,-.55|$(r 15 -19 2)|50|7" "n98|-.17,.45,-.7|$(r 34 -22 4)|57|7" "n60R|0,.8,0|$(r 60 -20)|48|7" "nup|$E|$(r -5 -10)|50|7" "n41|0,.83,-.05|$(r -12 -18)|7.3|7";;
scope1) $V "$@" "s_terrace|$E|door+18,1,-6|4.3|7" "s_door|$E|door+4,1,0|2.6|7" "s_wreck|$E|wreck|2.5|7" "s_next|$E|nextcar+0,1.5,0|2.6|7" "s_cat|$E|cat|1.6|7";;
scope2) $V "$@" "s_steps|$E|steps+-4,2,0|2.6|7" "s_roof|$E|mast+-6,-12,0|3.2|7" "s_win|$E|nextcar|.9|7" "s_left|$E|$(r -28 -3)|5|7" "s_right|$E|$(r 16 -4)|5|7" "s_lower|$E|$(r 6 -19)|4.5|7";;
esac
