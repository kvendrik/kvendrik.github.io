// The man behind the rifle, in numbers: how his breath, his heart, his muscles, the wind, the kick and the work at the bolt move the scope. Used by play.js.
// Plain numbers, no page, no three.js. Angles in radians (1e-3 = one milliradian = 27 cm at the station), time in seconds of the game. All numbers with their reasons: out/shot/NOTES.md
//   const A=marksman({tell}); every picture: A.step(dt,{t,hold,stress,gust,push,turn:[yaw,pitch] per second,fov});  A.x, A.y (add to where he aims; +x = to the LEFT like a yaw, +y = up)
//   A.shot(), A.bolt('up'|'back'|'forward'|'down'|'end'|'out'|'in'|'tap'), A.near(k,side);   A.look = what the eye sees of it (scope-lines.js)
// What can be tuned in the Studio (Sniper, Tune, then Copy edits): 1 = as made, 2 = twice as much; boltPause, holdBreath and catchBreath are seconds. FEELS = smallest, largest, step
export const FEEL={kickUp:1,kickSide:1,kickTwist:1,kickBack:1,kickSettle:1,boltPause:.55,boltSpeed:1,boltSwing:1,breathSwing:1,slowDrift:1,tremor:1,heartbeat:1,gustPush:1,holdBreath:5,catchBreath:3};
export const FEELS={kickUp:[0,2.5,.01],kickSide:[0,3,.01],kickTwist:[0,3,.01],kickBack:[0,2.5,.01],kickSettle:[.5,1.8,.01],boltPause:[.2,1.2,.01],boltSpeed:[.6,1.6,.01],boltSwing:[0,2.5,.01],breathSwing:[0,2.5,.01],slowDrift:[0,3,.01],tremor:[0,3,.01],heartbeat:[0,3,.01],gustPush:[0,3,.01],holdBreath:[2,10,.1],catchBreath:[1,8,.1]};
const mr=1e-3,PI2=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),soft=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},near=(dt,tau)=>1-Math.exp(-dt/tau);
const wob=(t,s,f=1)=>Math.sin(t*f*1.7+s*12.9)*.5+Math.sin(t*f*2.9+s*4.7+1.3)*.3+Math.sin(t*f*5.3+s*7.1+.4)*.2;
// a weight on a spring: w = how fast (radians a second), z = how soon it stops swinging
const spring=(w0,z,kick)=>({x:0,v:0,to:0,step(h){const w=kick?w0*FEEL.kickSettle:w0;this.v+=(w*w*(this.to-this.x)-2*z*w*this.v)*h;this.x+=this.v*h}});
// one breath: in (0 to .36), out (to .70), rest (to 1): in the rest the scope stands almost still, that is the moment to shoot
const lung=p=>p<.36?soft(p/.36):p<.70?1-soft((p-.36)/.34):0;

export function marksman({tell=()=>{},seed=1}={}){let rs=seed*7919+13;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647;
  const S={pitch:spring(27,.50,1),yaw:spring(25,.48,1),cant:spring(21,.34,1),back:spring(8.5,.85,1),side:spring(8,.9,1),eyeX:spring(15,.62),eyeY:spring(15,.62),far:spring(13,.72),dx:spring(13,.62),dy:spring(13,.62),turn:spring(11,.60),wind:spring(9,.35)},all=Object.values(S);
  const A={x:0,y:0,air:1,hold:false,out:false,still:0,heart:0,stress:0,look:{cant:0,roll:0,ex:0,ey:0,far:0,dark:0,beat:0,rx:0,ry:0,zoom:1,strain:0}};
  let ph=.72,vol=0,deep=1,rate=1,since=0,told=0,beat=0,last=9,shake=0,buzz=0,tired=0;
  A.step=(dt,{t=0,hold=false,stress=0,gust=0,level=1,e1=0,e2=0,turn=[0,0],fov=3}={})=>{
    // ---- breath: held for five seconds at most, then he has to breathe, deep and fast, and it needs a few seconds until he is calm again
    const want=hold&&!A.out;if(want&&!A.hold){since=0;told=0;tell('breathout')}
    if(!want&&A.hold){if(A.out||told>=1)tell('free');tell(A.out?'gasp':'breathin');ph=.36*clamp(vol,0,1);if(A.out){deep=2.1;rate=1.9;tired=1}else if(since>1.5)deep=Math.max(deep,1.25)}
    A.hold=want;since+=dt;A.air=clamp(A.air+(want?-dt/FEEL.holdBreath:dt/FEEL.catchBreath),0,1);if(A.air<=0)A.out=true;if(A.air>.6)A.out=false;
    if(want){if(told<1&&since>.6){told=1;tell('hold')}if(told<2&&A.air<.24){told=2;tell('strain')}vol+=(0-vol)*near(dt,.16)}
    else{const p0=ph;ph+=dt/4.4*rate;if(ph>=1)ph-=1;vol=lung(ph)*deep;deep+=(1-deep)*near(dt,2.4);rate+=(1+.18*stress-rate)*near(dt,2.2);tired*=Math.exp(-dt/1.6);if(p0<.04&&ph>=.04)tell('in');if(p0<.38&&ph>=.38)tell('out')}
    A.still+=((want?1:0)-A.still)*near(dt,want?.20:.30);const s=A.still,strain=A.look.strain+=((want?soft((.24-A.air)/.24):0)-A.look.strain)*near(dt,.12);
    const u=Math.min(1,ph/.70),bx=(.30*vol+(want?0:.20*Math.sin(4*Math.PI*u)*(ph<.70?1:0)*deep))*(1-s)*mr*FEEL.breathSwing,by=-1.30*vol*mr*(1-.6*s)*FEEL.breathSwing; // breathing in lifts the stock: the muzzle dips; a slanting eight
    // ---- heart: the pulse in cheek and shoulder ticks the scope upwards. 66 a minute, up to 96 when Garrow stands there
    A.stress+=(stress-A.stress)*near(dt,1.4);beat+=dt*(66+26*A.stress+(want?6*(1-A.air):0)+14*tired)/60;last+=dt;if(beat>=1){beat-=1;last=0;tell('beat',clamp(.35*s+.55*A.stress+.5*strain,0,1))}
    const tick=(q,w)=>q<=0?0:q/w*Math.exp(1-q/w),pulse=tick(last,.055)+.38*tick(last-.21,.07),pk=(.10+.05*A.stress+.05*s+.16*strain+.08*tired)*mr*FEEL.heartbeat;A.heart=pulse;
    // ---- muscles: a slow drift and a fine tremor; both almost vanish while he holds his breath, and come back worse at the end of it
    const d=(1-.90*s+.75*strain+.8*tired)*FEEL.slowDrift,tr=(.028-.014*s+.16*strain+.05*tired)*mr*FEEL.tremor,dx=.40*wob(t,40,.55)*d*mr,dy=.30*wob(t,41,.47)*d*mr,q=wob(t*9,3)*.5+Math.sin(t*52+Math.sin(t*3.1)*2)*.5,q2=wob(t*8.3,7)*.5+Math.sin(t*57+1+Math.sin(t*2.7)*2)*.5;
    // ---- the gust that passes over the ledge leans on rifle and shoulder: slowly to the right, and it shivers. (yaw to the right is negative)
    S.wind.to=gust*level*.5*mr;const wk=(1-.45*s)*FEEL.gustPush,wx=-(S.wind.x*.55+.20*gust*level*e1*mr)*wk,wy=(.16*gust*level*e2*mr)*wk;
    // ---- kick, bolt, bullets that strike beside him. Small steps, so that it is the same at 30 and at 120 pictures a second
    S.turn.to=clamp(-turn[0]/Math.max(.01,fov*Math.PI/180)*.055,-.16,.16);S.eyeX.to=S.turn.x;S.eyeY.to=clamp(-turn[1]/Math.max(.01,fov*Math.PI/180)*.055,-.16,.16)+.012*vol;
    const n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;if(dt>0)for(let i=0;i<n;i++)for(const k of all)k.step(h);
    shake*=Math.exp(-dt*13);buzz+=dt;const sh=shake*Math.sin(buzz*171)*mr,sh2=shake*Math.sin(buzz*143+1)*mr;
    A.x=bx+dx+q*tr+pulse*pk*-.25+wx+S.yaw.x+S.side.x+S.dx.x*mr+sh2*.6;A.y=by+dy+q2*tr+pulse*pk+wy+S.pitch.x+S.back.x+S.dy.x*mr+sh;
    const L=A.look;L.cant=S.cant.x+.0022*wob(t,12,.4)*(1-.7*s);L.roll=S.cant.x*-.16;L.ex=S.eyeX.x+.010*wob(t,21,.5)*(1-.6*s);L.ey=S.eyeY.x+.010*wob(t,22,.45)*(1-.6*s)+pulse*.006*(s+A.stress);L.far=S.far.x;L.dark=s;L.beat=pulse;L.rx=clamp(S.eyeX.x,-1,1)*.03;L.ry=clamp(S.eyeY.x,-1,1)*.03;L.zoom=(1-.045*soft(s))*(1+.05*S.far.x);return A};
  // the shot: the scope leaps up in 45 thousandths of a second, falls back by its own weight a little too far, and stands again when the bullet arrives (.35 s)
  A.shot=()=>{const F=FEEL,r=.85+.3*rnd();S.pitch.v+=.50*r*F.kickUp;S.yaw.v+=(rnd()-.72)*.17*F.kickSide;S.cant.v+=(.55+.35*rnd())*(rnd()<.8?1:-1)*F.kickTwist;S.back.v+=.0125*F.kickUp;S.side.v+=(rnd()-.65)*.010*F.kickSide;S.eyeY.v+=11.5*F.kickBack;S.eyeX.v+=(rnd()-.5)*4.5*F.kickBack;S.far.v+=8.5*F.kickBack;shake=1.1*F.kickBack};
  // the bolt: every movement has its push, its turn of the rifle (cant) and the way the scope wanders off meanwhile (milliradians)
  const B={up:[.030,.012,.55,[.55,-.35],-.0095],back:[-.028,-.010,-.10,[-.95,.80],-.0075],forward:[.020,.008,.12,[-.35,-.85],-.0040],down:[-.034,-.012,-.62,[.20,-.40],.0035],end:[0,0,0,[0,0],0],out:[.020,-.030,.40,[1.3,-1.5],.017],grab:[0,0,0,[1.7,-1.1],.012],in:[.075,.022,-.55,[.7,-.3],-.004],tap:[.060,0,-.30,[.4,-.2],0]};
  A.bolt=k=>{const b=B[k];if(!b)return;const f=FEEL.boltSwing,r=(.85+.3*rnd())*f;S.pitch.v+=b[0]*r;S.yaw.v+=b[1]*r;S.cant.v+=b[2]*.5*r;S.dx.to=b[3][0]*f;S.dy.to=b[3][1]*f;S.cant.to=b[4]*f;S.far.v+=k==='back'?1.5:k==='forward'?-1.0:k==='in'?1.2:0;S.eyeX.v+=k==='back'?-1.2:k==='down'?.8:0;if(k==='down'||k==='in'||k==='tap'||k==='back')shake=Math.max(shake,.16)};
  // a bullet strikes the rock beside him: he flinches
  A.near=(k,side)=>{S.pitch.v+=(.06+.09*rnd())*k;S.yaw.v+=-side*(.05+.09*rnd())*k;S.cant.v+=side*.5*k;S.eyeY.v+=(rnd()-.3)*5*k;S.eyeX.v+=side*4*k;S.far.v+=3.5*k;shake=Math.max(shake,.7*k);deep=Math.max(deep,1+.5*k)};
  A.calm=()=>{for(const k of all)k.x=k.v=k.to=0;shake=0};
  return A}
