// how long the plans take (milliseconds), first and later calls. node cost.mjs
import {m,P,map,fake,C,run} from './scene.mjs';
const T=(n,f)=>{const a=performance.now(),r=f();console.log(n.padEnd(28),(performance.now()-a).toFixed(1),'ms');return r};
for(let k=0;k<3;k++){const M=fake();T('terraceMorning',()=>m.terraceMorning(M,P));T('  where at 331',()=>{for(const x of M.list)x.where(331)});const G=T('garrowComesOut',()=>m.garrowComesOut(M,P,331));T('  where +60',()=>{for(const x of M.list)x.where(391)});T('garrowFlees',()=>m.garrowFlees(M,P,G.garrow,421));T('alarm',()=>m.alarm(M,P,421,M.list));T('  where +60',()=>{for(const x of M.list)x.where(481)})}
{const M=fake();m.terraceMorning(M,P);m.garrowComesOut(M,P,331);const F=x=>{const o={};for(let i=0;i<300;i++)run(C,x.plan,345+i/60,345+i/60,(a,b)=>map.boot(a,b),1)};for(const n of['garrow','pack','with1'])T('pose x300 '+n,()=>F(M.list.find(x=>x.name===n)))}
