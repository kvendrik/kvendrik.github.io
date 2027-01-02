// every sound piece in the real Studio, with a real click on its play button, measured at the loudspeaker. sh tools/heavy.sh node tools/site/fresh/sounds.mjs <phone|desk> <from> <to> [pics: ids,..]
import {createRequire} from 'node:module';import path from 'node:path';import fs from 'node:fs';import{serve}from'./serve.mjs';const{chromium,devices}=createRequire(import.meta.url)('playwright');
const W=path.dirname(new URL(import.meta.url).pathname),root=(process.env.SITE||W+'/../../../../rel/site/public'),[,,size='phone',from=0,to=999,pics='']=process.argv,want=pics.split(',');
const A=JSON.parse(fs.readFileSync(W+'/../site/twb.json')).assets.filter(a=>a.kind==='sound'||(a.kind==='voice')).slice(+from,+to);
const s=await serve(root),b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext(size==='phone'?{...devices['iPhone 14'],defaultBrowserType:undefined}:{viewport:{width:1360,height:820}}),p=await ctx.newPage();p.setDefaultTimeout(20000);
let errs=[];p.on('pageerror',e=>errs.push('ERR '+e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text().slice(0,160)));p.on('response',r=>r.status()>=400&&errs.push(r.status()+' '+r.url().replace(/.*public/,'')));
for(const a of A){errs=[];const t0=Date.now();try{
  await p.goto(`http://127.0.0.1:${s.address().port}/studio/?project=twb&asset=${encodeURIComponent(a.id)}`);
  await p.waitForFunction(()=>document.getElementById('stage').getAttribute('aria-busy')==='false'&&!document.getElementById('transport').hidden);
  const ready=Date.now()-t0;await p.waitForTimeout(250);
  const info=()=>p.evaluate(()=>{const w=document.querySelector('#preview iframe')?.contentWindow,S=w?.studio;return{el:document.getElementById('elapsed').textContent,du:document.getElementById('duration').textContent,takes:document.querySelectorAll('#track option').length,tr:!document.getElementById('track').hidden,seek:document.getElementById('seek').disabled,tools:[...document.querySelectorAll('#tools>*')].map(e=>e.textContent||e.title).join(' , '),meta:document.getElementById('meta').textContent,play:document.getElementById('play').title,wide:document.documentElement.scrollWidth>innerWidth}});
  await p.evaluate(()=>{const w=document.querySelector('#preview iframe')?.contentWindow;window.PK=0;if(w?.TEST)setInterval(()=>{window.PK=Math.max(window.PK,w.TEST.hear()||0)},20)});
  size==='phone'?await p.tap('#play'):await p.click('#play');await p.waitForTimeout(700);const i1=await info();
  if(want.includes(a.id))await p.screenshot({path:`${W}/tmp/pics/${a.id.replace(/\W/g,'_')}_${size}.jpg`,type:'jpeg',quality:80});
  await p.waitForTimeout(500);const pk=await p.evaluate(()=>window.PK);const pg=await p.evaluate(()=>!!document.querySelector('#preview iframe'));
  await(size==='phone'?p.tap('#play'):p.click('#play')).catch(()=>{});await p.waitForTimeout(120);const i2=await info();
  console.log((errs.length||(pg&&!(pk>.004))||i1.wide||(i1.el==='0:00.0')?'BAD ':'ok  ')+a.id.padEnd(28),ready+'ms',pg?(20*Math.log10(pk+1e-9)).toFixed(0)+'dB':'file',i1.el+'/'+i1.du,i1.tr?i1.takes+' takes':'',i1.seek?'no seek':'',i1.play+'>'+i2.play,'|',i1.tools,'|',i1.meta,errs.slice(0,3).join(' ; '))
}catch(e){console.log('BAD '+a.id,e.message.split('\n')[0],errs.slice(0,3).join(' ; '))}}
await b.close();s.close();process.exit(0);
