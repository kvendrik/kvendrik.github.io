// puts found ways into a copy of the scene: node ways_write.mjs <src dir> a.json [b.json ...]
import fs from 'node:fs';const[,,src,...l]=process.argv,f=src+'/shots/10-ways.js',W={};for(const x of l)Object.assign(W,JSON.parse(fs.readFileSync(x)));const s=fs.readFileSync(f,'utf8');
const t=Object.entries(W).sort((a,b)=>+a[0].slice(1)-+b[0].slice(1)).map(([k,w])=>`  '${k}':{f:[${w.f}],off:[${w.v.slice(0,3)}],near:[${w.v.slice(3,6)}],open:${w.v[6]},close:${w.v[7]}${w.v.length>8?`,mid:[${w.v.slice(8,11)}],rot:[${w.v.slice(11,13)}]`:''}${w.lead?',lead:'+w.lead:''}}`).join(',\n');
fs.writeFileSync(f,s.replace(/export const WAYS=\{[\s\S]*?\n?\};\n/,()=>'export const WAYS={\n'+t+'\n};\n'));console.log(Object.keys(W).length,'ways')
