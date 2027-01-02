import './hook.mjs';const THREE=await import('three');const {glb}=await import('./load.mjs');
const g=await glb(new URL('../dl/Neutral_FW.glb',import.meta.url).pathname);g.scene.updateMatrixWorld(true);const v=new THREE.Vector3(),q=new THREE.Quaternion();
g.scene.traverse(o=>{let d=0;for(let p=o;p;p=p.parent)d++;o.getWorldPosition(v);o.getWorldQuaternion(q);console.log(' '.repeat(d)+o.type,o.name,v.toArray().map(x=>x.toFixed(3)).join(','),'q',q.toArray().map(x=>x.toFixed(3)).join(','),'s',o.scale.toArray().map(x=>x.toFixed(2)).join(','),o.isMesh?o.geometry.attributes.position.count:'')});
for(const a of g.animations)console.log(a.name,a.duration,a.tracks.map(t=>t.name+':'+t.times.length).join(' '));
