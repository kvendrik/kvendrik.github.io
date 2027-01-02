// Scripted players run through the whole mission in a pretend world (no pictures): node tools/mission-test.mjs [v = print one full run]
import {mission,MEN} from '../src/mission.js';
const NAMES=['stove','talk1','talk2','pot','slip','pack','pockets','wall'];
function world(){let L=2,from=2,to=2,a=0,d=1,now=0,part=0;const w={calls:[],tick(t){now=t;L=from+(to-from)*Math.min(1,Math.max(0,d?(t-a)/d:1))},
  level:()=>L,wind(l,s){from=L;to=l;a=now;d=s;if(!s)L=l},look(n){w.calls.push('look '+n)},men(k,t){w.calls.push('men '+k);if(k==='roof')part=t},
  garrow:t=>w.G={stops:t+23,lighter:t+27,flame:t+34,wave:t+34+40},flee:t=>t+20,alarm:t=>({car:['a','b','c','d','e'],reach:[49,60,70,80,90].map(x=>t+x)}),
  roofBack:t=>Math.floor((t-part)/28),edge:t=>(t-part)%28<21}; return w}
// a player: act(state,w,t) gives null or {aim:'sign'|'roof'|'garrow'|'other'|'car'|<name>, mark}: he holds that mark on the thing. A shot takes 2 s to get ready
function run(act,{max=900,verbose=false}={}){const W=world(),G=mission(W),log=[],fails=[];let t=118,ready=0,last='',said='';W.tick(t);G.start('sign',t);
  while(t<118+max){t+=.05;W.tick(t);const s=G.state,a=act(s,W,t,t>ready)||{};
    if(s.fail){if(fails.at(-1)?.at!==s.fail.at){fails.push(s.fail);if(verbose)console.log(t.toFixed(1),'   FAIL',s.fail.text,'->',s.fail.to)}if(t-s.fail.at>3){G.again();ready=t+1}G.update(.05,{});continue}
    if(a.aim&&t>ready&&!s.locked){ready=t+2;const on=Math.abs((a.mark||0)-W.level())<.3,h=a.aim;G.shot(!on?{what:'snow',near:true}:h==='sign'?{what:'sign'}:h==='car'?{what:'car'}:{what:'man',man:{name:h,roof:h==='roof',garrow:h==='garrow'},edge:h==='roof'&&W.edge(t)})}
    G.update(.05,{seen:a.seen||[]});const line=s.beat+'|'+s.task;if(line!==last){last=line;log.push([+t.toFixed(1),s.beat]);if(verbose)console.log(t.toFixed(1).padStart(6),s.beat.padEnd(9),'mark',s.mark,'|',s.task.replace(/\n/g,' / '))}
    if(verbose&&s.text&&s.text!==said)console.log('              ',s.who+':',s.text);said=s.text;if(s.done)return{ok:true,time:t-118,log,fails,W}}
  return{ok:false,at:G.state.beat,time:t-118,log,fails,W}}
const lit=s=>s.mark; // holds the mark that is lit; no mark lit = waits
const good=(s,W,t)=>{switch(s.beat){case'sign':return t>132?{aim:'sign',mark:0}:null;case'sign2':case'sign3':return lit(s)&&t%1<.06?{aim:'sign',mark:lit(s)}:null;
  case'search':return{seen:NAMES.slice(0,Math.floor((t%40)/2))};case'roof':return s.mark&&/roof guard/.test(s.task)&&!W.edge(t)?{aim:'roof',mark:s.mark}:null;
  case'out':return t>W.G.flame+2&&s.mark===1?{aim:'garrow',mark:1}:null;case'alarm':{if(!s.mark)return null;const m=/: (\d) to go/.exec(s.task);return m&&Math.floor(t)%7===0?{aim:'abcde'[5-m[1]],mark:s.mark}:null}}};
const V=process.argv[2]==='v';let bad=0;const test=(n,r,ok)=>{const good_=ok(r);if(!good_)bad++;console.log(good_?'ok  ':'FAIL',n.padEnd(58),r.ok?`end after ${Math.floor(r.time/60)}:${String(Math.round(r.time%60)).padStart(2,'0')}`:'stopped in '+r.at,'| failures:',r.fails.map(f=>f.text.split('.')[0]).join(' / ')||'none')};
const once=(beat,what)=>{let done=false;return(s,W,t,can)=>{if(s.beat===beat&&!done&&!s.fail){if(!can)return null;const x=typeof what==='function'?what(s,W,t):what;if(x){done=true;return x}return null}return good(s,W,t)}};
test('does everything right',run(good,{verbose:V}),r=>r.ok&&!r.fails.length);
test('holds mark 2 at once, never misses the sign',run((s,W,t)=>s.beat==='sign'&&t>121?{aim:'sign',mark:2}:good(s,W,t)),r=>r.ok&&!r.fails.length&&!r.log.some(l=>l[1]==='sign2'));
test('shoots a man before the sign',run(once('sign',{aim:'talk1',mark:2})),r=>r.ok&&r.fails.length===1&&r.fails[0].to==='sign');
test('shoots a man during the second sign shot',run(once('sign2',s=>s.mark===2&&{aim:'talk1',mark:2})),r=>r.ok&&r.fails.length===1&&r.fails[0].to==='sign');
test('shoots the man who slips',run(once('search',s=>s.mark&&{aim:'slip',mark:s.mark})),r=>r.ok&&r.fails.length===1&&r.fails[0].to==='search');
test('shoots a man while they look at the door',run(once('door',s=>s.mark&&{aim:'pot',mark:s.mark})),r=>r.ok&&r.fails.length===1&&r.fails[0].to==='search');
test('hits the cable car',run(once('search',s=>s.mark&&{aim:'car',mark:s.mark})),r=>r.ok&&r.fails.length===1&&/cable car/.test(r.fails[0].text));
test('looks at nobody in the search: goes on after 24 s',run((s,W,t)=>s.beat==='search'?{}:good(s,W,t)),r=>r.ok&&!r.fails.length);
test('shoots the roof guard at the edge',run(once('roof',(s,W,t)=>s.mark&&W.edge(t)&&{aim:'roof',mark:s.mark})),r=>r.ok&&r.fails.length===1&&/saw him fall/.test(r.fails[0].text)&&r.fails[0].to==='roof');
{let n=0;test('never shoots the roof guard the first time',run((s,W,t)=>{if(s.beat==='roof'&&!s.fail&&n===0)return null;if(s.fail&&s.beat==='roof')n=1;return good(s,W,t)}),r=>r.ok&&r.fails.length===1&&/The guard saw you/.test(r.fails[0].text))}
test('shoots a man while waiting',run(once('wait',s=>s.mark&&{aim:'talk1',mark:s.mark})),r=>r.ok&&r.fails.length===1&&r.fails[0].to==='wait');
test('shoots at the car window with the woman and the boy',run(once('window',s=>s.mark&&{aim:'car',mark:s.mark})),r=>r.ok&&r.fails.length===1&&r.fails[0].to==='wait');
test('shoots one of the two who come out with him',run(once('out',(s,W,t)=>t>W.G.stops&&s.mark&&{aim:'with1',mark:s.mark})),r=>r.ok&&r.fails.length===1&&/bend/.test(r.fails[0].text)&&r.fails[0].to==='out');
test('shoots Garrow while he walks',run((s,W,t)=>s.beat==='out'&&t>W.G.stops-10&&s.mark?{aim:'garrow',mark:s.mark}:good(s,W,t)),r=>r.ok&&!r.fails.length);
{let miss=0;test('misses Garrow once, then hits him running',run((s,W,t)=>{if(s.beat==='out'&&t>W.G.flame+2&&!miss){miss=1;return{aim:'garrow',mark:0}}if(s.beat==='out'&&miss)return s.mark?{aim:'garrow',mark:s.mark}:null;return good(s,W,t)}),r=>r.ok&&!r.fails.length)}
{let miss=0;test('misses Garrow and lets him go',run((s,W,t)=>{if(s.beat==='out'&&!miss&&t>W.G.flame+2){miss=1;return{aim:'garrow',mark:0}}if(s.beat==='out'&&miss===1){if(s.fail)miss=2;return null}return good(s,W,t)}),r=>r.ok&&r.fails.length===1&&/got away/.test(r.fails[0].text)&&r.fails[0].to==='out')}
{let w=0;test('waits until he waves',run((s,W,t)=>{if(s.beat==='out'&&!w){if(s.fail)w=1;return null}return good(s,W,t)}),r=>r.ok&&r.fails.length===1&&/Garrow waved/.test(r.fails[0].text)&&r.fails[0].to==='out')}
{let w=0;test('lets a man reach the car',run((s,W,t)=>{if(s.beat==='alarm'&&!w){if(s.fail)w=1;return null}return good(s,W,t)}),r=>r.ok&&r.fails.length===1&&/reached the families/.test(r.fails[0].text)&&r.fails[0].to==='alarm')}
test('shoots at the men of the truck too: nothing happens',run(once('alarm',s=>s.mark&&{aim:'truck1',mark:s.mark})),r=>r.ok&&!r.fails.length);
{let s0=1;const rnd=()=>(s0=(s0*16807)%2147483647)/2147483647,all=['sign','car','roof','garrow','talk1','with1','a','b','c','d','e'];test('shoots wildly at anything for 15 minutes: never breaks',run(()=>rnd()<.02?{aim:all[Math.floor(rnd()*all.length)],mark:Math.floor(rnd()*3)}:{seen:NAMES}),()=>true)}
console.log(bad?bad+' went wrong':'all as they should');process.exit(bad?1:0);
