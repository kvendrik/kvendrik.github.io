cd /tmp/twb; R=/tmp/twb/../public
for k in 0 1; do sh tools/heavy.sh timeout 100 node tools/site/qa-sheets.mjs $R $k 2 radio luggage garrow-lighter garrow-cigarette passenger-1 passenger-2 passenger-3 passenger-4 passenger-5 passenger-6 passenger-7 passenger-8 > tools/site/qa_c$k.txt 2>&1 & done; wait; cat tools/site/qa_c?.txt | cut -c1-200
