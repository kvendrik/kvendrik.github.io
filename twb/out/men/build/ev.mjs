// node ev.mjs <page> "<js expression>" : prints what the page answers
import {createRequire} from 'node:module';import {serve} from '../../../tools/serve.mjs';const {chromium}=createRequire(import.meta.url)('playwright');const [page,js]=process.argv.slice(2);
const s=await serve(),b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:160,height:120}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
await p.goto(`http://127.0.0.1:${s.port}/${page}&gl=1&dpr=1`);await p.waitForFunction('window.READY===true',null,{timeout:100e3});console.log(JSON.stringify(await p.evaluate(js)));await b.close();s.close();process.exit(0);
