import {m,fake,P,C} from '../../test/scene.mjs';
const M=fake();m.terraceMorning(M,P);m.garrowComesOut(M,P,331,{cut:false});
for(const x of M.list){const{do:d,at,face,potAt,show,look,...o}=x.opt;console.log(x.name,JSON.stringify(o))}
const keys={};for(const k in C.clips)for(const[a,v]of Object.entries(C.clips[k].ex))(keys[a]??=[]).push(k+':'+JSON.stringify(v).slice(0,60));for(const a in keys)console.log(a,keys[a].length,keys[a].slice(0,2).join(' | '));
console.log(Object.entries(C.clips).map(([k,c])=>k+' '+c.dur.toFixed(1)+(c.ex.gait?'g':'')+(c.ex.loopIn!=null?'L':'')+(Object.keys(c.props).join('+')&&'['+Object.keys(c.props)+']')).join(', '));
