// The whole mission with the real station, the real schedules of the men, wind, sway, flight and walls, but without pictures: node tools/play-test.mjs [v]
import {P,fake} from '../test/scene.mjs';import * as THREE from 'three/webgpu';import {play} from '../src/play.js';import {player,good} from '../src/bot.js';
const eye=new THREE.Vector3(.03,.22,-.63),V=process.argv.includes('v');P.root.updateWorldMatrix(true,true);
export function run(act,{max=700,seed=1,from='sign'}={}){const M=fake();const G=play({P,M,eye,seed,from});const pl=player(G),fails=[],log=[];let last='',lt=0,said='';G.start();const t0=G.t,dt=1/30;let slow=0;
  while(G.t-t0<max){const s=G.state;if(s.fail){if(fails.at(-1)!==s.fail){fails.push(s.fail);G.fails=fails.length;lt=G.t;if(V)console.log((G.t-t0).toFixed(1).padStart(6),'  FAIL',s.fail.text)}if(G.t-lt>2.5)G.again();G.update(dt);continue}
    const n=G.gun.shots,i=act(G,pl,dt)||{},a=performance.now();G.update(dt,i);slow=Math.max(slow,performance.now()-a);const k=s.beat+s.task;if(k!==last){last=k;log.push(s.beat);if(V)console.log((G.t-t0).toFixed(1).padStart(6),s.beat.padEnd(8),'mark',s.mark,'|',s.task.replace(/\n/g,' / '))}
    if(V&&G.last!==G.seenLast){G.seenLast=G.last;console.log((G.t-t0).toFixed(1).padStart(6),'   hits',G.last?.what)}if(s.done)return{ok:true,time:G.t-t0,fails,shots:G.gun.shots,slow,G}}
  return{ok:false,at:G.state.beat,time:max,fails,shots:G.gun.shots,slow,G}}
if(process.argv[1].endsWith('play-test.mjs')){let bad=0;const test=(n,f,ok,o)=>{const a=performance.now(),r=f(),g=ok(r);if(!g)bad++;console.log(g?'ok  ':'FAIL',n.padEnd(46),r.ok?`end after ${Math.floor(r.time/60)}:${String(Math.round(r.time%60)).padStart(2,'0')}`:'stopped in '+r.at,'| shots',r.shots,'| slowest step',r.slow.toFixed(0),'ms |',r.fails.map(f=>f.text.split('.')[0]).join(' / ')||'no failures',`(${((performance.now()-a)/1000).toFixed(1)} s)`)};
  const w=process.argv.find(a=>/^\d+$/.test(a));
  test('a good player',()=>run(good,{seed:+(w||1)}),r=>r.ok&&!r.fails.length);
  if(!V){test('the same, other luck',()=>run(good,{seed:9}),r=>r.ok);}
  // the wrong things, once each: does the right sentence come, and does it go on from the right place with the men where they should be?
  const wrong=(beat,name,when=()=>true,o={})=>{return(G,p,dt)=>{const s=G.state;return!G.fails&&s.beat===beat&&!G.locked&&when(G)?p.go(name,s.mark||1,dt,{fire:!!s.mark,...o}):good(G,p,dt)}};
  const one=(re,to)=>r=>r.ok&&r.fails.length>0&&re.test(r.fails[0].text)&&r.fails.slice(1).every(f=>/hit the cable car/.test(f.text))&&(!to||r.fails[0].to===to);
  if(!V){test('shoots a man before the sign',()=>run(wrong('sign','talk1')),one(/gave you away/,'sign'));
  test('shoots the man who slips',()=>run(wrong('search','slip')),one(/not Garrow/,'search'));
  test('shoots the next cable car',()=>run(wrong('search','window')),one(/hit the cable car/,'search'));
  test('shoots the roof guard at the edge',()=>run(wrong('roof','roof',G=>G.depth(G.M.list.find(m=>m.name==='roof'))<2&&/roof guard/.test(G.state.task))),one(/saw him fall/,'roof'));
  {test('never shoots the roof guard, then does',()=>run((G,p,dt)=>{const k=G.fails;return G.state.beat==='roof'&&!k?{}:good(G,p,dt)}),one(/guard saw you/,'roof'))}
  test('shoots a man while waiting',()=>run(wrong('wait','stove')),one(/gave you away/,'wait'));
  test('shoots one of the two at the door',()=>run(wrong('out','with1',G=>G.t>G.garrow?.times.door+12)),one(/doesn't bend/,'out'));
  test('shoots Garrow while he walks',()=>run((G,p,dt)=>G.state.beat==='out'&&G.t>(G.garrow?.times.door||1e9)+16?p.go('garrow',G.state.mark||1,dt,{fire:!!G.state.mark,y:1.1}):good(G,p,dt)),r=>r.ok);
  {test('waits until he waves',()=>run((G,p,dt)=>{const k=G.fails;return G.state.beat==='out'&&!k?{}:good(G,p,dt)}),one(/Garrow waved/,'out'))}
  {test('misses Garrow and lets him go',()=>run((G,p,dt)=>{const s=G.state,k=G.fails;if(s.beat==='out'&&!k&&G.garrow&&G.t>G.garrow.times.flame+1){if(G.gun.shots===G.k0||G.k0===undefined){G.k0??=G.gun.shots;return p.go('garrow',s.mark+1.4,dt,{fire:!!s.mark})}return{}}return good(G,p,dt)}),one(/got away/,'out'))}
  {test('lets a man reach the cable car',()=>run((G,p,dt)=>{const k=G.fails;return G.state.beat==='alarm'&&!k?{}:good(G,p,dt)}),one(/reached the families/,'alarm'))}}
  process.exit(bad?1:0)}
