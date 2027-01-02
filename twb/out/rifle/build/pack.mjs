// Squeezes the mesh and animation data of a glb with meshopt (EXT_meshopt_compression, read by three's MeshoptDecoder). Pictures and names stay as they are.
// node pack.mjs in.glb out.glb   needs the npm package meshoptimizer (MIT) next to it or in MESHOPT=<folder of the package>
import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const dir=process.env.MESHOPT||'meshoptimizer',{MeshoptEncoder:E}=await import(process.env.MESHOPT?pathToFileURL(dir+'/index.js').href:dir);await E.ready;
const b=fs.readFileSync(process.argv[2]),n=b.readUInt32LE(12),J=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n),out=[];let at=0,was=0,now=0;
const use=J.bufferViews.map(()=>({})),size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},bytes={5121:1,5122:2,5123:2,5125:4,5126:4};
J.accessors.forEach(a=>{const u=use[a.bufferView];u.a=a});for(const m of J.meshes)for(const p of m.primitives){use[J.accessors[p.indices].bufferView].index=1;for(const k in p.attributes)use[J.accessors[p.attributes[k]].bufferView].attr=k}
const add=x=>{while(at%4){out.push(Buffer.alloc(1));at++}const o=at;out.push(Buffer.from(x));at+=x.length;return o};let fall=0;
J.bufferViews.forEach((v,i)=>{const u=use[i],src=bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);if(!u.a||v.byteLength<200){v.byteOffset=add(src);return}
  const a=u.a,st=v.byteStride||size[a.type]*bytes[a.componentType];let data=new Uint8Array(src),mode='ATTRIBUTES',filter='NONE';
  if(u.index)mode='TRIANGLES';else if(a.componentType===5126&&a.type==='VEC3'){data=E.encodeFilterExp(new Float32Array(data.buffer.slice(data.byteOffset,data.byteOffset+data.length)),a.count,st,15);data=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);filter='EXPONENTIAL'}   // 15 bits: finer than 2 hundredths of a millimetre
  const enc=E.encodeGltfBuffer(data,a.count,st,mode);was+=v.byteLength;now+=enc.length;if(enc.length>=v.byteLength){v.byteOffset=add(src);return}
  const o=add(enc);v.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:o,byteLength:enc.length,byteStride:st,count:a.count,mode,...(filter==='NONE'?{}:{filter})}};v.buffer=1;v.byteOffset=fall;fall+=Math.ceil(v.byteLength/4)*4});
while(at%4){out.push(Buffer.alloc(1));at++}J.buffers=[{byteLength:at},{byteLength:fall,extensions:{EXT_meshopt_compression:{fallback:true}}}];for(const k of ['extensionsUsed','extensionsRequired'])J[k]=[...new Set([...(J[k]||[]),'EXT_meshopt_compression'])];
let js=Buffer.from(JSON.stringify(J));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const B=Buffer.concat(out),h=Buffer.alloc(20),h2=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+js.length+B.length,8);h.writeUInt32LE(js.length,12);h.write('JSON',16);h2.writeUInt32LE(B.length,0);h2.write('BIN\0',4);
fs.writeFileSync(process.argv[3],Buffer.concat([h,js,h2,B]));console.log('geometry',(was/1e6).toFixed(2),'>',(now/1e6).toFixed(2),'MB, file',((28+js.length+B.length)/1e6).toFixed(2),'MB');
