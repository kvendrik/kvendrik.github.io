// Few draws. He and his things are 90 nets; every one of them costs a call in the picture, one in the shadow of the sun and one in the shade on the snow. Here they become a handful:
//   parts that are stiff and share a material (rifle, buckles, rounds, boots, both gloves ...) are one net; each part hangs on a bone of its own, and that bone is simply the old thing in the scene. So everything else goes on as before: it moves, turns, shows and hides the old things and knows nothing of this.
//   shadow and shade are drawn from plain shapes: the same things with about a seventh of their triangles, at most 1.4 mm beside the true surface (0.6 on a computer), all in one net.
//   const few=await gather({scene,keep:[roots that stay after the opening],open:[roots that leave with it],pose:t=>...});   few.update() after everything has its place, before the picture;   few.drop() when the opening is over
//   thin({root,camera}) for the men 280 m away: with the naked eye they are 3 to 6 points high. Then only plain bodies are drawn, no rifles, straps, grooves, flakes.   thin.update()
import * as THREE from 'three/webgpu';
import {MeshoptSimplifier as Si} from 'three/addons/libs/meshopt_simplifier.module.js';
import {SET} from './device.js';
const SMALL=SET.name!=='computer',NEAR=7,CONTACT=5;export const FINE=8,FAR=9; // layers: 7 shadow of the sun (look.js), 5 shade on the snow (contact.js), 8 what only a scope can see, 9 plain bodies for the naked eye
const ID=new THREE.Matrix4,Z=new Float32Array(16),M=new THREE.Matrix4;
const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true},mat0=o=>[].concat(o.material)[0];
// a skeleton whose bones belong to several old things; what is hidden shrinks to nothing
class Parts extends THREE.Skeleton{
  constructor(own){const B=[],I=[];for(const p of own){p.at=B.length;B.push(...p.bones);I.push(...p.inv)}super(B,I);this.own=own}
  look(){let any=false;for(const p of this.own){p.on=shown(p.o);any=any||p.on}return any}
  update(){const A=this.boneMatrices;for(const p of this.own){const n=p.bones.length;for(let i=0;i<n;i++){const k=(p.at+i)*16;if(p.on===false)A.set(Z,k);else M.multiplyMatrices(p.bones[i].matrixWorld,p.inv[i]).toArray(A,k)}}if(this.boneTexture)this.boneTexture.needsUpdate=true}
}
// what an old thing brings along: its bones, and how its points hang on them
const part=o=>{if(!o.isSkinnedMesh)return{o,bones:[o],inv:[ID]};return{o,bones:o.skeleton.bones,inv:o.skeleton.boneInverses.map(m=>m.clone().multiply(o.bindMatrix)),skin:true}};
// several nets in one. index: a shorter list of corners for each (or null), only: names of the attributes that are wanted
function join(parts,{index=null,only=null}={}){const g=new THREE.BufferGeometry,G=parts.map(p=>p.o.geometry),names=only||Object.keys(G[0].attributes).filter(k=>!/^skin/.test(k));
  const use=G.map((q,i)=>{const I=index?.[i]||q.index.array;if(!index)return{I,n:q.attributes.position.count,old:null};const map=new Int32Array(q.attributes.position.count).fill(-1),old=[],J=new Uint32Array(I.length);for(let k=0;k<I.length;k++){let v=map[I[k]];if(v<0){v=map[I[k]]=old.length;old.push(I[k])}J[k]=v}return{I:J,n:old.length,old}});
  const N=use.reduce((s,u)=>s+u.n,0),C=use.reduce((s,u)=>s+u.I.length,0),ix=N<65536?new Uint16Array(C):new Uint32Array(C);
  for(const k of names){const A=G.map(q=>q.attributes[k]),s=A[0].itemSize,same=A.every(a=>!a.isInterleavedBufferAttribute&&a.array.constructor===A[0].array.constructor&&a.normalized===A[0].normalized),T=same?A[0].array.constructor:Float32Array,out=new T(N*s);let at=0;
    A.forEach((a,i)=>{const u=use[i];if(same&&!u.old)out.set(a.array.subarray(0,u.n*s),at*s);else for(let v=0;v<u.n;v++){const w=u.old?u.old[v]:v;for(let c=0;c<s;c++)out[(at+v)*s+c]=same?a.array[w*s+c]:a.getComponent(w,c)}at+=u.n});g.setAttribute(k,new THREE.BufferAttribute(out,s,same&&A[0].normalized))}
  const J=new Uint16Array(N*4),W=new Uint8Array(N*4);let at=0,ci=0;
  parts.forEach((p,i)=>{const u=use[i],a=p.o.geometry.attributes;for(let v=0;v<u.n;v++){const w=u.old?u.old[v]:v,k=(at+v)*4;if(!p.skin){J[k]=p.at;W[k]=255;continue}let sum=0,top=0;for(let c=0;c<4;c++){J[k+c]=p.at+a.skinIndex.getComponent(w,c);const x=Math.round(a.skinWeight.getComponent(w,c)*255);W[k+c]=x;sum+=x;if(x>W[k+top])top=c}W[k+top]+=255-sum}for(let c=0;c<u.I.length;c++)ix[ci++]=u.I[c]+at;at+=u.n});
  g.setAttribute('skinIndex',new THREE.BufferAttribute(J,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true));g.setIndex(new THREE.BufferAttribute(ix,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3,50);g.boundingBox=new THREE.Box3(new THREE.Vector3(-50,-50,-50),new THREE.Vector3(50,50,50));return g}
// a shorter list of corners. P: places of the points (metres), Q: the same points in a second pose, which must stay right as well
function fewer(I,P,{keep,err,Q=null,flags=['Prune']}){if(I.length<900)return null;const t=Math.max(200,Math.ceil(I.length/3*keep))*3;if(t>=I.length)return null;const s=Si.getScale(P,3)||1,J=I instanceof Uint16Array||I instanceof Uint32Array?I:Uint32Array.from(I);
  const r=Q?Si.simplifyWithAttributes(J,P,3,Q,3,[1/s,1/s,1/s],null,t,err/s,flags):Si.simplify(J,P,3,t,err/s,flags);return r[0].slice()}
const places=o=>{const a=o.geometry.attributes.position;if(!o.isSkinnedMesh&&a.array instanceof Float32Array&&a.itemSize===3&&!a.isInterleavedBufferAttribute)return a.array;const P=new Float32Array(a.count*3),v=new THREE.Vector3;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);P.set([v.x,v.y,v.z],i*3)}return P};
const posed=o=>{const n=o.geometry.attributes.position.count,P=new Float32Array(n*3),v=new THREE.Vector3;o.skeleton?.update();for(let i=0;i<n;i++){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z}return P};
// an old thing that is not drawn itself any more: it keeps its place, its size and its name, its numbers go
const empty=o=>{const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const e=new THREE.BufferGeometry;e.boundingBox=g.boundingBox.clone();e.boundingSphere=new THREE.Sphere(new THREE.Vector3,1);o.geometry=e;g.dispose()};

const NOSUN=n=>/shade|glass|led$/i.test(n)||SMALL&&/snow|frost|crumb|lace|spring|buckle/i.test(n),NOSHADE=/snow|shade|crumb|glass|frost|ember|flame|smoke|lens/i; // as in look.js and contact.js
export async function gather({scene,keep=[],open=[],pose=null}){
  await Si.ready;const t0=performance.now(),err=SMALL?.0014:.0006,part_=SMALL?.13:.3,groups=[],gone=[],made={before:0,after:0,shapes:0,was:0};
  const one=(roots,name)=>{const R={name,skel:[],nets:[]},all=[];for(const r of roots)r?.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry.index&&o.geometry.attributes.position&&!Array.isArray(o.material))all.push(o)});scene.updateMatrixWorld(true);
    const even=o=>{const s=new THREE.Vector3;o.matrixWorld.decompose(new THREE.Vector3,new THREE.Quaternion,s);return Math.abs(s.x/s.y-1)<.02&&Math.abs(s.x/s.z-1)<.02},morph=o=>!!o.geometry.morphAttributes?.position?.length;
    const add=(list,g,m,sk,f)=>{const n=new THREE.SkinnedMesh(g,m);n.name=name+'_'+f;n.frustumCulled=false;n.matrixAutoUpdate=false;n.bindMode=THREE.DetachedBindMode;n.bind(sk,ID);scene.add(n);R.nets.push(n);if(!R.skel.includes(sk))R.skel.push(sk);return n};
    // ---- shapes for shadow and shade
    const cast=all.filter(o=>o.castShadow&&!mat0(o).transparent&&!NOSUN(o.name+' '+mat0(o).name)),stiff=cast.filter(o=>!morph(o)&&even(o)&&(!o.isSkinnedMesh||o.skeleton.bones.length<100)),soft=cast.filter(o=>!stiff.includes(o)&&o.isSkinnedMesh);
    for(const both of [true,false]){const L=stiff.filter(o=>SMALL?both:both===!NOSHADE.test(mat0(o).name+' '+o.name));if(!L.length)continue;const P=L.map(part),sk=new Parts(P);const X=L.map(o=>{const I=o.geometry.index.array,s=o.isSkinnedMesh?1:o.getWorldScale(new THREE.Vector3).x;return fewer(I,places(o),{keep:part_,err:err/s})||I});
      const g=join(P,{index:X,only:['position','normal']}),m=new THREE.MeshStandardMaterial({name:'shape',side:L.some(o=>mat0(o).side===THREE.DoubleSide)?THREE.DoubleSide:THREE.FrontSide}),n=add(L,g,m,sk,both?'shape':'shape_sun');n.castShadow=true;n.receiveShadow=false;n.layers.set(NEAR);if(both)n.layers.enable(CONTACT);n.userData.shape=1;for(const o of L){o.userData.shaped=1;made.was+=o.geometry.index.count/3}made.shapes+=g.index.count/3}
    // cloth that rolls and the cord: the same points, a shorter list of corners, right in both poses
    if(soft.length){const back=o=>/_back$/.test(mat0(o).name),S=soft.filter(o=>!back(o)||!soft.some(p=>mat0(p).name===mat0(o).name.replace(/_back$/,''))),big=S.filter(o=>o.geometry.index.count>6000);let A=null,B=null;if(pose&&big.length){pose(3);scene.updateMatrixWorld(true);A=big.map(posed);pose(35);scene.updateMatrixWorld(true);B=big.map(posed);pose(0);scene.updateMatrixWorld(true)}
      for(const o of soft){made.was+=o.geometry.index.count/3;o.userData.shaped=1;if(!S.includes(o))continue;const i=big.indexOf(o),q=o.geometry,g=new THREE.BufferGeometry;for(const k in q.attributes)g.setAttribute(k,q.attributes[k]);g.morphAttributes=q.morphAttributes;g.morphTargetsRelative=q.morphTargetsRelative;g.boundingSphere=new THREE.Sphere(new THREE.Vector3,50);g.boundingBox=new THREE.Box3().setFromBufferAttribute(q.attributes.position);
        const I=A&&i>=0?fewer(q.index.array,A[i],{keep:SMALL?.22:.5,err:err*1.5,Q:B[i]}):null;g.setIndex(I?new THREE.BufferAttribute(I,1):q.index);const n=new THREE.SkinnedMesh(g,o.material);n.name=o.name+'_shape';n.morphTargetInfluences=o.morphTargetInfluences;n.morphTargetDictionary=o.morphTargetDictionary;n.bindMode=o.bindMode;n.bind(o.skeleton,o.bindMatrix);n.frustumCulled=false;n.castShadow=true;n.layers.set(NEAR);if(!NOSHADE.test(mat0(o).name+' '+o.name))n.layers.enable(CONTACT);n.userData.shape=1;o.add(n);made.shapes+=g.index.count/3}}
    // ---- one net for each material
    const K=new Map;for(const o of all){const m=mat0(o);if(morph(o)||m.positionNode||m.transparent||!even(o)||o.isSkinnedMesh&&o.skeleton.bones.length>100)continue;const a=o.geometry.attributes,k=[m.uuid,Object.keys(a).filter(k=>!/^skin/.test(k)).sort(),o.receiveShadow,o.renderOrder].join();if(!K.has(k))K.set(k,[]);K.get(k).push(o)}
    made.before+=all.length;made.after+=all.length;for(const L of K.values()){if(L.length<2)continue;const P=L.map(part),sk=new Parts(P),n=add(L,join(P),L[0].material,sk,mat0(L[0]).name||'net');n.receiveShadow=L[0].receiveShadow;n.castShadow=false;n.renderOrder=L[0].renderOrder;made.after-=L.length-1;for(const o of L){o.layers.mask=0;gone.push(o)}}
    groups.push(R)};
  if(keep.length)one(keep,'near');if(open.length)one(open,'open');
  for(const o of gone){if(SMALL&&o.castShadow&&NOSUN(o.name+' '+mat0(o).name))o.userData.shaped=1; /* laces, springs, buckles: no shadow of their own on a phone */if(o.userData.shaped||!o.castShadow)empty(o)}
  const update=()=>{for(const g of groups)for(const s of g.skel){const on=s.look();for(const n of g.nets)if(n.skeleton===s)n.visible=on}};update();made.ms=Math.round(performance.now()-t0);
  const drop=()=>{const i=groups.findIndex(g=>g.name==='open');if(i<0)return;const[g]=groups.splice(i,1);for(const n of g.nets){scene.remove(n);n.geometry.dispose();n.geometry.attributes={};n.geometry.index=null;if(n.userData.shape)n.material.dispose()}for(const s of g.skel)s.dispose()};
  return{update,drop,made,groups}}

// flat puffs and veils that are seen from both sides need one draw, not two
export const once=root=>root.traverse(o=>{if(/^(veil|smoke|puff|breath|mist|wires|flakes|streak|rims)/.test(o.name))for(const m of [].concat(o.material||[]))if(m.transparent&&m.side===THREE.DoubleSide)m.forceSinglePass=true});

// ---- the men with the naked eye. Layer 8 (FINE) is switched on in the camera only for a scope or the field glasses, layer 9 (FAR) only without them
const TINY=/^(furrow|loose_snow|doorlight|carbine|body_gear|sling|looseSling|pot|fieldGlasses|breath|gap|door_lamp|face|goggles)/i;
export function thin({root,camera}){const done=new WeakSet;root.userData.thin=true;let n=-1,was=null;
  const scan=()=>{root.traverse(o=>{if(done.has(o)||!(o.isMesh||o.isPoints||o.isSprite)||o.userData.far)return;done.add(o);let t=false;for(let p=o;p&&p!==root;p=p.parent)if(TINY.test(p.userData?.name||p.name)||TINY.test(p.name)){t=true;break}
      if(t){o.layers.disable(0);o.layers.enable(FINE);return}
      if(!o.isSkinnedMesh||!/^body/.test(o.name)||o.geometry.index?.count<3000)return;const q=o.geometry,P=places(o),I=q.index.array,J=I instanceof Uint16Array||I instanceof Uint32Array?I:Uint32Array.from(I),r=Si.simplifySloppy(J,P,3,null,900,1)[0].slice();if(!r.length)return;
      const g=new THREE.BufferGeometry;for(const k in q.attributes)g.setAttribute(k,q.attributes[k]);if(q.morphAttributes?.position){g.morphAttributes=q.morphAttributes;g.morphTargetsRelative=q.morphTargetsRelative}g.setIndex(new THREE.BufferAttribute(r,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3,50);g.boundingBox=new THREE.Box3().setFromBufferAttribute(q.attributes.position);
      const f=new THREE.SkinnedMesh(g,o.material);f.name=o.name+'_far';f.userData.far=1;f.frustumCulled=false;f.bindMode=o.bindMode;f.bind(o.skeleton,o.bindMatrix);if(o.morphTargetInfluences){f.morphTargetInfluences=o.morphTargetInfluences;f.morphTargetDictionary=o.morphTargetDictionary}f.receiveShadow=o.receiveShadow;f.castShadow=false;f.layers.set(FAR);done.add(f);o.layers.disable(0);o.layers.enable(FINE);o.add(f)})};
  return{all(){camera.layers.enable(FINE);camera.layers.enable(FAR);was=null},update(){if(root.children.length!==n){n=root.children.length;scan()}const s=camera.fov<20;if(s===was)return;was=s;if(s){camera.layers.enable(FINE);camera.layers.disable(FAR)}else{camera.layers.disable(FINE);camera.layers.enable(FAR)}}}}

// ---- the ground round him lies in pieces that share their points, so that nothing outside the picture is drawn. Here the pieces of one material are one net again, sorted by direction, and only the stretch from the first to the last one in the picture is drawn: one call instead of five to nine.
//   const near=belt({root,camera});   near.update() before every picture, when the camera has its place
// On a phone it also puts things of the station that are smaller than a point for the naked eye on layer 8: only a scope or the glasses draw them.
const SPECK=/^(mug_on_wall|sheet_loose|st_signiron|st_things_stub_(things|snow)|st_lamp)$/;
export function belt({root,camera}){const camera0=camera,B=[],F=new THREE.Frustum,V=new THREE.Matrix4,box=new THREE.Box3;root.updateMatrixWorld(true);
  for(const n of ['snow','stones_rocks']){const g=root.getObjectByName(n),K=new Map;if(!g)continue;for(const o of g.children)if(o.isMesh&&o.geometry.index&&o.geometry.boundingBox&&!o.children.length){const k=o.material.uuid+o.renderOrder;if(!K.has(k))K.set(k,[]);K.get(k).push(o)}
    for(const L of K.values()){const A=L[0].geometry.attributes;if(L.length<2||L.some(o=>o.geometry.attributes.position!==A.position))continue;const at=o=>{const c=o.geometry.boundingBox.getCenter(new THREE.Vector3);return Math.atan2(c.x,-c.z)},S=L.map(o=>({o,a:at(o)})).sort((p,q)=>p.a-q.a);
      let cut=0,gap=-1;S.forEach((p,i)=>{const q=S[(i+1)%S.length],d=(q.a-p.a+Math.PI*2)%(Math.PI*2);if(d>gap){gap=d;cut=(i+1)%S.length}});const T=[...S.slice(cut),...S.slice(0,cut)].map(s=>s.o),N=T.reduce((s,o)=>s+o.geometry.index.count,0),ix=new(T.some(o=>o.geometry.index.array instanceof Uint32Array)?Uint32Array:Uint16Array)(N),R=[];let k=0;
      for(const o of T){const I=o.geometry.index.array;ix.set(I,k);R.push({from:k,to:k+I.length,box:o.geometry.boundingBox});k+=I.length}
      const G=new THREE.BufferGeometry;for(const a in A)G.setAttribute(a,A[a]);G.setIndex(new THREE.BufferAttribute(ix,1));G.boundingBox=R.reduce((b,r)=>b.union(r.box),new THREE.Box3);G.boundingSphere=G.boundingBox.getBoundingSphere(new THREE.Sphere);
      const m=new THREE.Mesh(G,L[0].material);m.name=n;m.receiveShadow=L[0].receiveShadow;m.castShadow=L[0].castShadow;m.renderOrder=L[0].renderOrder;if(m.material.transparent)m.material.forceSinglePass=true;for(const o of L)g.remove(o);g.add(m);m.updateMatrixWorld();B.push({m,R})}}
  if(SMALL)root.traverse(o=>{for(let p=o;p&&p!==root;p=p.parent)if(SPECK.test(p.name)){if(o.layers.isEnabled(0)){o.layers.disable(0);o.layers.enable(FINE)}break}});
  return{nets:B,update(camera=camera0){camera.updateMatrixWorld();F.setFromProjectionMatrix(V.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth);
    for(const b of B){let lo=-1,hi=0;for(const r of b.R)if(F.intersectsBox(box.copy(r.box).applyMatrix4(b.m.matrixWorld))){if(lo<0)lo=r.from;hi=r.to}b.m.visible=lo>=0;if(lo>=0)b.m.geometry.setDrawRange(lo,hi-lo)}}}}
