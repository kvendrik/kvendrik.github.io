// two pictures of one moment, before and after a piece of code: node tools/ab.mjs page out t "code" WxH
import {createRequire} from 'node:module';import fs from 'node:fs';import {serve} from './serve.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');const [page,out,t,code,size='960x540']=process.argv.slice(2),[w,h]=size.split('x').map(Number);
const s=await serve(),b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:${s.port}/${page}&gl=1&dpr=1&t=${t}`);await p.waitForFunction('window.READY===true',null,{timeout:150e3});
const shot=async n=>fs.writeFileSync(out+n+'.png',Buffer.from((await p.evaluate(t=>window.SHOT(t),+t)).split(',')[1],'base64'));await shot('a');for(const[i,c] of code.split('@@').entries()){console.log(i,JSON.stringify(await p.evaluate(c)));await shot('b'+i)}await b.close();s.close();process.exit(0);
