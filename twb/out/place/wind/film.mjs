// node out/wind/film.mjs out.jpg shots.json|'[{...}]' 480x270 cols ["men=0&..."] [js before]   shots: see view.html. {t0,dt,n} instead of t:[...]
import {createRequire} from 'node:module';import {serve} from '../../../tools/serve.mjs';import fs from 'node:fs';const {chromium}=createRequire(import.meta.url)('playwright');
const [out,js,size='480x270',cols='4',qs='',before='']=process.argv.slice(2),[w,h]=size.split('x').map(Number),shots=JSON.parse(fs.existsSync(js)?fs.readFileSync(js,'utf8'):js);for(const s of shots)if(!s.t)s.t=Array.from({length:s.n},(_,i)=>+(s.t0+i*s.dt).toFixed(4));
const T0=Date.now(),el=()=>((Date.now()-T0)/1000).toFixed(0)+'s',s=await serve(),br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await br.newPage({viewport:{width:w,height:h}});
p.on('pageerror',e=>{console.log('ERR',e.message,(e.stack||'').split('\n').slice(0,4).join(' < '));process.exit(1)});p.on('console',m=>{if(/error|warn/i.test(m.type())&&!/GPU stall/.test(m.text()))console.log(m.type(),m.text().slice(0,400))});
await p.goto(`http://127.0.0.1:${s.port}/out/place/wind/view.html?gl=1&${qs}`);await p.waitForFunction('window.READY===true',null,{timeout:200e3});console.log('loaded',el(),await p.evaluate('INFO'));
if(before)console.log(await p.evaluate(before));
const d=await p.evaluate(([s,c])=>SHEET(s,c),[shots,+cols]);fs.writeFileSync(out,Buffer.from(d.split(',')[1],'base64'));console.log('done',el());await br.close();s.close();process.exit(0);
