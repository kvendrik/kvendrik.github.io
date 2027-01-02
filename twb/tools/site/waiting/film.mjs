// He smokes while he waits for you (then join.py): the pictures of the film on the phone page of kvendrik.com/twb. Every picture is the opening at second t, upright, the view a little lower than in the game so that the title does not cover his hand.
// node tools/site/waiting/film.mjs <folder> <WxH> "1,6,10" | loop:<part>/<parts>    (the loop: TIME below, seconds of the film > seconds of the opening)
//     without loop: seconds of the film
//     SHIFT=.05 (how much lower, in heights) TALL=1.2 (how much more is seen)
import {createRequire} from 'node:module';import fs from 'node:fs';const{serve}=await import(['../../../tools/serve.mjs','../../serve.mjs'].map(u=>new URL(u,import.meta.url)).find(u=>fs.existsSync(u)));const {chromium}=createRequire(import.meta.url)('playwright');
const[,,dir,size,what]=process.argv,[w,h]=size.split('x').map(Number),shift=+(process.env.SHIFT??-.05),tall=+(process.env.TALL??1),DOWN=+(process.env.DOWN??.067);fs.mkdirSync(dir,{recursive:true});
// The wind, the smoke and the snow go on in real time from second W0. His body has its own clock (C.warp in src/opening.js), second of the film > second of the opening: one slow draw, then he rests for more than twenty seconds, looks over the valley, and the film goes round
export const FPS=24,W0=6.2,TIME=[[0,7.0],[2.6,8.6],[3.3,9.15],[4.5,10.1],[7.6,11.95],[9.0,13.05],[10.4,13.6],[30.8,16.6]];
const at=x=>{let i=0;while(i<TIME.length-2&&x>TIME[i+1][0])i++;const k=(a,b)=>(TIME[b][1]-TIME[a][1])/(TIME[b][0]-TIME[a][0]),m=j=>j<=0?k(0,1):j>=TIME.length-1?k(j-1,j):Math.min((k(j-1,j)+k(j,j+1))/2,2.5*k(j-1,j),2.5*k(j,j+1)),[a,p]=TIME[i],[b,q]=TIME[i+1],h=b-a,u=(x-a)/h;return p*(1+2*u)*(1-u)**2+m(i)*h*u*(1-u)**2+q*u*u*(3-2*u)+m(i+1)*h*u*u*(u-1)},body=Array.from({length:Math.round(TIME.at(-1)[0]*FPS)+2},(_,k)=>at(k/FPS));
let L;const loop=/^loop:(\d+)\/(\d+)/.exec(what),N=Math.round(TIME.at(-1)[0]*FPS);if(loop){L=[];for(let k=0;k<N;k++)if(k%+loop[2]===+loop[1]&&!fs.existsSync(`${dir}/${String(k).padStart(4,'0')}.jpg`))L.push([k,k/FPS])}else L=what.split(',').map((t,k)=>[k,+t]);
const s=await serve(),br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await br.newPage({viewport:{width:w,height:h}}),T0=Date.now();if(process.env.SMOKE)await p.addInitScript(`globalThis.SMOKE=${process.env.SMOKE}`);p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});
await p.goto(`http://127.0.0.1:${s.port}/view/play.html?gl=1&dpr=1&tex=2048&test=1&phone=0&t=7`);await p.waitForFunction('window.READY===true||(window.STEP&&window.A)',null,{timeout:150e3});
await p.evaluate(([w,h,shift,tall,body,W0,FPS])=>{const c=window.A.camera,set=c.updateProjectionMatrix.bind(c);/* look through a window that lies lower and shows more */c.setViewOffset(w,h,w*(1-tall)/2,h*shift,w*tall,h*tall);set();
  const C=window.A.C,END=body.length/FPS,soft=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)},f=w=>{const x=Math.min(body.length-1.001,Math.max(0,(w-W0)*FPS)),i=Math.floor(x);return body[i]+(body[i+1]-body[i])*(x-i)},of=x=>f(W0+x);
  C.warp=w=>w<W0?body[0]:f(w);
  // his head is quite still where the film goes round, so that the mountains do not jump there
  C.calm=w=>soft((w-W0-.8)/1.6)*soft((W0+END-.9-w)/1.6);window.A.smoke.until=1e3;
  // the cloud he blows out goes up the middle of an upright picture, before the dark valley, and the ember glows more while he draws. While he rests: a little breath in the cold now and then
  C.exhale.length=0;C.exhale.push({t:W0+8.85,len:2.1,dir:[-.62,.34,-1],reach:2.3,n:26,power:1.1,slow:.95,life:1.9,alpha:.5,kind:.05,size:[.05,.5]});for(const x of [1.0,14.4,18.7,23.0,27.3])C.exhale.push({t:W0+x,len:1.1,n:8,power:1,reach:.85,slow:2.3,dir:[.0,-.05,-1],life:1.0,size:[.03,.28],alpha:.15});
  for(const k of C.ember){if(k[0]===10.4)k[1]=1.6;if(k[0]===11.5)k[1]=1.5}
  // the paper burns down while he draws and, too slowly to be seen, is long again at the end
  C.burn.length=0;C.burn.push([7,.47],[9.9,.48],[11.6,.60],[13.6,.60],[16.3,.47],[17,.47]);
  // he looks up over the valley and back
  const R=C.REST_CAM,add=(x,v)=>C.cam.push([of(x),v]);add(13,R);add(16.5,[R[0]-.004,R[1]+.003,R[2],R[3]+3.2,R[4]+2.6,R[5]-.4,R[6]]);add(21,[R[0]-.004,R[1]+.003,R[2],R[3]+3.8,R[4]+2.3,R[5]-.5,R[6]]);add(25,R);C.cam.sort((a,b)=>a[0]-b[0]);
  // the forefinger moves a little, as if it feels for the ash
  const K=C.fingers.R,k=K.find(k=>k.t===13);C.POSES.tapUp={...C.POSES.onKnee,index:[20,4,14,7]};C.POSES.tapDown={...C.POSES.onKnee,index:[28,4,20,10]};if(k){k.stay=of(18.2)-13;for(const[x,p]of[[18.62,'tapUp'],[18.76,'tapDown'],[18.98,'tapUp'],[19.12,'tapDown'],[19.7,'onKnee']])K.push({t:of(x),p,ease:'soft'});K.at(-1).stay=16.9-of(19.7);K.sort((a,b)=>a.t-b.t)}},[w,h,shift,tall,body,W0,FPS]);console.log('ready',((Date.now()-T0)/1e3).toFixed(0)+'s',L.length);
let first=3;const down=t=>{const e=(a,b)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)};return shift+DOWN*(e(8.9,10.1)-e(11.9,13.2))}; // his eyes go down to the cigarette while he draws
for(const[k,t]of L){const d=await p.evaluate(([t,twice,y,w,h,tall])=>{window.A.camera.setViewOffset(w,h,w*(1-tall)/2,h*y,w*tall,h*tall);SEEK(t);if(twice)PIC();return new Promise(r=>requestAnimationFrame(()=>{r(PIC())}))},[W0+t,first-->0,down(at(t)),w,h,tall]);fs.writeFileSync(`${dir}/${String(k).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
console.log('done',((Date.now()-T0)/1e3).toFixed(0)+'s');await br.close();s.close();process.exit(0);
