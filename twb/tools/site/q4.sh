cd /tmp/twb; R=/tmp/twb/../public
sh tools/heavy.sh timeout 110 node tools/site/thumbs.mjs $R garrow guard-roof guard-stove guard-patrol guard-pack guard-pot guard-slips guard-pockets garrow-lighter garrow-cigarette canvas radio luggage legs passenger-1 passenger-2 passenger-3 passenger-4 passenger-5 passenger-6 passenger-7 passenger-8 > tools/site/thumbs.txt 2>&1 &
ROOT=$R PAGE=/twb/moves.html GPU=1 sh tools/heavy.sh timeout 110 node tools/site/moves.mjs tools/site/mv_gpu.jpg 393x500 "garrow limp:0,.5,1;garrow lighter:12.6;guardHoodD carryPot:1;guardHoodB walkCarbine:1;garrow hit:chest:1.6,4" "" 4 > tools/site/mv_gpu.txt 2>&1 &
wait; tail -3 tools/site/thumbs.txt; cat tools/site/mv_gpu.txt | cut -c1-300 | head -30
