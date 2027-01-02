// sh tools/heavy.sh node sfx/build/render.mjs [name ...]  : plays whole scenes through the real desk of src/play-sound.js (OfflineAudioContext) and writes them to out/shot/<name>.wav
import {createRequire} from 'node:module';import fs from 'node:fs';import {serve} from '../../tools/serve.mjs';const {chromium}=createRequire(import.meta.url)('playwright');
const shot=(t,o={})=>[[t,'shot',0,1,o],[t+.55,'bolt1'],[t+.72,'bolt2'],[t+1.34,'bolt3'],[t+1.6,'bolt4']],M=268;
export const SCENES={
  sign:[9,[[.3,'breathout'],[.9,'hold'],[1.3,'beat',0,.7],[2.2,'beat',0,.8],...shot(2.8),[3.15,'ring',M],[3.3,'free']]],
  man:[9,[[.3,'breathout'],[.9,'hold'],[1.3,'beat',0,.7],[2.2,'beat',0,.8],...shot(2.8),[3.15,'hit',M,1,{pan:.1}],[3.85,'fall',M],[3.9,'free']]],
  rock:[8,[...shot(1),[1.35,'rock',M]],{seed:5}],
  five:[21,[...[1,3.2,5.6,7.7].flatMap((t,i)=>[...shot(t),[t+.35,['snow','rock','hit','ring'][i],M]]),[10,'shot',0,1,{last:true}],[10.35,'metal',M],[10.55,'bolt1'],[10.72,'bolt2'],[11.17,'magout'],[12.47,'magin'],[13.17,'bolt3'],[13.44,'bolt4']],{t0:40}],
  garrow:[10,[[.2,'beat',0,.6],[.9,'breathout'],[1.5,'hold'],[1.2,'beat',0,.7],[2.1,'beat',0,.9],[3,'beat',0,1],[3.4,'slowon'],[3.4,'shot',0,1,{garrow:true}],[4.18,'slowoff'],[4.18,'hit',M,1.3],[4.9,'fall',M],[4.4,'free'],[4.38,'bolt1'],[4.55,'bolt2'],[5.17,'bolt3'],[5.43,'bolt4']],{level:1}],
  fire:[7,[[.6,'near',0,.9,{pan:-.5}],[1.5,'near',0,.6,{pan:.4,kind:'snow'}],[1.9,'near',0,1,{pan:.1}],[3.2,'far',285]]],
  wind:[40,[],{t0:0}],calm:[20,[],{level:1,t0:30}],
  talk:[12,[...shot(6)],{say:[[.5,'RUTH',"What's the flag doing?"],[4.6,'RUTH','Half flag, mark one. Once more.']]}],
  story:[46,[[.5,'door',M],[6,'snowcat',235],[21,'people',262]],{level:1,t0:30}],
  steps:[9,[[.5,'click'],[1.2,'bolt1'],[1.9,'bolt2'],[3.2,'bolt3'],[4,'bolt4'],[4.8,'magout'],[5.6,'magin'],[6.3,'tap'],[7,'gasp'],[7.9,'breathin']],{loud:false}],
};
const want=process.argv.slice(2),s=await serve(),br=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),p=await br.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>/no sound|rror/.test(m.text())&&console.log(m.text()));
await p.goto(`http://127.0.0.1:${s.port}/sfx/build/render.html`);await p.waitForFunction('window.OK===true',null,{timeout:20e3});
for(const n of want.length?want:Object.keys(SCENES)){const[sec,list,o]=SCENES[n],T=Date.now(),r=await p.evaluate(([a,b,c])=>window.RENDER(a,b,c),[sec,list,o||{}]),d=Buffer.from(r.data,'base64'),h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(36+d.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(48000,24);h.writeUInt32LE(192000,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(d.length,40);fs.writeFileSync(`out/shot/${n}.wav`,Buffer.concat([h,d]));console.log(n,sec+' s, peak',(20*Math.log10(r.peak)).toFixed(1),'dB, worked out in',((Date.now()-T)/1000).toFixed(1),'s')}
await br.close();s.close();process.exit(0);
