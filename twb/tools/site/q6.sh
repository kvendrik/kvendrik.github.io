cd /tmp/twb; R=/tmp/twb/../public
for f in angle vulkan; do FLAGS=$f sh tools/heavy.sh timeout 100 node tools/site/mvgpu.mjs $R "/twb/moves.html?man=garrow&move=limp&test=1&dpr=1" tools/site/mvg_$f.jpg "SHOW('garrow','limp');AT(.5);AT(1)" > tools/site/mvg_$f.txt 2>&1 & done; wait; head -30 tools/site/mvg_*.txt | cut -c1-500
