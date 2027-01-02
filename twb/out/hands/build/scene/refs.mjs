// Turns fitted hands into entries of work/poses.json (same names, same meaning) and writes a rig.json to try them.
import fs from 'node:fs';import {THREE,O} from './world.mjs';
const rig=JSON.parse(fs.readFileSync(process.env.RIG||O+'/assets/opening/rig.json')),W=rig.wrist,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const ax=M=>{const e=M.elements;return[0,4,8,12].map(i=>V(e[i],e[i+1],e[i+2]))},r5=v=>+v.toFixed(5);
// hand bone space of the right hand -> hand space of the file (origin moved to the wrist); left hand = mirror
const pt=(v,m=1)=>[v.x*m+W[0],v.y+W[1],v.z+W[2]].map(r5),dir=(v,m=1)=>[v.x*m,v.y,v.z].map(r5),box=(a,b,c,o,m)=>[0,1,2].map(i=>[dir(a,m)[i],dir(b,m)[i],dir(c,m)[i],pt(o,m)[i]]).concat([[0,0,0,1]]);
// Hr = hand bone in the axes of the thing, T = the point and axes that the timeline asks for (src/shots)
export const gripRef=(Hr,T)=>{const[x,y,z,o]=ax(Hr.clone().invert().multiply(T));return box(y,z.negate(),x.negate(),o,1)};
// the same for a left hand: the file keeps the mirrored twin
export const gripRefL=(Hr,T)=>{const[x,y,z,o]=ax(Hr.clone().invert().multiply(T));return box(y,z.negate(),x,o,-1)};
export const boxRef=(Hr,T,m=1)=>{const[x,y,z,o]=ax(Hr.clone().invert().multiply(T));if(m<0){x.negate()}return box(x,y,z,o,m)};
export const lineRef=(Hr,T,m=1)=>{const[,,z,o]=ax(Hr.clone().invert().multiply(T));return[pt(o,m),dir(z.clone().negate(),m)]};
export const round=p=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,v.map(a=>+a.toFixed(2))]));
export function tryRig(changes,file){const R=JSON.parse(JSON.stringify(rig));for(const k in changes)R.poses[k]={...(R.poses[k]||{ref:{},sides:'RL'}),...changes[k]};fs.writeFileSync(file,JSON.stringify(R));return file}
export const old=k=>rig.poses[k];
