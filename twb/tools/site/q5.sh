cd /tmp/twb
sh tools/heavy.sh timeout 100 node tools/site/look.mjs model:garrow desk 2 "document.getElementById('open').click();const R=[...document.querySelectorAll('#rows label')];const set=(n,v)=>{const l=R.find(l=>l.textContent.startsWith(n)),i=l.querySelector('input');i.value=v;i.dispatchEvent(new Event('input'))};set('Lean',14);set('Arm swing',2);set('Arms out',12);set('Left foot',2);set('Head down',15);({t:__timeline.text()})" > tools/site/look_tune.txt 2>&1
cp tools/site/look_model-garrow_desk.jpg tools/site/look_tune.jpg; tail -3 tools/site/look_tune.txt
