// node out/families/build/pic.mjs out.jpg "out/families/test.html?t=1,2" 1470x700
import {createRequire} from 'node:module';import {serve} from '../../../tools/serve.mjs';const {chromium}=createRequire(import.meta.url)('playwright');
const [out,url,size]=process.argv.slice(2),[w,h]=size.split('x').map(Number),s=await serve(),br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await br.newPage({viewport:{width:w,height:h}});
p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n').slice(0,4).join(' < ')));p.on('console',m=>{if(/error|warn|log/i.test(m.type())&&!/GPU stall/.test(m.text()))console.log(m.type(),m.text().slice(0,500))});
await p.goto(`http://127.0.0.1:${s.port}/${url}`);await p.waitForFunction('window.READY===true',null,{timeout:50e3}).catch(e=>console.log(e.message));await p.screenshot({path:out,type:'jpeg',quality:92});await br.close();s.close();process.exit(0);
