// the rest pose of the shared skeleton, for src/fall.js: the world turn of every main bone
import './hook.mjs';const THREE=await import('three');const {glb}=await import('./load.mjs');
const g=await glb(new URL('../dl/Neutral_ID.glb',import.meta.url).pathname);g.scene.updateMatrixWorld(true);const o={},q=new THREE.Quaternion();g.scene.traverse(b=>{if(b.isBone&&!/index|middle|ring|pinky|thumb|leaf/.test(b.name))o[b.name]=b.getWorldQuaternion(q).toArray().map(x=>+x.toFixed(5))});console.log(JSON.stringify(o));
