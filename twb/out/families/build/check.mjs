// numbers and a jump back: sh tools/heavy.sh node out/families/build/check.mjs
import {createRequire} from 'node:module';import {serve} from '../../../tools/serve.mjs';const {chromium}=createRequire(import.meta.url)('playwright');
const s=await serve(),br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await br.newPage({viewport:{width:640,height:360}}),T0=Date.now(),log=(...a)=>console.log(((Date.now()-T0)/1000).toFixed(0)+'s',...a);
p.on('pageerror',e=>{log('ERR',e.message);process.exit(1)});p.on('console',m=>{if(m.type()==='error')log('error',m.text().slice(0,300))});
await p.goto(`http://127.0.0.1:${s.port}/view/play.html?gl=1&dpr=1&tex=512&test=1&from=families&bot=1&lazy=1`);await p.waitForFunction('window.READY===true',null,{timeout:150e3});log('loaded');
const run=(b,plus)=>p.evaluate(([b,plus])=>{let n=0;while(G.state.beat!==b&&n<30*300){STEP();n++}STEP(1/30,{},Math.round(plus*30))},[b,plus]),back=to=>p.evaluate(to=>{G.state.fail={to,text:'test'};G.again();STEP(1/30,{},3)},to);
// built in pieces? (lazy=1): what each piece costs, and how long the whole takes at 30 pictures a second
log('at the start built:',await p.evaluate(()=>X.ready),'pieces',await p.evaluate(()=>X.cost.length));
await p.evaluate(async()=>{X.need();let n=0;while(!X.ready&&n<3000){X.build(4);n++;await new Promise(r=>setTimeout(r,8))}window.PICS=n});
log(JSON.stringify(await p.evaluate(()=>{const o={};X.cost.forEach(([k,v,at],i)=>(o[k]??=[]).push([v,i]));return{pictures:PICS,...Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{pieces:v.length,ms:Math.round(v.reduce((a,b)=>a+b[0],0)),longest:v.sort((a,b)=>b[0]-a[0]).slice(0,6).map(x=>x.join('#')).join(' ')}]))}})));
log(JSON.stringify(await p.evaluate(()=>{const H=X.H,cost=[];for(let t=0;t<42;t+=1/30){const a=performance.now();H.set(t,37);cost.push(performance.now()-a)}cost.sort((a,b)=>a-b);let tri=0,n=0;H.root.traverse(o=>{if(o.isMesh){n++;tri+=(o.geometry.index?.count||0)/3*(o.geometry.instanceCount||1)}});H.set(-1);
  return{people:H.L.length,triangles:tri,draws:n,more:['room','glass'].map(k=>H[k].geometry.index.count/3),leaves:H.car.counts,msPicture:{median:cost[cost.length>>1].toFixed(2),p95:cost[cost.length*.95|0].toFixed(2),max:cost.pop().toFixed(1)}}})));
const st=()=>p.evaluate(()=>{PIC();return JSON.stringify({beat:G.state.beat,t:+G.t.toFixed(1),people:X.H.root.visible,glass:X.G?.glass.visible,sun:X.Q.at(G.t)>50?'none':+X.Q.at(G.t).toFixed(2),glare:+G.glare.toFixed(2),room:X.H.room.visible,info:R.info.render.triangles+' tris '+R.info.render.drawCalls+' draws'})});
await run('families',14);log('families+14',await st());for(const to of['wait','roof','out','search']){await back(to);log('back to',to,await st())}
await back('wait');await run('window',7);log('window+7',await st());await run('out',1);log('out+1',await st());await run('families',20);log('families+20',await st());
log(JSON.stringify(await p.evaluate(()=>X.H.L.filter(m=>m.on).length)));await br.close();s.close();process.exit(0);
