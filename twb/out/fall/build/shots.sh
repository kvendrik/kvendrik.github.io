#!/bin/sh
# makes the pictures in out/fall/shots again. One browser at a time; about four minutes when the machine is free
O=/tmp/twb;cd $O;S=out/fall/shots;F="sh tools/heavy.sh node tools/film.mjs"
T=.5,.6,.7,.8,.9,1,1.1,1.2,1.35,1.5,1.8,2.2,2.8,3.4,4,5
$F "view/fall.html?view=scope&fov=.62&to=0,.8,0&fx=&men=kneelShoot:Head:2:.5:0:0::guardHood" $S/kneel.jpg --t $T --size 400x320 --cols 8
$F "view/fall.html?view=scope&fov=.62&to=0,.8,0&fx=&men=smoke:Head:2:.5:0:0::garrow" $S/garrow_stage.jpg --t $T --size 400x320 --cols 8
sh out/fall/build/close.sh $S/four_hits.jpg "talkA:spine_01:4:.4:-1.5:.4::guardHoodC,idleCarbine:upperarm_r:4:.4:0:.4::guardHoodD,idleB:calf_l:6:.4:1.4:.8::guardHoodB" .4,.5,.65,.85,1.1,1.4,1.9,4 "0,1.9,8.5" "0,.75,0" 22 760x420 4
sh out/fall/build/close.sh $S/coat_near.jpg "smoke:Head:2:.4:0:0::garrow" .4,.7,.9,1.1,1.3,4
$F "view/fall.html?fx=frost@0&men=&view=near&off=.6,.2,2" $S/frost_near.jpg --t .03,.1,.25,.6,1.2,3 --size 600x440 --cols 3
$F "view/men.html?garrow=331&both=1&hit=423,Head,garrow&look=24.4,-78.4,-292.2&fov=.95" $S/garrow_flag.jpg --t 422.9,423.1,423.25,423.4,423.55,423.7,423.85,424.0,424.2,424.5,425,427 --size 640x520 --cols 4
$F "view/men.html?garrow=331&both=1&alarm=384&hit=393,spine_03,talk2&look=-1.2,-78.4,-281&fov=1.0" $S/others.jpg --t 392.9,393.15,393.35,393.55,393.8,394.05,394.3,394.55,394.8,395.1,395.5,396.2 --size 640x480 --cols 4
$F "view/men.html?hit=109,spine_01,talk1&fov=.9&look=talk1" $S/terrace.jpg --t 108.9,109.15,109.35,109.55,109.75,110,110.4,112 --size 600x480 --cols 4
