// one page, many tries: node pv.mjs "<page>" out.jpg WxH cols t "js 1" "js 2" ...   (each js runs, then a picture is taken; x0,y0,w,h cut with CROP=x,y,w,h, enlarge with Z=2)
import {createRequire} from 'node:module';import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {serve} from '../../../tools/serve.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),[pg,out,size,cols,t,...js]=process.argv.slice(2),[w,h]=size.split('x').map(Number);
const s=await serve(),b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log('page error',e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|404/.test(m.text()))console.log(m.type(),m.text().slice(0,900))});
let bad=0;const tmp=fs.mkdtempSync('/tmp/pv-'),F=[];try{await p.goto(`http://127.0.0.1:${s.port}/${pg}${pg.includes('?')?'&':'?'}gl=1&dpr=1&t=${t.split(',')[0]}`);await p.waitForFunction('window.READY===true',null,{timeout:55e3});for(const[i,e]of js.entries()){const T=t.split(',')[i]??t.split(',')[0];const r=await p.evaluate(e||'0');if(r!==undefined&&typeof r!=='object'||Array.isArray(r))console.log(i,JSON.stringify(r).slice(0,900));const d=await p.evaluate(t=>window.SHOT(t),+T);const f=`${tmp}/${String(i).padStart(3,'0')}.png`;fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'));F.push(f)}
execFileSync('python3',['-c',`import sys;from PIL import Image,ImageDraw
o,c,cr,z=sys.argv[1],int(sys.argv[2]),sys.argv[3],int(sys.argv[4]);I=[Image.open(f).convert('RGB') for f in sys.argv[5:]]
if cr: x,y,w,h=map(int,cr.split(','));I=[i.crop((x,y,x+w,y+h)) for i in I]
I=[i.resize((i.width*z,i.height*z),3) for i in I];w,h=I[0].size;r=(len(I)+c-1)//c;O=Image.new('RGB',(w*c+2*c,(h+2)*r))
for k,i in enumerate(I): ImageDraw.Draw(i).text((6,4),str(k),fill=(255,255,0));O.paste(i,((k%c)*(w+2),(k//c)*(h+2)))
O.save(o,quality=90)`,out,cols,process.env.CROP||'',process.env.Z||'1',...F])}catch(e){bad=1;console.log('FAILED',e.message.slice(0,600))}
fs.rmSync(tmp,{recursive:true,force:true});await b.close();s.close();process.exit(bad);
