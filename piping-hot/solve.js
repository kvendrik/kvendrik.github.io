/* Beam search that proves every level can be finished and every star anise reached, and records the title-screen runs. */
const S=require("../public/piping-hot/sim.js"),L=require("../public/piping-hot/levels.js"),fs=require("fs");
const A=[[0,0],[1,0],[0,1]], HOLD=8;
function field(w,tx,ty,x0,x1){ // bfs distance in tiles
  const W=x1-x0,D=new Int32Array(W*S.ROWS).fill(1e6),q=[[tx,ty]];D[(ty)*W+tx-x0]=0;
  for(let h=0;h<q.length;h++){const [x,y]=q[h],d=D[y*W+x-x0];
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(X<x0||X>=x1||Y<10||Y>=S.BASE+22)continue;
      const c=w.cols[X],t=c?c[Y]:0;if(t===1)continue;const i=Y*W+X-x0;if(D[i]>d+1){D[i]=d+1;q.push([X,Y]);}}}
  return (x,y)=>{const X=Math.floor(x),Y=Math.floor(y);if(X<x0||X>=x1||Y<0||Y>=S.ROWS)return 1e6;return D[Y*W+X-x0];};
}
function beam(w,start,dist,ok,{width=250,max=900,noFall=true}={}){
  let B=[{s:start,p:null,a:0,d:1e6}],best=1e6,bs=start;
  for(let n=0;n<max;n++){
    const N=new Map();
    for(const b of B)for(let a=0;a<3;a++){
      const s=S.clone(b.s);const [j,l]=A[a];
      for(let i=0;i<HOLD;i++)S.step(s,w,!!j,!!l);
      if(ok(s))return {ok:true,node:{s,p:b,a},n};
      if(s.done||s.cold||(noFall&&s.falls>start.falls))continue;
      const d=dist(s.x,s.y-.3);if(d>=1e6)continue;
      const score=d+(s.inv>0?4:0)-s.pace*2;
      const k=[Math.round(s.x*3),Math.round(s.y*3),Math.round(s.vy/3),s.main,s.dir,s.can,s.j?1:0,s.sliding?1:0,s.dash>0?1:0,s.zip].join();
      const o=N.get(k);if(!o||o.d>score)N.set(k,{s,p:b,a,d:score});
      if(d<best){best=d;bs=s;}
    }
    B=[...N.values()].sort((a,b)=>a.d-b.d).slice(0,width);
    if(!B.length)break;
  }
  return {ok:false,best,bs};
}
const path=n=>{const o=[];for(;n&&n.p;n=n.p)o.push(n.a);return o.reverse();};
module.exports={field,beam,path,A,HOLD};
if(require.main===module){
  const only=process.argv[2];const demos=[];
  L.LEVELS.forEach((l,i)=>{ if(only!==undefined&&+only!==i)return;
    const w=L.buildLevel(S,i);w.drain=0;const g=w.goal;const f=field(w,g.x,g.y-1,-2,w.X+4);
    const t0=Date.now();const r=beam(w,S.newState(w),f,s=>s.done);
    if(!r.ok){const s=r.bs;let ri=w.roofs[s.r];console.log(i,l.name,"STUCK best",r.best,"x",s.x.toFixed(1),"up",(S.BASE-s.y).toFixed(1),"roof#",s.r,"dx",(s.x-ri.x).toFixed(1));return;}
    const p=path(r.node);const s=r.node.s;
    console.log(i,l.name,"ok t",s.t.toFixed(1),"chili",s.chilies,"stars",s.stars,"ms",Date.now()-t0);
    demos[i]=p.join("");
    // stars reachable?
    const seen=new Set();for(const th of Object.values(w.things).flat())if(th.type==="star"&&!seen.has(th.id)){seen.add(th.id);
      const f2=field(w,Math.floor(th.x),Math.floor(th.y),-2,w.X+4);
      // start from the path state that lies ~16 tiles before
      const st=S.newState(w);let from=S.clone(st),done=false;for(const a of p){for(let q=0;q<HOLD;q++)S.step(st,w,!!A[a][0],!!A[a][1]);const d=f2(st.x,st.y-.3);if(st.ground&&d>12&&d<60){from=S.clone(st);}if(d<12)break;}
      const r2=beam(w,from,f2,s=>s.stars&(1<<th.bit),{max:160,width:300});console.log("   star",th.bit,"at",th.x,r2.ok?"ok":"MISS best "+r2.best+" x "+r2.bs.x.toFixed(1)+" up "+(S.BASE-r2.bs.y).toFixed(1)+" from "+from.x.toFixed(1));
      if(r2.ok){const f3=f;const r3=beam(w,r2.node.s,f3,s=>f3(s.x,s.y-.3)<f3(from.x,from.y-.3)-20&&s.ground,{max:220,width:200,noFall:false});if(!r3.ok)console.log("     no way on after star",r3.best);}
    }
  });
  if(only===undefined&&demos.filter(Boolean).length===8)fs.writeFileSync(__dirname+"/../public/piping-hot/demos.js","/* Recorded runs for the title screen: one digit per 1/15 s. 0 nothing, 1 jump held, 2 slide held. */\nconst DEMOS = "+JSON.stringify(demos)+";\n");
}
