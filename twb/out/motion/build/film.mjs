// Many pictures from one page, for judging how a man walks. node film.mjs out.jpg "<params of view/men.html>" WxH cols "t0:step:n:who:view" ...
//   view = scope,<fov>[,y]            through the player's scope, the man in the middle
//        = side,<metres>,<degrees>[,y] a camera beside him that goes along: 0 from the front, 90 from his left (measured against the way he faces), 60 mm lens
//   JS=... runs once after loading
import {createRequire} from 'node:module';import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {serve} from '../../../tools/serve.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),[out,qs,size,cols,...R]=process.argv.slice(2),[W,H]=size.split('x').map(Number),T0=Date.now(),el=()=>((Date.now()-T0)/1000).toFixed(0)+'s';
const s=await serve(),b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('page error',e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|404|GL Driver/.test(m.text()))console.log(m.type(),m.text().slice(0,300))});
let bad=0;const tmp=fs.mkdtempSync((process.env.TMPD||'/tmp')+'/lf-'),L=[];try{await p.goto(`http://127.0.0.1:${s.port}/view/men.html?gl=1&dpr=1&tex=1024&${qs}`);await p.waitForFunction('window.READY===true',null,{timeout:150e3});console.log('loaded',el());if(process.env.JS)console.log(await p.evaluate(process.env.JS));
for(const r of R){const[t0,st,n,who,view]=r.split(':'),v=view.split(',');for(let j=0;j<+n;j++){const t=+t0+j*+st;const d=await p.evaluate(([t,who,v])=>{const m=M.list.find(m=>m.name===who)||M.list[0],h=m.where(t),g=m.opt.roof?(M.map?.top(h.x,h.z)??0):M.ground(h.x,h.z);
   window.CAM=(t,cam,to)=>{if(v[0]==='scope'){cam.position.copy(P.points.prone);cam.fov=+v[1];to.set(h.x,g+(+(v[2]??1)),h.z)}else{const a=h.yaw+(+v[2])*Math.PI/180,d=+v[1],y=+(v[3]??1);cam.fov=22;to.set(h.x,g+y,h.z);cam.position.set(h.x+Math.sin(a)*d,g+y+.25,h.z+Math.cos(a)*d)}};return JPG(t,.9)},[t,who,v]);const f=`${tmp}/${L.length}.jpg`;fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'));L.push([f,t.toFixed(2)+(j?'':' '+who+' '+view)])}console.log(r,el())}
fs.writeFileSync(tmp+'/r.json',JSON.stringify(L));execFileSync('python3',['-I','-c',`import sys,json;from PIL import Image,ImageDraw
L=json.load(open(sys.argv[2]));w,h=Image.open(L[0][0]).size;c=int(sys.argv[3]);O=Image.new('RGB',(c*w,-(-len(L)//c)*h))
for i,(f,t) in enumerate(L):
  I=Image.open(f);ImageDraw.Draw(I).text((4,3),t,fill=(255,255,0));O.paste(I,(i%c*w,i//c*h))
O.save(sys.argv[1],quality=90)`,out,tmp+'/r.json',cols])}catch(e){bad=1;console.log('FAILED',e.message.slice(0,600))}
fs.rmSync(tmp,{recursive:true,force:true});await b.close();s.close();process.exit(bad);
