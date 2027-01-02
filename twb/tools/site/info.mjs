import {io} from './lib.mjs';
for(const f of process.argv.slice(2)){const d=await io.read(f),r=d.getRoot();console.log('==',f);
 for(const t of r.listTextures())console.log('  tex',t.getName()||t.getURI(),t.getMimeType(),t.getSize()?.join('x'),t.getImage().length);
 for(const a of r.listAnimations())console.log('  clip',a.getName(),Math.max(...a.listSamplers().map(s=>s.getInput().getMax([])[0])).toFixed(2));
 for(const m of r.listMeshes()){let n=0;for(const p of m.listPrimitives())n+=(p.getIndices()??p.getAttribute('POSITION')).getCount()/3;console.log('  mesh',m.getName(),n,m.listPrimitives().map(p=>p.getMaterial()?.getName()+':'+p.listSemantics().join(',')).join(' | ').slice(0,200))}}
