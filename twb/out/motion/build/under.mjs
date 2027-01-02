import {C,P,map,fake,m,run} from './scene.mjs';
const g=(x,z)=>map.boot(x,z)-.012,M=fake();m.terraceMorning(M,P);m.garrowComesOut(M,P,331);const x=M.list.find(x=>x.name===(process.argv[2]||'garrow'));
const F=run(C,x.plan,333,405,g,1/30);let L=[];for(const f of F)for(const s of[0,1])for(const k of['heel','sole']){const p=f[k][s],d=p[1]-g(p[0],p[2]);L.push([d,f.t,s?'R':'L',k,p[0],p[2],f.down[s]])}
L.sort((a,b)=>a[0]-b[0]);const seen=[];for(const l of L){if(seen.some(t=>Math.abs(t-l[1])<.5))continue;seen.push(l[1]);console.log((l[0]*100).toFixed(1),'cm at',l[1].toFixed(2),l[2],l[3],l[4].toFixed(2),l[5].toFixed(2),'planted',l[6]);if(seen.length>14)break}
const pot=M.list.find(x=>x.name==='pot'),B={};for(let t=60;t<400;t+=.1){const h=pot.where(t);if(map.blocked(h.x,h.z)){const k=h.x.toFixed(0)+','+h.z.toFixed(0);(B[k]??=[]).push(t.toFixed(0))}}console.log('pot blocked at',Object.entries(B).map(([k,v])=>k+' x'+v.length+' from '+v[0]).join(' | '));const p=P.points;console.log('nextcar',p.nextcar.x,p.nextcar.z,'bay',p.bay.x,p.bay.z);
for(let z=-3;z<=3;z+=.5){let s='';for(let X=-4;X<=8;X+=.5)s+=map.blocked(p.nextcar.x+X,p.nextcar.z+z,.2)?'#':'.';console.log(s,z)}
