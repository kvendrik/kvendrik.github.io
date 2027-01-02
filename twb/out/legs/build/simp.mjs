// fewer triangles: node simp.mjs in.json out.json   in.json: {x,n,uv: base64 float32, lock: base64 uint8 (1 = seen), f: base64 uint32, hidden:<triangles for the unseen part>, seen:<triangles for the seen part>, wn, wu}
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import fs from 'node:fs';
const T='/tmp/twb/out/legs/tmp/npm/',imp=async n=>import(pathToFileURL(createRequire(T).resolve(n)).href);
const {MeshoptSimplifier:S}=await imp('meshoptimizer');await S.ready;S.useExperimentalFeatures=true;
const J=JSON.parse(fs.readFileSync(process.argv[2])),B=(s,C)=>{const b=Buffer.from(s,'base64');return new C(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))};
const x=B(J.x,Float32Array),n=B(J.n,Float32Array),uv=B(J.uv,Float32Array),seen=B(J.seen_v,Uint8Array);let f=B(J.f,Uint32Array);const N=x.length/3,A=new Float32Array(N*5);
for(let i=0;i<N;i++){A[i*5]=n[i*3];A[i*5+1]=n[i*3+1];A[i*5+2]=n[i*3+2];A[i*5+3]=uv[i*2];A[i*5+4]=uv[i*2+1]}
const wn=J.wn??.02,wu=J.wu??.0,w=k=>[wn*k,wn*k,wn*k,wu,wu];const cnt=()=>{let h=0;for(let i=0;i<f.length;i+=3)if(!seen[f[i]]&&!seen[f[i+1]]&&!seen[f[i+2]])h++;return[h,f.length/3-h]};
console.log('start hidden, seen',cnt());let e;
if(J.hidden!=null){const c=cnt();[f,e]=S.simplifyWithAttributes(f,x,3,A,5,w(.2),seen,Math.max(3,(J.hidden+c[1])*3),J.eh??.03,['ErrorAbsolute','LockBorder']);console.log('hidden done',cnt(),'error',e)}
if(J.seen!=null){const c=cnt();[f,e]=S.simplifyWithAttributes(f,x,3,A,5,w(1),null,(J.seen+(J.hidden!=null?c[0]:0))*3,J.es??.004,['ErrorAbsolute','LockBorder']);console.log('seen done',cnt(),'error',e)}
fs.writeFileSync(process.argv[3],JSON.stringify({f:Buffer.from(f.buffer,f.byteOffset,f.byteLength).toString('base64')}));
