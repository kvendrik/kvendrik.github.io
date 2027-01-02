// Many moments of the opening in one picture sheet, from one loaded page.
// sh tools/heavy.sh node tools/film.mjs "view/opening.html?place=0" shots/x.jpg --t 0,2,4 [--size 960x540] [--cols 3] [--each dir]
import {createRequire} from 'node:module';import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {serve} from './serve.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');const a=process.argv.slice(2),opt=(k,d)=>{const i=a.indexOf('--'+k);if(i<0)return d;const v=a[i+1];a.splice(i,2);return v};
const T=opt('t','0').split(',').map(Number),[w,h]=opt('size','960x540').split('x').map(Number),cols=+opt('cols','3'),dir=opt('each',''),ev=opt('eval','');
const s=await serve(),b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:w,height:h}});let die;const dead=new Promise((_,n)=>die=n);dead.catch(()=>{});
p.on('pageerror',e=>die(new Error('page error: '+e.message+' '+(e.stack||'').split('\n').slice(0,4).join(' | '))));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall/.test(m.text()))console.log(m.type(),m.text().slice(0,500))});
let bad=0;const tmp=fs.mkdtempSync('/tmp/film-');try{const t0=Date.now();await p.goto(`http://127.0.0.1:${s.port}/${a[0]}${a[0].includes('?')?'&':'?'}gl=1&dpr=1&t=${T[0]}`);await Promise.race([p.waitForFunction('window.READY===true',null,{timeout:150e3}),dead]);console.log('loaded',((Date.now()-t0)/1000).toFixed(1));
if(ev)console.log('EVAL',JSON.stringify(await p.evaluate(ev)));const f=[];for(const[i,t]of T.entries()){const t1=Date.now(),d=await Promise.race([p.evaluate(t=>window.SHOT(t),t),dead]),o=`${dir||tmp}/${String(i).padStart(3,'0')}.png`;fs.mkdirSync(dir||tmp,{recursive:true});fs.writeFileSync(o,Buffer.from(d.split(',')[1],'base64'));f.push(o);const I=await p.evaluate(()=>{const q=window.A?.arm;if(!q)return'';const g=a=>['roll','flex','dev'].map(k=>Math.round(a.info[k]))+(a.info.over>.002?' TOO FAR '+(a.info.over*100).toFixed(1)+'cm':'');return'R '+g(q.R)+'  L '+g(q.L)});console.log(t.toFixed(2),((Date.now()-t1)/1000).toFixed(1)+'s','roll,flex,dev:',I)}
execFileSync('python3',['-c',`import sys;from PIL import Image,ImageDraw
f=sys.argv[4:];T=sys.argv[3].split(',');c=int(sys.argv[2]);I=[Image.open(x).convert('RGB') for x in f];w,h=I[0].size;r=(len(I)+c-1)//c;o=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(I):
    ImageDraw.Draw(x).text((8,6),T[i]+' s',fill=(255,255,0));o.paste(x,((i%c)*w,(i//c)*h))
if o.width>2400:o.thumbnail((2400,9999))
o.save(sys.argv[1],quality=90)`,a[1],String(cols),T.join(','),...f])}catch(e){bad=1;console.log('FAILED',e.message.slice(0,900))}
fs.rmSync(tmp,{recursive:true,force:true});await b.close();s.close();process.exit(bad);
