// several variants in one browser start: node out/canvas/vary.mjs out.jpg WxH cols '<json list of [time, js run before drawing, label]>'   (js sees A = the opening, C = A.C)
import {createRequire} from 'node:module';import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {serve} from '../../tools/serve.mjs';const {chromium}=createRequire(import.meta.url)('playwright');
const [out,size='640x360',cols='3',json]=process.argv.slice(2),[w,h]=size.split('x').map(Number),T=JSON.parse(json.startsWith('@')?fs.readFileSync(json.slice(1)):json),extra=process.env.Q||'&people=0&tex=1024&nofade=1';
const d=out.replace(/\.jpg$/,'')+'_f';fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});const s=await serve(),br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await br.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});
await p.goto(`http://127.0.0.1:${s.port}${process.env.VIEW||'/out/canvas/w/view'}/opening.html?gl=1&dpr=1&t=${T[0][0]}${extra}`);await p.waitForFunction('window.READY===true',null,{timeout:300e3});p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))console.log(m.text().slice(0,900))});const F=[];
for(const[i,[t,js,lab]]of T.entries()){const f=`${d}/${String(i).padStart(2,'0')}_${(lab||t)}.jpg`;const x=await p.evaluate(([t,js])=>{const A=window.A,C=A.C;let r=null;if(js)r=(0,eval)('((A,C,t)=>{'+js+'})')(A,C,t);if(r!=null)console.log(r);return window.JPG(t)},[t,js]);fs.writeFileSync(f,Buffer.from(x.split(',')[1],'base64'));F.push(f)}
await br.close();s.close();
execFileSync('python3',['-I','-c',`import sys,os
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17);o,c=sys.argv[1],int(sys.argv[2]);L=sys.argv[3:];I=[]
for f in L:
    x=Image.open(f).convert('RGB');ImageDraw.Draw(x).text((6,4),os.path.basename(f)[3:-4],fill=(255,255,0),font=F,stroke_width=2,stroke_fill=(0,0,0));I.append(x)
w,h=I[0].size;r=-(-len(I)//c);S=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(I): S.paste(x,((i%c)*w,(i//c)*h))
S.save(o,quality=90);print(S.size)`,out,cols,...F],{stdio:'inherit'});process.exit(0);
