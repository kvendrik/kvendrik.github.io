import {world,THREE} from './world.mjs';import {HOVER,STUB} from './holds7.mjs';const A=await world({src:process.env.SRC}),C=A.C,V=C.V,r=v=>'['+v.toArray().map(x=>+x.toFixed(4)).join(',')+']';C.A=A;
{const M=HOVER(C);C.S.at(97);M.premultiply(C.S.w('rifle').clone().invert());const e=M.elements;console.log('HOVER',`{p:${r(V(e[12],e[13],e[14]))},d:${r(V(-e[8],-e[9],-e[10]))}}`)}
{const e=STUB(C).elements;console.log('STUB',`{p:${r(V(e[12],e[13],e[14]))},d:${r(V(-e[8],-e[9],-e[10]))}}`)}
