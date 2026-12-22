/* A player with late thumbs: counts falls per spot, to find places that are too tight. node sloppy.js [level|all] [runs] [lateness in 1/120 s] */
const S=require("../public/piping-hot/sim.js"),L=require("../public/piping-hot/levels.js"),V=require("./solve.js");
let seed=7;const R=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x9E3779B9|0;return((seed^seed>>>13)>>>0)/4294967296;};
function plan(w,s0,f){ // short lookahead, avoids harm
  let B=[{s:s0,f0:-1}];const falls=s0.falls;
  for(let n=0;n<17;n++){const N=new Map();
    for(const b of B)for(let a=0;a<3;a++){const s=S.clone(b.s);for(let i=0;i<8;i++)S.step(s,w,!!V.A[a][0],!!V.A[a][1]);
      if(s.falls>falls)continue;const d=s.done?-50:f(s.x,s.y-.3);const sc=d+(s.inv>.0&&s0.inv<=0?14:0)-(s.stars!==s0.stars?0:0);
      const k=[Math.round(s.x*2.5),Math.round(s.y*2.5),Math.round(s.vy/4),s.main,s.dir,s.can,s.j?1:0,s.sliding?1:0].join();
      const o=N.get(k);if(!o||o.sc>sc)N.set(k,{s,f0:b.f0<0?a:b.f0,sc});}
    B=[...N.values()].sort((a,b)=>a.sc-b.sc).slice(0,45);if(!B.length)return 0;}
  const g=B.find(b=>b.s.ground||b.s.zip>=0||b.s.done);return (g||B[0]).f0;}
function play(w,goalf,jit){const s=S.newState(w);let prev=0;const bad=[];let hurtN=0;
  for(let n=0;n<1400&&!s.done&&!s.cold;n++){
    if(s.out>0){S.step(s,w,false,false);if(s.falls!==bad.length)bad.push(0);for(let i=0;i<7;i++)S.step(s,w,false,false);prev=0;continue;}
    const a=plan(w,s,goalf);const d=a!==prev?Math.floor(R()*jit):0;const inv0=s.inv,fx=s.falls,X=s.x;
    for(let i=0;i<8;i++){const q=i<d?prev:a;S.step(s,w,!!V.A[q][0],!!V.A[q][1]);}
    if(s.falls>fx){const r=w.roofs[s.r];bad.push("r"+s.r+"+"+(X-r.x).toFixed(0));}
    if(s.inv>1.2&&inv0<=0)hurtN++;
    prev=a;}
  return {s,bad:bad.filter(Boolean),hurtN};}
module.exports={play};
if(require.main===module){const only=process.argv[2],N=+process.argv[3]||8,jit=+process.argv[4]||8;
L.LEVELS.forEach((l,i)=>{if(only!==undefined&&only!=="all"&&+only!==i)return;const w=L.buildLevel(S,i);w.drain=.0;const f=V.field(w,w.goal.x,w.goal.y-1,-2,w.X+4);
  let T=[],F={},H=0,un=0,ch=0;for(let n=0;n<N;n++){const o=play(w,f,jit);if(!o.s.done){un++;const r=w.roofs[o.s.r];F["STUCK r"+o.s.r+"+"+(o.s.x-r.x).toFixed(0)]=1;}T.push(o.s.t);H+=o.hurtN;ch+=o.s.chilies;for(const b of o.bad){F[b]=(F[b]||0)+1;}}
  console.log(i,l.name,"t",(T.reduce((a,b)=>a+b)/N).toFixed(1),"chili",(ch/N).toFixed(0),"unfinished",un,"hurt",H,"falls",JSON.stringify(F));});}
