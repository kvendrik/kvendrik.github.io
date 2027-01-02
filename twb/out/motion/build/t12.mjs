import {C,P,map,fake,m,run} from './scene.mjs';const M=fake();m.terraceMorning(M,P);const x=M.list.find(x=>x.name==='roof'),y0=map.top(...x.opt.at);console.log('at',x.opt.at,'y0',y0);
for(let z=-277.2;z>-278.1;z-=.1)console.log(z.toFixed(1),[-31.9,-31.8,-31.7,-31.6,-31.5,-31.4].map(X=>map.top(X,z).toFixed(3)).join(' '),' man uses',[-31.8,-31.6].map(X=>M.ground?.(X,z)?.toFixed?.(3)).join(' '))
