// How large the picture is drawn, chosen calmly from the times the device really shows, and remembered for the next visit.
//   const pace=new Pace({post,key:'844x390',memory});   every turn of the page: if(pace.due(now)){...draw...; pace.drawn(now)}   pace.mode('near'|'scope') when the view changes
//   before the game runs: pace.idle(now) in every empty turn, so that it knows how often this screen turns (60, 120, or 30 when the phone saves power)
// Rules:
//  - it looks at stretches of one or two seconds and at their slow end (the time that 4 of 5 pictures keep), never at a single slow picture
//  - 60 a second, as long as the picture does not have to be drawn smaller than .72 for it. Otherwise every second turn: 30 even pictures look calmer than 45 uneven ones, and each may take twice as long
//  - too slow: smaller, in few steps. If even a much smaller picture does not help, size is not the reason: back up again and leave it alone
//  - larger only after ten calm seconds, one small step; if that was too much, back to where it was, and that size is not tried again for four minutes, then eight, then sixteen, also on the next visit
//  - near view and scope cost different amounts: each has its own size, changed when the view jumps from one to the other
export const STEPS=[1,.92,.85,.78,.72,.66,.6,.55,.5];const near=x=>STEPS.reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a),SMOOTH=.72;
export class Pace{
  constructor({post,key='',memory=null,share=[.5,1],first=.75,scope=first,fixed=null}){Object.assign(this,{post,memory,key,lo:share[0],hi:share[1],fixed});const old=memory?.get('pace')?.[key]||{};
    this.M={near:{s:near(old.near?.s||first)},scope:{s:near(old.scope?.s||scope)}};for(const k in this.M)Object.assign(this.M[k],{bad:new Map((old[k]?.bad||[]).map(([s,n])=>[s,{at:0,n}])),run:null,rose:null,stuck:0});
    this.every=old.every===2?2:1;this.now='near';this.T=[];this.last=0;this.skip=20;this.calm=0;this.hz=0;this.R=[];this.log=[];this.slow=0;this.show(this.size)}
  show(s){this.post.share=Math.max(this.lo,Math.min(this.hi,s))}
  get size(){return this.fixed??this.M[this.now].s}
  mode(n){if(n===this.now)return;this.now=n;this.T.length=0;this.skip=12;this.calm=0;this.show(this.size)}
  idle(now){const d=now-(this.turnAt||now);this.turnAt=now;if(d>1&&d<60){this.R.push(d);if(this.R.length>=40){const r=this.R.splice(0).sort((a,b)=>a-b);this.hz=Math.max(this.hz,1000/r[10])}}}
  // does this turn of the page draw a picture? screens that turn 120 times a second get 60
  due(now){this.idle(now);const hz=this.hz||60,want=this.every===2?30:60;if(hz<want*1.4)return true;return now-this.last>=1000/want-500/hz}
  // something else held the page up (loading, a new program, the page was away): do not count what follows
  hiccup(n=15){this.skip=Math.max(this.skip,n);this.T.length=0}
  drawn(now){const d=now-this.last;this.last=now;if(this.skip>0){this.skip--;return}if(d>400)return this.hiccup();this.T.push(d);let sum=0;for(const x of this.T)sum+=x;const m=this.M[this.now];if(sum<(m.run||m.rose?1300:2000)||this.T.length<16)return;
    const t=[...this.T].sort((a,b)=>a-b);this.T.length=0;this.judge(this.slow=t[Math.floor(t.length*.8)],sum/1000,now)}
  judge(slow,sec,now){if(this.fixed)return;const m=this.M[this.now],hz=Math.min(60,this.hz||60),full=this.every===1&&hz>45,limit=full?1000/hz*1.2:36.5,i=STEPS.indexOf(m.s);
    if(slow<=limit){m.run=null;if(m.rose&&now-m.rose.at>8e3)m.rose=null;this.calm+=sec;if(this.calm<10||i<=0||STEPS[i-1]>this.hi+.001)return;const up=STEPS[i-1],b=m.bad.get(up);if(b&&now-b.at<24e4*2**Math.min(4,b.n-1))return;this.calm=0;m.rose={s:m.s,at:now};return this.set(m,up,'room to spare')}
    this.calm=0;
    if(m.rose){const b=m.bad.get(m.s);m.bad.set(m.s,{at:now,n:(b?.n||0)+1});const s=m.rose.s;m.rose=null;return this.set(m,s,'too much')}
    if(now<m.stuck)return;m.run??={s:m.s,slow};
    if(full&&(slow>45||m.s<=SMOOTH)){const s=m.run.s;m.run=null;this.every=2;this.hiccup(8);return this.set(m,slow>45?m.s:s,'even 30')}
    if(m.s<m.run.s&&(m.s<=m.run.s*.74||m.s<=this.lo)&&slow>m.run.slow*.9){const s=m.run.s;m.run=null;m.stuck=now+18e4;return this.set(m,s,'smaller did not help')}
    if(m.s<=this.lo)return;m.bad.set(m.s,{at:now,n:(m.bad.get(m.s)?.n||0)+1});const n=slow>90?4:slow>60?3:slow>45?2:1;this.set(m,Math.max(this.lo,STEPS[Math.min(STEPS.length-1,i+n)]),'too slow')}
  set(m,s,why){m.s=s;this.log.push(`${this.now} ${s} ${why}`);if(this.log.length>20)this.log.shift();this.show(s);this.hiccup(8);this.keep()}
  keep(){if(!this.memory||this.fixed)return;const all=this.memory.get('pace')||{},o=m=>({s:m.s,bad:[...m.bad].map(([s,b])=>[s,b.n])});all[this.key]={near:o(this.M.near),scope:o(this.M.scope),every:this.every};this.memory.set('pace',all)}
}
