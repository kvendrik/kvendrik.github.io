// Moments of the opening from one page, with other files swapped in: node film.mjs out.jpg --t 1,2 [--rig f] [--hands f] [--src dir] [--size 960x540] [--cols 3] [--q "nofade=1&place=0"] [--crop x,y,w,h (0..1)] [--each dir]
import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {O} from './world.mjs';const {serve}=await import(O+'/tools/serve.mjs');
const {chromium}=createRequire(import.meta.url)('playwright');const a=process.argv.slice(2),opt=(k,d)=>{const i=a.indexOf('--'+k);if(i<0)return d;const v=a[i+1];a.splice(i,2);return v};
const T=opt('t','0').split(',').map(Number),[w,h]=opt('size','960x540').split('x').map(Number),cols=+opt('cols','3'),rig=opt('rig',''),hands=opt('hands',''),src=opt('src',''),q=opt('q','nofade=1&place=0'),dir=opt('each',''),crop=opt('crop',''),height=opt('heights','');
const s=await serve(),b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:w,height:h}});let bad=0;const err=[];
p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(m.type()==='error')err.push(m.text().slice(0,300))});
if(rig)await p.route('**/assets/opening/rig.json',r=>r.fulfill({path:rig,contentType:'application/json'}));if(hands)await p.route('**/assets/opening/hands.glb',r=>r.fulfill({path:hands,contentType:'model/gltf-binary'}));
if(src)await p.route('**/src/**',r=>{const f=path.join(src,new URL(r.request().url()).pathname.replace(/^\/src\//,''));fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.continue()});
const tmp=dir||fs.mkdtempSync('/tmp/film-');fs.mkdirSync(tmp,{recursive:true});try{await p.goto(`http://127.0.0.1:${s.port}/view/opening.html?${q}&gl=1&dpr=1&t=${T[0]}`);const t0=Date.now();while(!await p.evaluate('window.READY===true')){if(err.length)throw Error(err.join(' | '));if(Date.now()-t0>150e3)throw Error('slow');await new Promise(r=>setTimeout(r,300))}
if(height)fs.writeFileSync(height,JSON.stringify(await p.evaluate(()=>{const o={x0:-1.6,z0:-2,s:.02,nx:140,ny:160,y:[]};for(let j=0;j<o.ny;j++)for(let i=0;i<o.nx;i++)o.y.push(+A.P.height(o.x0+i*o.s,o.z0+j*o.s).toFixed(4));return o})));
const f=[];for(const[i,t]of T.entries()){const d=await p.evaluate(t=>window.SHOT(t),t),o=`${tmp}/${String(i).padStart(3,'0')}.png`;fs.writeFileSync(o,Buffer.from(d.split(',')[1],'base64'));f.push(o)}
if(a[0])execFileSync('python3',['-c',`import sys;from PIL import Image,ImageDraw
f=sys.argv[5:];T=sys.argv[3].split(',');c=int(sys.argv[2]);I=[Image.open(x).convert('RGB') for x in f]
if sys.argv[4]:
    x,y,w,h=map(float,sys.argv[4].split(','));W,H=I[0].size;I=[i.crop((int(x*W),int(y*H),int((x+w)*W),int((y+h)*H))) for i in I]
w,h=I[0].size;r=(len(I)+c-1)//c;o=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(I): ImageDraw.Draw(x).text((8,6),T[i]+' s',fill=(255,255,0));o.paste(x,((i%c)*w,(i//c)*h))
o.save(sys.argv[1],quality=88)`,a[0],String(cols),T.join(','),crop,...f])}catch(e){bad=1;console.log('FAILED',e.message.slice(0,600))}
if(err.length)console.log(err.slice(0,3).join('\n'));if(!dir)fs.rmSync(tmp,{recursive:true,force:true});await b.close();s.close();process.exit(bad);
