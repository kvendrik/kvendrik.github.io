// Fine-tuning of the movements of the men. The settings in TUNE come from the Studio: a man of the game, Tune, then Copy edits (view/moves.html is the page behind it). Every entry there says from and to; only `to` goes in here.
//   TUNE={limp:{speed:1.05,leanForward:3}}     name of the movement (out/motion/clips.glb): only what differs from normal
//   speed 1 = as recorded; upperBody, hips, armSwing, head, leftFootLift, rightFootLift: how large that part moves, 1 = as recorded; leanForward, armsOut (away from the body), headDown: degrees
// The movement itself is changed once after loading, so everything behind it (feet on the snow, knees, turning into another movement, hands on a rifle) works as always and costs nothing extra.
export const TUNE={};
export const PARTS={speed:[.6,1.5,1],leanForward:[-12,20,0],upperBody:[0,2.5,1],hips:[0,2,1],armSwing:[0,2,1],armsOut:[-15,20,0],head:[0,2,1],headDown:[-20,25,0],leftFootLift:[.2,2,1],rightFootLift:[.2,2,1]};
const UP=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20],NB=UP.length,ROOT=[-Math.SQRT1_2,0,0,Math.SQRT1_2],D=Math.PI/180;
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],inv=q=>[-q[0],-q[1],-q[2],q[3]],turn=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]};
const power=(q,k)=>{if(q[3]<0)q=q.map(v=>-v);const s=Math.hypot(q[0],q[1],q[2]);if(s<1e-7)return[0,0,0,1];const a=Math.atan2(s,q[3])*k,f=Math.sin(a)/s;return[q[0]*f,q[1]*f,q[2]*f,Math.cos(a)]};
const middle=(q,b,n)=>{const m=[0,0,0,0];for(let i=0;i<n;i++){const o=(i*NB+b)*4,s=m[0]*q[o]+m[1]*q[o+1]+m[2]*q[o+2]+m[3]*q[o+3]<0?-1:1;for(let k=0;k<4;k++)m[k]+=s*q[o+k]}const l=Math.hypot(...m)||1;return m.map(v=>v/l)};
const WHICH={hips:[0],upperBody:[1,2,3],head:[4,5],armSwing:[6,7,8,9,10,11,12,13]};
export function retune(c,set=TUNE[c.name]){
  const o=c.asMade??={q:c.q,pel:c.pel,y:c.feet?.map(f=>f.p),ex:c.ex},s=set||{},v=k=>Number.isFinite(+s[k])?Math.min(PARTS[k][1],Math.max(PARTS[k][0],+s[k])):PARTS[k][2];c.pace=v('speed');
  if(!Object.keys(PARTS).some(k=>k!=='speed'&&v(k)!==PARTS[k][2])){c.q=o.q;c.pel=o.pel;c.ex=o.ex;c.feet?.forEach((f,i)=>f.p=o.y[i]);return c}
  const n=c.n,q=c.q=o.q.slice(),held=Object.keys(c.props||{}).length>0;c.pel=o.pel.slice();c.ex=o.ex;c.ramp=undefined;
  for(const k in WHICH){const f=v(k);if(f===1||held&&k==='armSwing')continue;for(const b of WHICH[k]){const m=middle(o.q,b,n),mi=inv(m);for(let i=0;i<n;i++){const a=(i*NB+b)*4;q.set(mul(m,power(mul(mi,[q[a],q[a+1],q[a+2],q[a+3]]),f)),a)}}}
  if(v('hips')!==1)for(let k=0;k<3;k++){let m=0;for(let i=0;i<n;i++)m+=o.pel[i*3+k]/n;for(let i=0;i<n;i++)c.pel[i*3+k]=m+(o.pel[i*3+k]-m)*v('hips')}
  const lean=v('leanForward')*D,nod=v('headDown')*D,out=held?0:v('armsOut')*D;
  if(lean||nod||out)for(let i=0;i<n;i++){const W=[];for(let b=0;b<NB;b++){const a=(i*NB+b)*4,P=UP[b]<0?ROOT:W[UP[b]];let l=[q[a],q[a+1],q[a+2],q[a+3]],R=null;
    if(lean&&b>0&&b<4)R=turn(1,0,0,lean/3);if(b===4||b===5)R=turn(1,0,0,nod/2-(b===4?lean*.8:0));if(out&&(b===7||b===11))R=turn(0,0,1,b===7?out:-out);
    if(R){l=mul(mul(inv(P),mul(R,P)),l);q.set(l,a)}W[b]=mul(P,l)}}
  [v('leftFootLift'),v('rightFootLift')].forEach((f,k)=>{const p=o.y?.[k];if(!p)return;if(f===1){c.feet[k].p=p;return}const r=c.feet[k].p=p.slice();let lo=1e9;for(let i=0;i<n;i++)lo=Math.min(lo,p[i*3+1]);for(let i=0;i<n;i++)r[i*3+1]=lo+(p[i*3+1]-lo)*f;
    const t=c.ex.table?.['lr'[k]];if(t){const e=t.h.length-1,g=(h,f)=>h.map((x,i)=>{const b=h[0]+(h[e]-h[0])*i/e;return b+(x-b)*f});c.ex={...c.ex,table:{...c.ex.table,['lr'[k]]:{...t,h:g(t.h,f),p:g(t.p,.5+.5*f)}}}}}); // a step while he walks is drawn from this table
  return c}
export const tuned=M=>{for(const k in M.clips)retune(M.clips[k]);return M};
