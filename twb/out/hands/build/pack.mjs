// packs the geometry of a .glb with meshopt (EXT_meshopt_compression); pictures and clips stay as they are. node pack.mjs in.glb out.glb
import fs from 'node:fs';import {MeshoptEncoder as M} from './meshopt_encoder.mjs';await M.ready;
const [,,a,b]=process.argv,d=fs.readFileSync(a),n=d.readUInt32LE(12),j=JSON.parse(d.subarray(20,20+n)),bin=d.subarray(28+n),use=new Map();
for(const m of j.meshes)for(const p of m.primitives){use.set(j.accessors[p.indices].bufferView,p.indices);for(const k in p.attributes)use.set(j.accessors[p.attributes[k]].bufferView,p.attributes[k])}
const S={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},T={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},out=[];let len=0,fall=0;
const put=x=>{while(len%4){out.push(Buffer.alloc(1));len++}const o=len;out.push(Buffer.from(x));len+=x.length;return o};
j.bufferViews.forEach((v,i)=>{const raw=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
 if(use.has(i)){const c=j.accessors[use.get(i)],s=v.byteStride||S[c.componentType]*T[c.type],ix=c.type==='SCALAR';let q=new Uint8Array(raw);
  if(c.componentType===5126){const f=new Float32Array(q.buffer);const g=c.type==='VEC3'?65536:16384*2;for(let k=0;k<f.length;k++)f[k]=Math.round(f[k]*g)/g}
  const e=M.encodeGltfBuffer(q,c.count,s,ix?'TRIANGLES':'ATTRIBUTES'),o=put(e);const w={buffer:1,byteOffset:fall,byteLength:raw.length,extensions:{EXT_meshopt_compression:{buffer:0,byteOffset:o,byteLength:e.length,byteStride:s,count:c.count,mode:ix?'TRIANGLES':'ATTRIBUTES'}}};if(v.byteStride)w.byteStride=v.byteStride;if(v.target)w.target=v.target;fall+=raw.length+(4-raw.length%4)%4;j.bufferViews[i]=w}
 else{v.byteOffset=put(raw)}});
while(len%4){out.push(Buffer.alloc(1));len++}
j.buffers=[{byteLength:len},{byteLength:fall,extensions:{EXT_meshopt_compression:{fallback:true}}}];for(const k of['extensionsUsed','extensionsRequired'])j[k]=[...new Set([...(j[k]||[]),'EXT_meshopt_compression'])];
for(const m of j.meshes)for(const p of m.primitives){const c=j.accessors[p.attributes.POSITION];c.min=c.min.map(x=>x-1e-5);c.max=c.max.map(x=>x+1e-5)}
let t=Buffer.from(JSON.stringify(j));t=Buffer.concat([t,Buffer.alloc((4-t.length%4)%4,32)]);const h=Buffer.alloc(20);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+t.length+len,8);h.writeUInt32LE(t.length,12);h.write('JSON',16);const g=Buffer.alloc(8);g.writeUInt32LE(len,0);g.write('BIN\0',4);
fs.writeFileSync(b,Buffer.concat([h,t,g,...out]));console.log(b,Math.round(fs.statSync(b).size/1024)+' KB');
