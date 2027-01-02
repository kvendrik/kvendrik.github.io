import '../../motion/build/hook.mjs';
const {P}=await import('../../../test/scene.mjs');P.root.updateWorldMatrix(true,true);let n=0;P.root.traverse(o=>{if(o.isMesh){const c=o.geometry.index.count/3;n+=c;console.log(o.name,c)}});console.log(n);process.exit(0);
