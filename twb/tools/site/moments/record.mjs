// Records the moments for phones, picture by picture, from the page itself (moment.html?rec=1), so that it can be done again after every release:
//   sh tools/site/moments/put.sh tools/site/moments/www/twb                                       the page beside the packed game
//   sh tools/heavy.sh node tools/site/moments/record.mjs tools/site/moments/www shot-kick ...    pictures for about a minute, then it stops (end 3 = more to do: call it again, it goes on where it was)
//   sh tools/heavy.sh node tools/site/moments/record.mjs tools/site/moments/www --sound hit-sign ...   what is heard (node sound.mjs does the mixing)
//   node tools/site/moments/clip.mjs [name ...]                                                   mp4, preview picture and index.json in tools/site/site/clips
// The opening is drawn like the game draws it on a phone (no smoothing samples, 85 % of the size): 0.8 s a picture instead of 1.4 s. FULL=1: like on a computer.
// SEC=60 seconds of drawing for one call, TRY=8 only every 8th picture into tmp/try (to look whether the moment is right)
import {createRequire} from 'node:module';import fs from 'node:fs';import {fileURLToPath} from 'node:url';import {site} from './serve.mjs';const {chromium}=createRequire(import.meta.url)('playwright');
const HERE=fileURLToPath(new URL('.',import.meta.url)),args=process.argv.slice(2),root=args.shift(),only=args.includes('--sound'),ids=args.filter(a=>a!=='--sound'),LIST=JSON.parse(fs.readFileSync(HERE+'moments.json')),SEC=+process.env.SEC||60,TRY=+process.env.TRY||0,T0=Date.now(),el=()=>((Date.now()-T0)/1e3).toFixed(0)+'s';
const s=await site(root),br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let drawn=0,more=false;
const DIR=id=>HERE+(TRY?'tmp/try/':'tmp/')+id+'/',pad=i=>String(i).padStart(4,'0')+'.jpg',left=m=>{const n=Math.round((m.sec||m.to-m.from)*(m.fps||24)),L=[];for(let i=0;i<n;i+=TRY||1)if(!fs.existsSync(DIR(m.id)+pad(i)))L.push(i);return L};
let page=null; // all moments of the opening are drawn by one page: it shows any second
for(const id of ids){const m=LIST.find(x=>x.id===id);if(!m){console.log('no',id);continue}const L=only?[]:left(m);if(!only&&!L.length)continue;if(!only&&drawn&&(Date.now()-T0)/1e3>SEC){more=true;break}
  if(page&&m.kind==='opening'){await page.evaluate(id=>MOMENT.to(id),id)}else{const p=await br.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERR',id,e.message,(e.stack||'').split('\n').slice(0,4).join(' < ')));p.on('console',x=>{if(/error|warn/i.test(x.type())&&!/GPU stall/.test(x.text()))console.log(x.type(),x.text().slice(0,300))});
  await p.addInitScript(()=>{let z=7;Math.random=()=>(z=(z*16807)%2147483647)/2147483647}); // the same every time, so that a recording can go on where it stopped
  await p.goto(`http://127.0.0.1:${s.port}/twb/moment.html?id=${id}&rec=1${m.kind==='opening'&&!process.env.FULL?'&fast=1':''}`);await p.waitForFunction(()=>window.MOMENT,null,{timeout:240e3});console.log(id,'ready',el());page=p}const p=page;fs.mkdirSync(DIR(id),{recursive:true});
  if(!only){const t=Date.now();let k=0;for(const i of L){if((Date.now()-T0)/1e3>SEC+(k?0:25)){more=true;break}
      await p.evaluate(i=>{MOMENT.picture(i)},i);await p.screenshot({path:DIR(id)+'x.jpg',type:'jpeg',quality:94,timeout:90e3});fs.renameSync(DIR(id)+'x.jpg',DIR(id)+pad(i));k++;drawn++}
    console.log(id,k,'pictures,',((Date.now()-t)/1e3/Math.max(1,k)).toFixed(2),'s each,',left(m).length,'left',el(),await p.evaluate(()=>{const G=MOMENT.x.G;return G?JSON.stringify([G.t.toFixed(1),G.state.beat,G.last?.what,G.state.fail?.text]):''}))}
  if(m.kind==='play'&&(only||!left(m).length||TRY)){const log=await p.evaluate(only=>{const x=MOMENT.x;if(only){const w=x.g.w;w.PIC=()=>{};const A=w.A.set;w.A.set=()=>{};for(let i=0;i<MOMENT.n;i++)MOMENT.picture(i);w.A.set=A}return{air:x.air,fps:MOMENT.fps,log:x.log.map(([t,...a])=>[+(t-x.start).toFixed(3),...a])}},only);fs.writeFileSync(HERE+'tmp/'+id+'.json',JSON.stringify(log));if(TRY||only)console.log(JSON.stringify(log.log.filter(e=>e[0]>-1.5)).slice(0,1500))}
  if(m.kind!=='opening'){await p.close();page=null}}
await br.close();s.close();console.log(drawn,'pictures',el());process.exit(more||!only&&ids.some(id=>{const m=LIST.find(x=>x.id===id);return m&&left(m).length})?3:0);
