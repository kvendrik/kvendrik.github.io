// The sounds of the game.   const S=await sounds(); S.start() after the first click; S.play(name,metres,delay,k,info) when something happens in the picture; S.air(level,hold,t) every picture.
// Every name is called at the moment it is SEEN: the way of the sound (340 m a second) is added here. Names:
//   shot   bolt1 bolt2 bolt3 bolt4 (bolt = all four)   magout magin tap (reload = all)   click   breathout hold free gasp breathin strain   beat (heart = by itself, quiet = off)
//   hit snow rock ring wood metal glass car fall (metres)   near (k; info.pan, info.kind)   far (metres)   slowon slowoff   door snowcat people (metres, seconds until it happens: the steel door, the snow vehicle starts and leaves, the doors of the cable car and then the people)   siren wipe count
// All short sounds stand one after the other in sfx/game.mp3 (made by sfx/build/build.py, table in sfx.js); this file is the mixing desk:
//   close (rifle, breath) ------------------------------+
//   land (echoes of our own shot) ----------------------+-- slow (lowpass, only for the one shot) -- sum -- soft limit at -1 dB -- ear
//   world (hits, their rifles; breeze = wind and station, step back for a second after a shot) -- hold (lowpass while he holds his breath) --+        heart, voices go straight to the sum
//   room = the answer of the snowy valley (convolver) for everything that happens over there
import {SFX,MARK} from './sfx.js';
import {gust,press,eddy} from './wind.js';
const HERE={x:0,y:.4,z:0},THERE={x:8,y:4,z:-268},db=x=>10**(x/20),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const HIT={hit:'body',body:'body',snow:'snow',none:'snow',rock:'rock',stone:'rock',ring:'sign',sign:'sign',wood:'wood',metal:'drum',iron:'drum',drum:'drum',car:'drum',glass:'glass',fall:'fall'};
export async function sounds(base='../sfx/',{ctx=null}={}){
  const LINES=await fetch(new URL('./lines.json',import.meta.url).href).then(r=>r.json()).catch(()=>({})),V={}; // V: spoken lines stay small (mp3) and are unpacked when they are said: unpacked all of them are 45 MB
  const X=ctx||new(globalThis.AudioContext||globalThis.webkitAudioContext)({latencyHint:'interactive'}),now=()=>X.currentTime,file=async n=>(await fetch(new URL(base+n+'.mp3',import.meta.url).href)).arrayBuffer();
  let B=null,off=0;
  await Promise.all([file('game').then(b=>X.decodeAudioData(b)).then(b=>{B=b;const d=b.getChannelData(0),n=Math.min(d.length,b.sampleRate*.12|0);let i=0;while(i<n&&Math.abs(d[i])<.35)i++;off=i<n?i/b.sampleRate-MARK:0}).catch(()=>console.warn('no sound game')),
    ...[...new Set(['count',...Object.values(LINES).map(l=>l[0])])].map(n=>file('voice/'+n).then(b=>V[n]=b).catch(()=>console.warn('no sound',n)))]);
  // ---- the desk
  const gain=(g=1,to)=>{const n=X.createGain();n.gain.value=g;if(to)n.connect(to);return n},low=(f,to,q=.5)=>{const n=X.createBiquadFilter();n.type='lowpass';n.frequency.value=f;n.Q.value=q;n.connect(to);return n},TOP=Math.min(20000,X.sampleRate*.45);
  const lim=X.createWaveShaper(),C=new Float32Array(4097);for(let i=0;i<4097;i++){const x=(i-2048)/2048*4,a=Math.abs(x);C[i]=Math.sign(x)*(a<.62?a:.62+.27*Math.tanh((a-.62)/.27))}lim.curve=C;lim.connect(X.destination); // straight up to -4 dB, then round, never above -1 dB
  const sum=gain(.25,lim),slow=low(TOP,sum),close=gain(1,slow),land=gain(1,slow),hold=low(TOP,slow),world=gain(1,hold),breeze=gain(1,world),dv=gain(1,sum),room=X.createConvolver(),send=gain(1,room);
  if(B){const rate=B.sampleRate,[aL,len]=SFX.roomL,[aR]=SFX.roomR,n=len*rate|0,ir=X.createBuffer(2,n,rate);[aL,aR].forEach((a,c)=>ir.getChannelData(c).set(B.getChannelData(0).subarray((a+off)*rate|0,((a+off)*rate|0)+n)));room.connect(gain(1.5,world));room.normalize=true;room.buffer=ir}
  // ---- one sound
  const live=new Set,last={};let slowed=false,heart=false,next=0,held=false,spoken=0;
  const rnd=(k=1)=>k*(Math.random()*2-1),near=(k,x=1)=>x*(1+rnd(k)),pick=(n,of)=>{let i;do i=Math.random()*of|0;while(of>1&&i===last[n]);last[n]=i;return n+i};
  const one=(name,{at=0,g=0,pan=0,rate=1,to=world,wet=0,cut=0,loop=false,from=0}={})=>{const q=SFX[name];if(!q||!B)return null;const s=X.createBufferSource(),v=gain(db(q[2]+g)),p=X.createStereoPanner(),t=now()+Math.max(0,at);s.buffer=B;p.pan.value=clamp(pan,-1,1);
    let end=v;if(cut)v.connect(end=low(cut,p));else v.connect(p);s.connect(v);p.connect(to);if(wet){const w=gain(wet,send);end.connect(w)}
    const a=q[0]+off,e={s,v,p,rate,loop};if(loop){s.loop=true;s.loopStart=a;s.loopEnd=a+q[1];s.playbackRate.value=rate;s.start(t,a+from%q[1]);return e}
    s.playbackRate.value=rate;if(slowed&&to!==sum)s.playbackRate.setTargetAtTime(rate*.55,now()+.03,.06);s.start(t,a,q[1]);if(to!==sum){live.add(e);s.onended=()=>live.delete(e)}return e};
  const dip=(n,k,s,back=.16,at=0)=>{const t=now()+at;n.gain.cancelScheduledValues(t);n.gain.setTargetAtTime(k,t,at?.02:.004);n.gain.setTargetAtTime(1,t+s,back)}; // something else steps back for a moment
  const heard=m=>(m||0)/340;
  const S={
    // our rifle: striker, blast, hiss of the suppressor on the right, the crack that tears away down the valley, then the walls answer: left, right, the station, the far side
    shot({garrow=false}={}){const h=near(.05),L=garrow||slowed?.43:0; // in slow time the echoes come later
      one(pick('shot',3),{to:close,g:rnd(.5),rate:near(.025)});one(pick('hiss',2),{to:close,at:.009,pan:.6,g:Math.random()*3-1.5,rate:near(.07)});one(pick('rip',2),{to:land,at:.014,pan:near(.2,.02),g:Math.random()*2-1,rate:near(.05)});
      one(pick('settle',2),{to:close,at:near(.1,.185)*(L?1.8:1),pan:.1,g:rnd(2),rate:near(.05)});
      one(pick('left',2),{to:land,at:L+near(.05,.37),pan:-.85,g:Math.random()*3-1.5,rate:near(.07),cut:near(.25,5200)});one(pick('right',2),{to:land,at:L+near(.05,.8),pan:.8,g:Math.random()*3-1.5,rate:near(.07),cut:near(.25,3900)});one(pick('stat',2),{to:land,at:L+near(.02,1.6),pan:rnd()*.25,g:Math.random()*3-1.5,rate:near(.06),cut:near(.25,2600)});
      const v=pick('val',2),at=L+near(.06,2.15),g=Math.random()*3-1.5,cut=near(.25,1700);one(v+'L',{to:land,at,pan:-.95,g,rate:h,cut});one(v+'R',{to:land,at,pan:.95,g,rate:h,cut});dip(breeze,.2,.35,.9);dip(dv,.35,.15)},
    // the four movements of the bolt: lifted, back (the case leaves and falls into the snow), forward (a round slides in), down
    bolt(n,at=0){if(!n){[0,.17,.47,.73].forEach((t,i)=>S.bolt(i+1,at+t));return}const k={to:close,at,pan:.16,g:rnd()*.8,rate:near(.03)};one(pick(['up','back','fwd','down'][n-1],2),k);if(n===2){one(pick('ting',3),{to:close,at:at+.135,pan:.4,g:Math.random()*4-2,rate:near(.03)});one(pick('land',2),{to:close,at:at+near(.12,.62),pan:.62,g:Math.random()*4-2,rate:near(.08)})}},
    mag(k,at=0){one(k==='out'?'magout':k==='in'?'magin':'tap',{to:close,at,pan:.05,rate:near(.03)})},click(at=0){one('empty',{to:close,at,pan:.12,rate:near(.03)})},
    // breath: out (then he is still), gasp (too long), in, strain
    breath(k){if(k==='hold')return S.hold(true);if(k==='free'||k==='still')return S.hold(k==='still');const n={out:'out',gasp:'gasp',in:'in',strain:'strain'}[k];if(n)one(n,{to:close,pan:.03,rate:near(.05)});if(k==='gasp')S.hold(false)},
    hold(on){held=!!on;const t=now();hold.frequency.cancelScheduledValues(t);hold.frequency.setTargetAtTime(on?430:TOP,t,on?.16:.22);world.gain.setTargetAtTime(on?.55:1,t,.2)},
    beat(k=1,own=false){if(!own)next=now()+1.5;one('beat',{to:sum,g:20*Math.log10(clamp(k,.05,1)),rate:near(.02)})},
    // what the bullet met, seen now, heard after the way of the sound. pan -1..1 = where in the picture
    hit(kind,m=268,{pan=0,k=1}={},at=0){const n=HIT[kind]||'rock',t=at+heard(m),g=20*Math.log10(clamp(k,.1,1.5));one(n==='sign'?'sign0':/body|snow|rock/.test(n)?pick(n,2):n,{at:t,g,pan:pan*.35,rate:near(n==='sign'?.012:.05),wet:n==='body'?.55:.7});dip(close,.55,.16,.12,Math.max(.01,t-.012));
      if(n==='rock'&&Math.random()<.45)one(pick('rico',2),{at:t+.02,pan:pan*.35+(Math.random()<.5?-.3:.3),rate:near(.12),wet:.5})},
    // their bullet: the snap as it passes, stone or snow beside him, then the rifle itself from the station
    near(k=1,{pan=Math.random()*1.6-.8,kind='stone',report=.4}={}){const g=20*Math.log10(clamp(k,.3,1));one(pick('snap',2),{to:close,pan,g,rate:near(.08)});if(kind==='snow')one(pick('land',2),{to:close,at:.006,pan,g:g+13,rate:near(.2,.8)});else one(pick('chips',2),{to:close,at:.005,pan:pan*.8,g:g-1,rate:near(.1)});
      S.far(0,report);dip(breeze,.35,.2,.5);dip(dv,.6,.1)},
    far(m=0,at=0){one(pick('rep',2),{at:at+heard(m),pan:rnd()*.2,g:Math.random()*4-2,rate:near(.06),wet:.6})},
    // the one shot: everything sinks and gets dull; it comes back when the sound of the hit arrives
    slow(on,back=.62){const t=now(),f=slow.frequency;f.cancelScheduledValues(t);slowed=!!on;if(on){f.setTargetAtTime(520,t+.03,.07);for(const e of live){e.s.playbackRate.cancelScheduledValues(t);e.s.playbackRate.setTargetAtTime(e.rate*.55,t+.03,.06)}}
      else{f.setTargetAtTime(TOP,t+back,.05);for(const e of live){e.s.playbackRate.cancelScheduledValues(t);e.s.playbackRate.setTargetAtTime(e.rate,t,.12)}}}};
  // ---- wind: level and colour follow the gust that is at the ledge now; two ears, a rumble in them, a thin whistle on the suppressor, cloth beside him; small things at the station are heard later
  let W=null,at_=-9,wt=null;const wind=()=>{const L=gain(0,breeze),mk=(n,pan,from)=>{const f=low(900,L),g=gain(0,f);const o=one(n,{loop:true,to:g,pan,from});return o&&{o,f,g}};L.gain.value=0;return{L,a:mk('wind',-.8,0),b:mk('wind',.8,5.4),r:mk('rumble',-.25,0),w:mk('whistle',.3,0)}};
  const set=(p,v,s=.12)=>p.setTargetAtTime(v,now(),s);
  const small=(n,of,g,m,pan)=>one(of>1?pick(n,of):n+'0',{to:breeze,at:heard(m),g:g+rnd()*3,pan,rate:near(.08),wet:.5});
  const told=new Set,guess=(k,g)=>told.has(k)||happen(k,g); // what the list of WINDFAR tells is not made up here as well
  const EV={rope:['rope',3],slap:['rope',3],squeak:['squeak',2],sign:['squeak',2],sheet:['sheet',2],metal:['sheet',2],tarp:['tarp',3],flag:['tarp',3,-3],ice:['ice',3]},
    happen=(kind,g,p)=>{const e=EV[kind];if(e)small(e[0],e[1],g+(e[2]||0),p?Math.hypot(p.x,p.y||0,p.z):270,p?clamp(p.x/Math.hypot(p.x,p.z)*1.6,-.8,.8):rnd()*.5)};
  function air(l,hold_=false,t=now()){const T=now();if(T-at_<.08&&T>=at_)return;const dt=Math.min(.5,Math.max(0,T-at_));at_=T;if(!W)return;
    if(l===null){set(W.L.gain,0,.4);return}set(W.L.gain,T<spoken?.6:1,.25);
    const v=Math.sqrt(press(HERE,t)),lv=Math.max(-8.5,27*Math.log10(Math.max(.2,v))),f=520+2300*Math.pow(v,1.7);
    for(const[k,q,s]of[[W.a,1,1],[W.b,2,-1.5]])if(k){const e=eddy(HERE,t,q);set(k.g.gain,db(-15.5+lv+s+2.6*e));set(k.f.frequency,clamp(f*(1+.3*e),350,9000))}
    if(W.r)set(W.r.g.gain,db(-16+30*Math.log10(Math.max(.2,v))));
    if(W.w){const w=clamp((v-1.08)/.42,0,1);set(W.w.g.gain,w?db(-20)*w*w:0,.3);set(W.w.f.frequency,4000);set(W.w.o.s.playbackRate,.72+.34*v,.25)}
    if(!hold_&&Math.random()<dt*2.6*Math.max(0,v-1.02))one(pick('flap',5),{to:breeze,pan:rnd()*.7,g:-6+6*Math.min(1,v-1)+rnd()*3,rate:near(.15)});
    // the station: the list of WINDFAR (S.events) when it is there, else made from the same gusts
    if(wt!==null&&(t<wt-.01||t>wt+8))due=[];for(let i=due.length-1;i>=0;i--){const d=due[i];d[0]??=t;if(t>=d[0]+d[1])due.splice(i,1)[0][2]()}
    if(wt!==null&&t>wt&&t-wt<1){if(S.events)for(const e of S.events(wt,t)||[]){told.add(EV[e.kind]?.[0]);if((e.k??1)>.2)happen(e.kind,20*Math.log10(clamp(e.k??1,.1,1.4)),e.x===undefined?null:e)}{const P=Math.sqrt(press(THERE,t)),G=gust(THERE,t)*clamp(P*1.3-.35,0,1.15),d=t-wt,r=Math.random;if(r()<d*1.6*Math.max(0,G-.42))guess('rope',-7+8*(G-.4));if(r()<d*.35*Math.max(0,G-.25))guess('squeak',-6);if(r()<d*.5*Math.max(0,G-.6))guess('sheet',-6+8*(G-.6));if(r()<d*.9*Math.max(0,G-.5))guess('tarp',-6+6*(G-.5))}
      if(Math.random()<(t-wt)*.055)guess('ice',rnd()*4)}wt=t;
    if(heart&&T>=next){next=T+.91;S.beat(.8,true)}}
  let voice=null;
  const lines=(n,g,at)=>{const me=voice={},t=now()+at;const b=V[n];if(!b)return;X.decodeAudioData(b.slice(0)).then(b=>{if(voice!==me)return;const s=X.createBufferSource(),v=gain(db(g),dv),a=t-now();s.buffer=b;s.connect(v);s.start(now()+Math.max(0,a),Math.max(0,-a));voice={s}}).catch(()=>console.warn('no sound',n))};
  let counting=null;
  // things of the story that are due later, on the clock of the game: they wait when the game waits, and are forgotten when it goes back
  let due=[],tale=[];const tell=(at,f)=>{if(!at)f();else due.push([wt,at,f])};
  const PLAY={shot:(m,at,k,i)=>S.shot(i),bolt:(m,at)=>S.bolt(0,at),bolt1:(m,at)=>S.bolt(1,at),bolt2:(m,at)=>S.bolt(2,at),bolt3:(m,at)=>S.bolt(3,at),bolt4:(m,at)=>S.bolt(4,at),magout:(m,at)=>S.mag('out',at),magin:(m,at)=>S.mag('in',at),tap:(m,at)=>S.mag('tap',at),
    reload:(m,at)=>{S.mag('out',at);S.mag('in',at+1.3);S.mag('tap',at+1.6);S.bolt(3,at+2);S.bolt(4,at+2.27)},click:(m,at)=>S.click(at),breathout:()=>S.breath('out'),breathin:()=>S.breath('in'),gasp:()=>S.breath('gasp'),strain:()=>S.breath('strain'),hold:()=>S.hold(true),free:()=>S.hold(false),
    beat:(m,at,k)=>S.beat(k),heart:()=>{heart=true},quiet:()=>{heart=false},near:(m,at,k,i)=>S.near(k,i),far:(m,at)=>S.far(m,at),slowon:()=>S.slow(true),slowoff:()=>S.slow(false),
    door:(m,at)=>tell(at,()=>one('door',{at:heard(m),pan:.1,wet:.5})),snowcat:(m,at)=>tell(at,()=>tale.push(one('snowcat',{at:heard(m),pan:.2,wet:.4}))),
    people:(m,at)=>{tell(at,()=>one('cardoor',{at:heard(m),pan:-.05,wet:.5}));tell(at+2.2,()=>{for(const[r,f,p,g]of[[1,0,-.25,0],[.95,6.9,.2,-2]]){const o=one('people',{at:heard(m),loop:true,from:f,pan:p,g,rate:r,wet:.35});if(!o)continue;const v=o.v.gain,l=v.value,t=now()+heard(m);v.setValueAtTime(0,t);v.setTargetAtTime(l*.45,t,1.2);v.setTargetAtTime(l,t+6,9);tale.push(o)}})},
    siren:()=>{heart=false;due=[];for(const o of tale)try{o.s.stop()}catch{}tale=[];S.hush();S.hold(false);if(slowed)S.slow(false,0);one('siren',{to:world})},wipe:()=>one('wipe',{to:close}),
    count:(m,at)=>{const t=now()+at;try{counting?.stop()}catch{}counting=null;if(V.count)X.decodeAudioData(V.count.slice(0)).then(b=>{const s=X.createBufferSource(),a=t-now();s.buffer=b;s.connect(dv);s.start(now()+Math.max(0,a),Math.max(0,-a));counting=s})}};
  Object.assign(S,{ctx:X,air,
    start(){if(!ctx){try{navigator.audioSession.type='playback'}catch{}X.resume();const wake=()=>{if(X.state!=='running'&&!document.hidden)X.resume()};for(const e of['pointerdown','touchend','keydown'])addEventListener(e,wake,{passive:true})}W??=wind()},
    // a spoken line: gives back how many seconds it takes
    say(who,text){S.hush();const l=LINES[who+': '+text];if(!l||!V[l[0]])return 0;lines(l[0],who==='RUTH'?-1:0,.05);spoken=now()+l[1];return l[1]+.05},hush(){try{voice?.s?.stop()}catch{}voice=null;spoken=0},
    play(n,m=0,at=0,k=1,info){if(PLAY[n])PLAY[n](m,at||0,k??1,info||undefined);else if(HIT[n])S.hit(n,m,{k:k??1,...info},at||0)}});
  return S;
}
