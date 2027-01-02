import re
p='view/play.html';s=open(p).read()
css='''#brass{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none}#brass *{position:absolute}#brass>*{opacity:0;will-change:transform,opacity}#brass i{left:-13cqh;top:-4.4cqh;width:26cqh;height:8.8cqh;filter:blur(1.9cqh)}#brass em{inset:0;clip-path:polygon(0 6%,5% 6%,6% 14%,9% 14%,10% 4%,70% 10%,80% 27%,100% 28%,100% 72%,80% 73%,70% 90%,10% 96%,9% 86%,6% 86%,5% 94%,0 94%);background:linear-gradient(180deg,#0d0703,#4d3415 20%,#8f6f3a 37%,#d9bd86 44%,#7d5b2a 54%,#3a2610 72%,#2c2b2c 88%,#50565e)}#brass b{left:-12cqh;top:-4cqh;width:24cqh;height:8cqh;background:radial-gradient(closest-side,#fffaf0,#ffe3ad99 30%,#c98f3a2a 62%,#0000)}#brass u{left:-20cqh;top:-20cqh;width:40cqh;height:40cqh;background:radial-gradient(closest-side,#b4c3d666,#b4c3d638 40%,#b4c3d612 72%,#0000)}
'''
a=s.index('#brass{');b=s.index('\n',a)+1;s=s[:a]+css+s[b:]
s=re.sub(r'<div id="brass">.*?</div>','<div id="brass"><u></u><u></u><u></u><i><em></em></i><b></b></div>',s,count=1)
a=s.index('const brass=()=>');b=s.index('// ---- the game takes over where the opening ends')
fn='''const brass=()=>{const[u1,u2,u3,i,b]=$('brass').children;if(!i.animate)return;const k=.9+Math.random()*.2,a0=-.35+Math.random()*.5,v=[4.3*k,3.3*k],at=t=>{const x=(1.04+v[0]*t+3*t*t)*50,y=(.52-v[1]*t+7.5*t*t)*50;return`translate(${x}cqh,${y}cqh) rotate(${a0-15*t}rad) scale(${1+2.2*t})`},T=.25,f=o=>Array.from({length:13},(_,n)=>{const t=n/12*T;return{transform:at(t),opacity:o(t)}}),g=(t,c,w)=>Math.exp(-(((t-c)/w)**2));
  i.animate(f(t=>Math.min(1,t/.02)*.85),{duration:T*1e3});b.animate(f(t=>.9*g(t,.065,.016)+.55*g(t,.175,.014)),{duration:T*1e3});
  [u1,u2,u3].forEach((e,n)=>e.animate([{transform:`translate(${45+n*2}cqh,${28-n*2}cqh) scale(.16,.12)`,opacity:0},{opacity:.95-.2*n,offset:.12},{opacity:.5-.1*n,offset:.45},{transform:`translate(${62+n*15}cqh,${8-n*9}cqh) rotate(${.5*n-.4}rad) scale(${.95+.3*n},${.55+.25*n})`,opacity:0}],{duration:1000+300*n,delay:15+60*n,easing:'cubic-bezier(.15,.6,.4,1)'}))};
'''
s=s[:a]+fn+s[b:];open(p,'w').write(s)
open('out/shot/feel/brass.html','w').write('''<!DOCTYPE html><style>html,body{margin:0;background:#000}#all{position:fixed;width:640px;height:296px;overflow:hidden;container-type:size}#d{position:absolute;left:177px;top:5px;width:286px;height:286px;border-radius:50%;background:radial-gradient(#8fa6c9,#6b84ab 80%,#33405a)}'''+css+'''</style><div id="all"><div id="d"></div><div id="brass"><u></u><u></u><u></u><i><em></em></i><b></b></div></div><script>const $=i=>document.getElementById(i);'''+fn+'''</script>''')
