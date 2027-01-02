// the test figure with his clips, and falls started from any moment of a clip. KIND=guardPack: the real man of out/men/men.glb instead
import './hook.mjs';export const THREE=await import('three');const {glb}=await import('./load.mjs');
export const {falls,box,drum,pole}=await import('../../../src/fall.js');const {clone}=await import('three/addons/utils/SkeletonUtils.js'),clone0=clone;const dl=n=>new URL(`../dl/${n}.glb`,import.meta.url).pathname;
const base=await glb(dl('Neutral_ID')),clips={};let lift=.056;
// how the bones are turned with the arms out: always from the library. The real men are bound to their bones with the arms down
export const rest0={};{const f=clone0(base.scene),k=[];f.traverse(o=>{if(o.isSkinnedMesh)k.push(o.skeleton)});k[0].pose();f.updateMatrixWorld(true);f.traverse(o=>{if(o.isBone)rest0[o.name]=o.getWorldQuaternion(new THREE.Quaternion())})}
if(process.env.KIND){const f=await glb(new URL('../../men/men.glb',import.meta.url).pathname),real=o=>o.userData?.name||o.name;let k=null;f.scene.updateMatrixWorld(true);f.scene.traverse(o=>{if(real(o)===process.env.KIND)k??=o});k.removeFromParent();k.position.set(0,0,0);k.traverse(o=>{o.name=real(o);if(/^(gogglesUp|face)$/.test(o.name)&&o.isMesh)o.visible=false});base.scene=k}
export const clip=async n=>clips[n]??=(await glb(dl(n))).animations[0];
export async function man(name,face=0){const root=new THREE.Group(),fig=clone(base.scene);root.add(fig);root.rotation.y=face;const mixer=new THREE.AnimationMixer(fig),c=await clip(name);mixer.clipAction(c).play();const r=[];fig.traverse(o=>{if(o.name==='root')r.push(o)});
  const m={root,name,fig,r:r[0],pose(t){mixer.setTime(t);root.updateMatrixWorld(true)}};return m}
export const at0=(m,t)=>{m.pose(t);m.fig.position.set(-m.r.position.x,lift,-m.r.position.z)/* the soles of this figure stand 5.6 cm under the floor in every clip */;m.pose(t)};
export async function speeds(name,step=1){const c=await clip(name),k=c.tracks.find(t=>t.name==='root.position'),I=k.createInterpolant(),o=[];for(let t=1;t<c.duration-1;t+=step){const a=[...I.evaluate(t-.25)],b=[...I.evaluate(t+.25)];o.push([+t.toFixed(1),+(Math.hypot(b[0]-a[0],b[2]-a[2])*2).toFixed(2),+(Math.atan2(b[0]-a[0],b[2]-a[2])*57.3).toFixed(0)])}return o}

if(process.env.KIND){lift=0;const m=await man('Neutral_ID'),v=new THREE.Vector3;at0(m,2);let lo=9;m.root.traverse(o=>{if(!o.isSkinnedMesh)return;o.skeleton.update();const P=o.geometry.attributes.position;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);o.applyBoneTransform(i,v);lo=Math.min(lo,v.applyMatrix4(o.matrixWorld).y)}});lift=-lo;console.log(process.env.KIND,'soles lifted by',(lift*100).toFixed(1),'cm')}
