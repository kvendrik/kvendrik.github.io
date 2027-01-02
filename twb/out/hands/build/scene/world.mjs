// The real opening scene (src/opening.js) without a picture: same timeline, arms and models, in plain node. Used by check.mjs and fit.mjs.
import {registerHooks} from 'node:module';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
export const O=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../..');const VP=O+'/vendor/package/';
const map={'three':'build/three.webgpu.js','three/webgpu':'build/three.webgpu.js','three/tsl':'build/three.tsl.js'},stub=s=>'data:text/javascript,'+encodeURIComponent(s);
registerHooks({resolve(s,c,n){if(map[s])return{url:pathToFileURL(VP+map[s]).href,shortCircuit:true};if(s.startsWith('three/addons/'))return{url:pathToFileURL(VP+'examples/jsm/'+s.slice(13)).href,shortCircuit:true};
  if(s==='./look.js')return{url:stub('export const gltf=()=>globalThis.GLTFSTUB'),shortCircuit:true};if(s==='./ledge.js')return{url:stub('export const ledge=()=>globalThis.PLACE'),shortCircuit:true};if(s==='./smoke.js')return{url:stub('export class Smoke{update(){}}'),shortCircuit:true};return n(s,c)}});
globalThis.self=globalThis;globalThis.requestAnimationFrame??=()=>0;const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:(()=>({addColorStop(){}})),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({getContext:()=>ctx,width:0,height:0,style:{}}),createElementNS:()=>({style:{}})};
const THREE=await import('three/webgpu');const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'),{MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js');await MeshoptDecoder.ready;
export {THREE};
// a glb without its pictures
const bare=f=>{const b=fs.readFileSync(f),l=b.readUInt32LE(12),J=JSON.parse(b.subarray(20,20+l));for(const m of J.materials||[]){for(const k of Object.keys(m))if(!['name','doubleSided'].includes(k))delete m[k]}delete J.textures;delete J.images;delete J.samplers;J.extensionsUsed=(J.extensionsUsed||[]).filter(x=>/meshopt|quant/i.test(x));J.extensionsRequired=J.extensionsUsed;
  let j=Buffer.from(JSON.stringify(J));j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]);const rest=b.subarray(20+l),h=Buffer.alloc(20);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(20+j.length+rest.length,8);h.writeUInt32LE(j.length,12);h.write('JSON',16);const o=Buffer.concat([h,j,rest]);return o.buffer.slice(o.byteOffset,o.byteOffset+o.length)};
export const load=f=>new Promise((y,n)=>{const l=new GLTFLoader();l.setMeshoptDecoder(MeshoptDecoder);l.parse(bare(f),'',y,n)});
export async function world({src=O+'/src',rig=process.env.RIG||O+'/assets/opening/rig.json',hands=process.env.HANDS||O+'/out/hands/hands.glb'}={}){
  const H=JSON.parse(fs.existsSync(O+'/out/hands/work/heights.json')?fs.readFileSync(O+'/out/hands/work/heights.json'):'null');
  globalThis.PLACE={height:(x,z)=>H?H.y[Math.max(0,Math.min(H.ny-1,Math.round((z-H.z0)/H.s)))*H.nx+Math.max(0,Math.min(H.nx-1,Math.round((x-H.x0)/H.s)))]:0,wind:()=>new THREE.Vector3(5,0,0),update(){},points:{}};
  const cache=globalThis.GLTFC??={};globalThis.GLTFSTUB={loadAsync:async u=>{const n=path.basename(u);return cache[n]??=await load(n==='hands.glb'?hands:O+'/assets/opening/'+n)}};
  globalThis.fetch=async()=>({json:async()=>typeof rig==='object'?rig:JSON.parse(fs.readFileSync(rig))});
  const {opening}=await import(pathToFileURL(src+'/opening.js').href),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,16/9,.012,6000);
  const A=await opening({r:null,scene,sun:null,camera},{place:true});A.scene=scene;return A}
