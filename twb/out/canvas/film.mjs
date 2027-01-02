// my film: node out/canvas/film.mjs out.jpg "19-20@8,28-29.4@8,33" WxH cols [query]   env VIEW=/view for the installed game; env BASE for another folder
import {createRequire} from 'node:module';import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {serve} from '../../tools/serve.mjs';const {chromium}=createRequire(import.meta.url)('playwright');
const [out,list,size='640x360',cols='5',extra='&people=0&tex=512&nofade=1']=process.argv.slice(2),[w,h]=size.split('x').map(Number),T=[];
for(const q of list.split(',')){const m=q.match(/^([\d.]+)-([\d.]+)@([\d.]+)$/);if(!m){T.push(+q);continue}for(let i=0;+m[1]+i/+m[3]<+m[2]-1e-6;i++)T.push(+m[1]+i/+m[3])}
const d=out.replace(/\.jpg$/,'')+'_f';fs.mkdirSync(d,{recursive:true});const s=await serve(),br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await br.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))console.log(m.text().slice(0,300))});
const a=Date.now();await p.goto(`http://127.0.0.1:${s.port}${process.env.VIEW||'/out/canvas/w/view'}/opening.html?gl=1&dpr=1&t=${T[0]}${extra}`);await p.waitForFunction('window.READY===true',null,{timeout:300e3});const b=Date.now(),F=[];
for(const t of T){const f=`${d}/${t.toFixed(3)}.jpg`;const x=await p.evaluate(t=>window.JPG(t),t);fs.writeFileSync(f,Buffer.from(x.split(',')[1],'base64'));F.push(f)}
console.log(`load ${((b-a)/1000).toFixed(0)} s, ${T.length} pictures ${((Date.now()-b)/1000/T.length).toFixed(1)} s each`);await br.close();s.close();
execFileSync('python3',['-I','-c',`import sys,os
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15);o,c=sys.argv[1],int(sys.argv[2]);L=sys.argv[3:];I=[]
for f in L:
    x=Image.open(f).convert('RGB');ImageDraw.Draw(x).text((6,4),os.path.basename(f)[:-4],fill=(255,255,0),font=F,stroke_width=2,stroke_fill=(0,0,0));I.append(x)
w,h=I[0].size;r=-(-len(I)//c);S=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(I): S.paste(x,((i%c)*w,(i//c)*h))
S.save(o,quality=88)`,out,cols,...F]);process.exit(0);
