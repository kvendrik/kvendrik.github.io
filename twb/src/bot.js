// A scripted player who steers the scope like a hand would. For tests and for recording: in the browser with view/play.html?bot=1, without pictures with tools/play-test.mjs
import {UNIT,anglesTo} from './play.js';
// a player who steers the scope: moves it at most `speed`, holds mark k on the thing, holds his breath, fires when it lies on it
const at=(x,y,z)=>({x,y,z});
export function player(G,{react=.35,speed=.05,off=.0009}={}){let since=0,last='';return{dt:0,go(name,k,dt,{y=1.15,fire=true,point=null}={}){const m=G.M.list.find(m=>m.name===name),h=m&&m.where(G.t+.35);const p=point||(m?at(h.x,(m.opt.roof?G.roofY:G.M.ground(h.x,h.z))+y,h.z):G.target(name));const[yw,pt]=anglesTo(G.view.p,p),w=yw+k*UNIT,d=[w-G.look.yaw,pt-G.look.pitch],l=Math.hypot(...d),s=Math.min(1,speed*dt/Math.max(l,1e-9)*(1+l*20));if(name+k!==last){last=name+k;since=0}since+=dt;
  const a=G.aimDir(),e=[Math.atan2(-a.x,-a.z)-w,Math.asin(a.y)-pt];if(fire&&since>react&&Math.hypot(...e)<off)G.fire();return{dx:d[0]*s,dy:d[1]*s,hold:l<.004}}}}
const names=['stove','talk1','talk2','pot','slip','pack','pockets','wall'];
export const good=(G,p,dt)=>{const s=G.state,m=s.mark;if(G.locked)return{};switch(s.beat){case'sign':return p.go('sign',0,dt);case'sign2':case'sign3':return p.go('sign',m||1,dt,{fire:!!m});
  case'search':{p.i=(p.i||0)+dt;return p.go(names[Math.floor(p.i/1.6)%8],0,dt,{fire:false})}case'roof':{const r=G.M.list.find(m=>m.name==='roof');return/roof guard/.test(s.task)&&r&&!r.fallen?p.go('roof',m||2,dt,{fire:!!m&&G.depth(r)>4.6}):{}}
  case'out':{const g=G.garrow;return G.t>g.times?.door+9||G.t>P0(G)+12?p.go('garrow',m||1,dt,{fire:!!m&&G.t>g.times.flame+1}):{}}
  case'alarm':{const A=G.alarm.car,N=G.M.map,o=A.filter(m=>!m.fallen).sort((a,b)=>a.where(G.t).x-b.where(G.t).x)[0];return o?p.go(o.name,m||1,dt,{fire:!!m,y:.95}):{}}}};const P0=G=>G.garrow?.times?.door||1e9;
