# the tests of a pack, one after the other: sh out/engine/all.sh <folder> <list of: phone upright computer gpu drop sign lost>
P=$1; shift; cd "$(dirname "$0")/../.."
for k in "$@"; do echo "### $k $(date +%H:%M)"; case $k in
phone|upright|computer) PACK=$P sh tools/heavy.sh node tools/packtest.mjs shots/engine/pt_$k.jpg $k;;
gpu) GPU=1 PACK=$P sh tools/heavy.sh node tools/packtest.mjs shots/engine/pt_gpu.jpg computer "tex=512";;
gpuphone) GPU=1 PACK=$P sh tools/heavy.sh node tools/packtest.mjs shots/engine/pt_gpuphone.jpg phone;;
weight) sh tools/heavy.sh node out/frame/tools/run.mjs $P "touch=1" 844x390 out/frame/steps/s7.mjs gl 3,21,33,45,55,70,90,103,112;;
sign) sh tools/heavy.sh node out/frame/tools/run.mjs $P "touch=1&from=sign" 844x390 out/frame/steps/s7.mjs gl +2,+20;;
out) sh tools/heavy.sh node out/frame/tools/run.mjs $P "touch=1&from=out&bot=1" 844x390 out/frame/steps/s7.mjs gl +2,+15;;
families) sh tools/heavy.sh node out/frame/tools/run.mjs $P "touch=1&from=families&bot=1" 844x390 out/frame/steps/s7.mjs gl +4,+14,+24;;
alarm) sh tools/heavy.sh node out/frame/tools/run.mjs $P "touch=1&from=alarm&bot=1" 844x390 out/frame/steps/s7.mjs gl +2,+10;;
skip|lost|killed) NOW=1 sh tools/heavy.sh node out/frame/tools/flow.mjs $P gl $k 640x296;;
lostgpu) NOW=1 sh tools/heavy.sh node out/frame/tools/flow.mjs $P gpu lost 640x296;;
esac; done 2>&1 | grep --line-buffered -v "INVALID_ENUM\|GL Driver\|CLOSE_PATH"
