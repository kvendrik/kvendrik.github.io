import fs from 'fs';
import * as THREE from 'three';
for (const f of process.argv.slice(2)) {
  const j = JSON.parse(fs.readFileSync(f));
  const box = new THREE.Box3();
  const walk = (ni, parent) => {
    const n = j.nodes[ni]; const m = new THREE.Matrix4();
    if (n.matrix) m.fromArray(n.matrix); else m.compose(new THREE.Vector3(...(n.translation||[0,0,0])), new THREE.Quaternion(...(n.rotation||[0,0,0,1])), new THREE.Vector3(...(n.scale||[1,1,1])));
    const w = parent.clone().multiply(m);
    if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) { const a = j.accessors[p.attributes.POSITION]; const b = new THREE.Box3(new THREE.Vector3(...a.min), new THREE.Vector3(...a.max)).applyMatrix4(w); box.union(b); }
    for (const c of n.children||[]) walk(c, w);
  };
  for (const r of j.scenes[j.scene||0].nodes) walk(r, new THREE.Matrix4());
  const s = box.getSize(new THREE.Vector3());
  console.log(f.split('/').pop().padEnd(36), s.toArray().map(v=>v.toFixed(3)).join(' x '), ' min', box.min.toArray().map(v=>v.toFixed(2)).join(','));
}
