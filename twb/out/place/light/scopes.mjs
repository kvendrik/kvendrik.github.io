// the views through the scope in one browser start: [ALT=src/ledge.js=/path/other.js] node out/place/light/scopes.mjs <folder> <WxH> "<extra query>" from:name,name+seconds,... ...      name = sign flag roof terrace door nextcar window ... (targets of src/play.js), fast = its angle; name@fov other angle
import {createRequire} from 'node:module';import fs from 'node:fs';import {serve} from '../../../tools/serve.mjs';const {chromium}=createRequire(import.meta.url)('playwright');
const [dir,size,extra,...L]=process.argv.slice(2),[w,h]=size.split('x').map(Number),s=await serve();fs.mkdirSync(dir,{recursive:true});const T0=Date.now(),el=()=>((Date.now()-T0)/1000).toFixed(0)+'s';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info']});
for(const job of L){const[k,ts]=job.split(':'),p=await br.newPage({viewport:{width:w,height:h}});
  await p.addInitScript({path:new URL('../../../tools/card.js',import.meta.url).pathname});p.on('pageerror',e=>console.log(k,'ERR',e.message,(e.stack||'').split('\n').slice(0,4).join(' < ')));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall/.test(m.text()))console.log(k,m.type(),m.text().slice(0,300))});
  for(const x of(process.env.ALT||'').split(',').filter(Boolean)){const[u,f]=x.split('=');await p.route('**/'+u+'*',r=>r.fulfill({body:fs.readFileSync(f),contentType:'text/javascript'}))}
  await p.goto(`http://127.0.0.1:${s.port}/view/play.html?gl=1&dpr=1&test=1&from=${k}${extra}`);await p.waitForFunction('window.READY===true',null,{timeout:200e3});console.log(k,'loaded',el());
  for(const x of ts.split(',')){let[n,sec='2.5']=x.split('+'),fov;[n,fov]=n.split('@');const f=`${dir}/${k}_${n}${fov?'_'+fov:''}.jpg`;
    const d=await p.evaluate(async([n,sec,fov])=>{if(n!=='as'){G.W.look(n,.1);if(fov){const F=G.FOV[n];G.FOV[n]=+fov;G.W.look(n,.1);G.FOV[n]=F}}STEP(1/30,{},Math.round(sec*30));return PIC()},[n,+sec,fov]);
    fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'));console.log(k,x,el(),await p.evaluate(()=>JSON.stringify({draw:R.info.render&&{calls:R.info.render.drawCalls,tris:R.info.render.triangles},b:G.state.beat,t:+G.t.toFixed(1)})))}
  await p.close()}
await br.close();s.close();process.exit(0);
