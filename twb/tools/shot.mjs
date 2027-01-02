// Pictures from the real renderer. One browser, many pictures.
// node tools/shot.mjs "view/view.html?m=assets/x.glb&az=30" shots/a.png ["<page 2>" shots/b.png ...] [--size 1600x900] [--webgpu] [--wait 60]
import {createRequire} from 'node:module';import fs from 'node:fs';import {serve} from './serve.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const a=process.argv.slice(2),opt=(k,d)=>{const i=a.indexOf('--'+k);if(i<0)return d;const v=a[i+1];a.splice(i,2);return v};
const gpu=a.includes('--webgpu')&&(a.splice(a.indexOf('--webgpu'),1),true),gl=!gpu,[w,h]=opt('size','1600x900').split('x').map(Number),wait=+opt('wait','100');
const s=await serve();const b=await chromium.launch({args:gl?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface',...(process.env.ARGS||'').split(' ').filter(Boolean)]});
let bad=0;
const one=async i=>{const p=await b.newPage({viewport:{width:w,height:h}});let die;const dead=new Promise((_,n)=>die=n);dead.catch(()=>{});
p.on('pageerror',e=>die(new Error('page error: '+e.message)));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall/.test(m.text()))console.log(m.type(),m.text().slice(0,400))});
const t=Date.now();try{await p.goto(`http://127.0.0.1:${s.port}/${a[i]}${gl?(a[i].includes('?')?'&':'?')+'gl=1':''}`);
await Promise.race([p.waitForFunction('window.READY===true',null,{timeout:wait*1000}),dead]);const d=await p.evaluate(()=>window.SHOT?window.SHOT():null);
if(d)fs.writeFileSync(a[i+1],Buffer.from(d.split(',')[1],'base64'));else await p.screenshot({path:a[i+1]});console.log(a[i+1],((Date.now()-t)/1000).toFixed(1)+'s',await p.evaluate(()=>window.INFO||''))}catch(e){bad=1;console.log('FAILED',a[i],e.message.split('\n')[0])}
await p.close()};
// two pages at a time: the software graphics card uses every core
const todo=[];for(let i=0;i<a.length;i+=2)todo.push(i);await Promise.all([0,1].map(async()=>{while(todo.length)await one(todo.shift())}));
await b.close();s.close();process.exit(bad);
