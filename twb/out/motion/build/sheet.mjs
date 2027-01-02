// film strips of many clips from one page, each its own row: node sheet.mjs out.jpg "<extra page params>" "clip:t0:step:n:az" ...   env W,H,DIST
import {createRequire} from 'node:module';import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {serve} from '../../../tools/serve.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),[out,extra,...R]=process.argv.slice(2),W=+(process.env.W||200),H=+(process.env.H||300);
const s=await serve(),b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('page error',e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|404/.test(m.text()))console.log(m.type(),m.text().slice(0,600))});
let bad=0;const tmp=fs.mkdtempSync('/tmp/sh-'),rows=[];try{await p.goto(`http://127.0.0.1:${s.port}/view/men.html?close=1&gl=1&dpr=1&clip=${R[0].split(':')[0]}&dist=${process.env.DIST||4.2}&y=${process.env.Y||.9}${extra}`);await p.waitForFunction('window.READY===true',null,{timeout:50e3});
for(const[i,r]of R.entries()){const[k,t0,st,n,az]=r.split(':');await p.evaluate(k=>SOLO(k),k);const L=[];for(let j=0;j<+n;j++){const t=+t0+j*+st;const d=await p.evaluate(([t,a])=>{window.AZ=a;return JPG(t,.9)},[t,+az]);const f=`${tmp}/${i}_${j}.jpg`;fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'));L.push([f,t.toFixed(2)])}rows.push([`${k} az${az}`,L])}
fs.writeFileSync(tmp+'/r.json',JSON.stringify(rows));execFileSync('python3',['-c',`import sys,json;from PIL import Image,ImageDraw
R=json.load(open(sys.argv[2]));w,h=Image.open(R[0][1][0][0]).size;c=max(len(r[1]) for r in R);O=Image.new('RGB',(c*w,len(R)*h))
for j,(k,L) in enumerate(R):
  for i,(f,t) in enumerate(L):
    I=Image.open(f);ImageDraw.Draw(I).text((4,3),(k+' ' if i==0 else '')+t,fill=(255,255,0));O.paste(I,(i*w,j*h))
O.save(sys.argv[1],quality=90)`,out,tmp+'/r.json'])}catch(e){bad=1;console.log('FAILED',e.message.slice(0,600))}
fs.rmSync(tmp,{recursive:true,force:true});await b.close();s.close();process.exit(bad);
