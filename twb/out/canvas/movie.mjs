// Renders a stretch of the opening to numbered jpgs: node tools/movie.mjs <dir> <from> <to> <fps> <WxH> <part> <parts> [query]
import {createRequire} from 'node:module';import fs from 'node:fs';import {serve} from '../../tools/serve.mjs';const {chromium}=createRequire(import.meta.url)('playwright');
const [dir,a,b,fps,size,part,parts,extra='']=process.argv.slice(2),[w,h]=size.split('x').map(Number);fs.mkdirSync(dir,{recursive:true});
const s=await serve(),br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await br.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});
await p.goto(`http://127.0.0.1:${s.port}${process.env.VIEW||'/out/canvas/w/view'}/opening.html?gl=1&dpr=1&t=${a}${extra}`);await p.waitForFunction('window.READY===true',null,{timeout:300e3});
const n0=Math.round(a*fps),n1=Math.round(b*fps);let c=0;for(let i=n0+ +part;i<n1;i+=+parts){const f=`${dir}/${String(i).padStart(5,'0')}.jpg`;if(fs.existsSync(f))continue;const d=await p.evaluate(t=>window.JPG(t),i/fps);fs.writeFileSync(f+'.tmp',Buffer.from(d.split(',')[1],'base64'));fs.renameSync(f+'.tmp',f);if(++c%50===0)console.log(new Date().toISOString().slice(11,19),part,i)}
console.log('done',part);await br.close();s.close();process.exit(0);
