// Puts the fitted holds into the piece. node install.mjs [candidate rig.json]   with a file: remembers its poses that differ from work/poses.json in fitted.json; always: writes fitted.json over work/poses.json
// (solve_all.sh makes the first version of the poses against single shapes; the poses in fitted.json were fitted against the real rifle, tin, scope in the real scene and win)
import fs from 'node:fs';import {O} from './world.mjs';
const F=O+'/out/hands/build/scene/fitted.json',P=O+'/out/hands/work/poses.json',J=f=>JSON.parse(fs.readFileSync(f)),fit=fs.existsSync(F)?J(F):{},pos=J(P);
if(process.argv[2]){const c=J(process.argv[2]).poses;for(const k in c){const a=pos[k];if(!a||JSON.stringify([a.pose,a.ref])!==JSON.stringify([c[k].pose,c[k].ref]))fit[k]={pose:c[k].pose,ref:c[k].ref,sides:a?.sides||c[k].sides||'RL'}}fs.writeFileSync(F,'{\n'+Object.entries(fit).map(([k,v])=>`"${k}":${JSON.stringify(v)}`).join(',\n')+'\n}\n')}
for(const k in fit){const g=fit[k].ref?.grip;if(g){const c=i=>[0,1,2].map(r=>g[r][i]),up=c(0),fw=c(1);Object.assign(fit[k].ref,{fw,up,axis:up.map((v,i)=>-.962*v-.273*fw[i])})}}      // axis: down along the leaning grip
for(const k in fit)pos[k]={shape:null,near:null,...pos[k],...fit[k]};fs.writeFileSync(P,JSON.stringify(pos));console.log('fitted:',Object.keys(fit).join(' '));
