// heights of the snow of the place round his legs, every 8 mm: x -.8..+.8, forward -.1..1.1 (run in this folder, then ground.py)
import {createRequire} from 'node:module';import fs from 'node:fs';import {serve} from '../../../tools/serve.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');const s=await serve(),b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:160,height:90}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:${s.port}/view/opening.html?nofade=1&gl=1&dpr=1&t=0&raw=1`);await p.waitForFunction('window.READY===true',null,{timeout:100e3});
const r=await p.evaluate(()=>{const P=window.A.P,o=[];for(let j=0;j<=150;j++){const q=[];for(let i=0;i<=200;i++)q.push(+P.height(-.8+i*.008,-(-.1+j*.008)).toFixed(5));o.push(q)}return o});
fs.writeFileSync('out/legs/tmp/ground.json',JSON.stringify(r));console.log(r.length,r[0].length);await b.close();s.close();
