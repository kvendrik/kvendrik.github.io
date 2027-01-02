// simp.mjs job.json : meshoptimizer for light.py. job = [{idx,pos,att,lock,na,w,target,error,flags,out}] with raw little-endian files
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import fs from 'node:fs';
const R=createRequire('/tmp/twb/package.json');const {MeshoptSimplifier:S}=await import(pathToFileURL(R.resolve('meshoptimizer')).href);await S.ready;
const rd=(f,T)=>{const b=fs.readFileSync(f);return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))};
for(const j of JSON.parse(fs.readFileSync(process.argv[2],'utf8'))){
  const I=rd(j.idx,Uint32Array),P=rd(j.pos,Float32Array),A=rd(j.att,Float32Array),L=j.lock?rd(j.lock,Uint8Array):null;
  const [o,e]=S.simplifyWithAttributes(I,P,3,A,j.na,j.w,L,Math.floor(j.target)*3,j.error,j.flags||[]);
  fs.writeFileSync(j.out,Buffer.from(o.buffer,o.byteOffset,o.byteLength));console.log(j.name,I.length/3,'->',o.length/3,'error mm',(e*S.getScale(P,3)*1e3).toFixed(3));
}
