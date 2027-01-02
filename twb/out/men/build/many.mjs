// node many.mjs <page> <sheet.jpg> <cols> <WxH> <jobs.json string: [{t,js,name}]>
import {createRequire} from 'node:module';import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {serve} from '../../../tools/serve.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');const [page,out,cols,size,jobs]=process.argv.slice(2),J=JSON.parse(jobs),[w,h]=size.split('x').map(Number);
const s=await serve(),b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:w,height:h}});let die;const dead=new Promise((_,n)=>die=n);dead.catch(()=>{});
p.on('pageerror',e=>{console.log('ERR',e.message);die(e)});p.on('console',m=>{if(['error'].includes(m.type()))console.log(m.text().slice(0,300))});
let bad=0;const base=out.replace(/\.jpg$/,'');const f=[];try{const t0=Date.now();await p.goto(`http://127.0.0.1:${s.port}/${page}&gl=1&dpr=1&t=${J[0].t}`);await Promise.race([p.waitForFunction('window.READY===true',null,{timeout:150e3}),dead]);console.log('loaded',((Date.now()-t0)/1000).toFixed(1),await p.evaluate(()=>INFO.slice(0,600)));
for(const [i,j] of J.entries()){const t1=Date.now();if(j.js)await p.evaluate(j.js);const d=await Promise.race([p.evaluate(t=>window.SHOT(t),j.t),dead]);const o=`${base}_${j.name??i}.png`;fs.writeFileSync(o,Buffer.from(d.split(',')[1],'base64'));f.push(o);console.log(j.name??i,((Date.now()-t1)/1000).toFixed(1))}
execFileSync('python3',['-c',`import sys;from PIL import Image
f=sys.argv[3:];c=int(sys.argv[2]);I=[Image.open(x).convert('RGB') for x in f];w,h=I[0].size;r=(len(I)+c-1)//c;o=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(I):o.paste(x,((i%c)*w,(i//c)*h))
o.save(sys.argv[1],quality=92)`,out,cols,...f])}catch(e){bad=1;console.log('FAILED',e.message.slice(0,500))}
await b.close();s.close();process.exit(bad);
