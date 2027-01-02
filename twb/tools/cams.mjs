// Try cameras for one moment: node tools/cams.mjs "view/opening.html?place=0&nofade=1" out.jpg 96.7 '[[x,y,z,yaw,pitch,roll,fov],…]' (y above the ground under the rifle: "dy" is added)
import {createRequire} from 'node:module';import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {serve} from './serve.mjs';const {chromium}=createRequire(import.meta.url)('playwright');
const [u,out,t,list,size='800x450',cols='3']=process.argv.slice(2),[w,h]=size.split('x').map(Number),L=JSON.parse(list),s=await serve(),b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});
await p.goto(`http://127.0.0.1:${s.port}/${u}&gl=1&dpr=1&t=${t.split(',')[0]}`);await p.waitForFunction('window.READY===true',null,{timeout:150e3});const T=t.split(',').map(Number),f=[],n=[],tmp=fs.mkdtempSync('/tmp/cams-');
for(const c of L)for(const q of T){const d=await p.evaluate(([c,q])=>{const C=window.A.C;C.camTry=c.slice();C.camTry[1]+=C.dy;return window.SHOT(q)},[c,q]),o=`${tmp}/${String(f.length).padStart(3,'0')}.png`;fs.writeFileSync(o,Buffer.from(d.split(',')[1],'base64'));f.push(o);n.push(c.join(' ')+' @'+q)}
execFileSync('python3',['-c',`import sys;from PIL import Image,ImageDraw
c=int(sys.argv[2]);n=sys.argv[3].split('|');I=[Image.open(x).convert('RGB') for x in sys.argv[4:]];w,h=I[0].size;o=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for i,x in enumerate(I):
    ImageDraw.Draw(x).text((8,6),n[i],fill=(255,0,0));o.paste(x,((i%c)*w,(i//c)*h))
o.save(sys.argv[1],quality=90)`,out,cols,n.join('|'),...f]);fs.rmSync(tmp,{recursive:true});await b.close();s.close();process.exit(0)
