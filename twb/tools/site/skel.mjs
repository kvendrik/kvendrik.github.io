import {io} from './lib.mjs';
const m=await io.read('out/men/men.glb'),c=await io.read('out/motion/clips.glb');
const names=d=>new Map(d.getRoot().listNodes().map(n=>[n.getName(),n]));
const g=m.getRoot().getDefaultScene()?.listChildren()??m.getRoot().listScenes()[0].listChildren();const gar=g.find(n=>n.getName()==='garrow');const M=new Map();gar.traverse(n=>M.set(n.getName(),n));const C=names(c);
let miss=[],d=0;for(const[k,n]of C){const o=M.get(k);if(!o){miss.push(k);continue}const a=n.getTranslation(),b=o.getTranslation(),qa=n.getRotation(),qb=o.getRotation();const e=Math.hypot(...a.map((x,i)=>x-b[i])),q=1-Math.abs(qa.reduce((s,x,i)=>s+x*qb[i],0));if(e>.002||q>.001){d++;if(d<12)console.log(k,e.toFixed(4),q.toFixed(4))}}
console.log('bones',C.size,'men',M.size,'missing',miss,'different',d);
for(const a of c.getRoot().listAnimations()){const t=Math.max(...a.listSamplers().map(s=>s.getInput().getMax([])[0]));const r=a.listChannels().find(x=>x.getTargetNode().getName()==='root'&&x.getTargetPath()==='translation');const o=r?.getSampler().getOutput();const l=o?o.getElement(o.getCount()-1,[]).map(x=>x.toFixed(2)).join(','):'-';console.log(a.getName(),t.toFixed(2)+'s','channels',a.listChannels().length,'root ends',l)}
