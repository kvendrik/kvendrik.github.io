// The scene at some moments as plain triangles, for quick.py.  node dump.mjs out.bin --t 78,97.2 [--rig f] [--hands f] [--src dir] [--cam x,y,z --to x,y,z --fov 40] [--in thing --cam offset in its axes]
import fs from 'node:fs';import {world,THREE} from './world.mjs';
const a=process.argv.slice(2),opt=(k,d)=>{const i=a.indexOf('--'+k);if(i<0)return d;const v=a[i+1];a.splice(i,2);return v},T=opt('t','0').split(',').map(Number),rig=opt('rig'),hands=opt('hands'),src=opt('src'),cam=opt('cam'),to=opt('to'),fov=+opt('fov','40'),inn=opt('in'),N=s=>new THREE.Vector3(...s.split(',').map(Number));
const A=await world({...(rig?{rig}:{}),...(hands?{hands}:{}),...(src?{src}:{})}),G=A.C.G,parts=[],head=[];let n=0;const put=x=>{const b=Buffer.from(x.buffer,x.byteOffset,x.byteLength);parts.push(b);const o=n;n+=b.length;return o};
const v=new THREE.Vector3(),seen=new Map();
for(const t of T){A.set(t);A.scene.updateMatrixWorld(true);const c=A.camera;c.updateMatrixWorld(true);const e=c.matrixWorld.elements,ob=[];let eye=[e[12],e[13],e[14]],fwd=[-e[8],-e[9],-e[10]],up=[e[4],e[5],e[6]],fo=c.fov;
  if(cam){const M=inn?A.C.S.at(t).w(inn):new THREE.Matrix4(),p=N(cam).applyMatrix4(M),q=N(to).applyMatrix4(M);eye=p.toArray();fwd=q.sub(p).normalize().toArray();up=[0,1,0];fo=fov}
  for(const[k,g]of Object.entries(G)){if(['hands','rifle','radio','roll','tin','cigarette','stub','cartridge','legs'].includes(k))g.scene.traverse(o=>{if(!o.isMesh)return;let vis=true;for(let q=o;q;q=q.parent)if(!q.visible)vis=false;if(!vis)return;const P=o.geometry.attributes.position,U=o.geometry.attributes.uv,I=o.geometry.index;
    if(o.isSkinnedMesh)o.skeleton.update();const W=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){if(o.isSkinnedMesh||o.morphTargetInfluences)o.getVertexPosition(i,v);else v.fromBufferAttribute(P,i);v.applyMatrix4(o.matrixWorld).toArray(W,i*3)}
    let u=0,f;if(!seen.has(o)){const w=new Float32Array(P.count*2);if(U)for(let i=0;i<P.count;i++){w[i*2]=U.getX(i);w[i*2+1]=U.getY(i)}const F=new Int32Array(I?I.count:P.count);for(let i=0;i<F.length;i++)F[i]=I?I.getX(i):i;seen.set(o,[put(w),put(F),F.length/3])}
    [u,f]=seen.get(o);ob.push({k,name:o.name,mat:o.material?.name||'',p:put(W),n:P.count,u,f,nf:seen.get(o)[2]})})}
  head.push({t,eye,fwd,up,fov:fo,ob})}
fs.writeFileSync(a[0],Buffer.concat(parts));fs.writeFileSync(a[0]+'.json',JSON.stringify(head));
