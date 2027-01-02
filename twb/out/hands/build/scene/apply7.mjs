// writes the fitted holds of round 7 into poses.json entries: node apply7.mjs <poses.json in> <poses.json out> <rig.json out> name=fit.json ...
import fs from 'node:fs';import {THREE,O} from './world.mjs';import {gripRef,gripRefL,lineRef,round} from './refs.mjs';
const [,,pin,pout,rout,...L]=process.argv,P=JSON.parse(fs.readFileSync(pin)),R=JSON.parse(fs.readFileSync(O+'/assets/opening/rig.json')),I=new THREE.Matrix4(),tz=z=>new THREE.Matrix4().makeTranslation(0,0,z);
const K={round:['roundPinch','R',['round',.026]],stub:['cigPinch','R',['cig',.020]],tin:['tinHold','L'],stock:['stockHold','L'],grip:['rifleGrip','R'],lift:['foreLift','L'],screw:['screwGrip','L',['cyl',0]],bolt:['boltKnob','R',['knob',0]],lips:['smokeLips','R']};
for(const l of L){const[n,f]=l.split('='),J=JSON.parse(fs.readFileSync(f)),[name,side,line]=K[n],H=new THREE.Matrix4().fromArray(J.H),m=side==='L'?-1:1,ref={};if(line)ref[line[0]]=lineRef(H,tz(line[1]),m);ref.grip=side==='L'?gripRefL(H,I):gripRef(H,I);
  if(n==='grip'){const g=ref.grip,c=i=>[0,1,2].map(r=>g[r][i]),up=c(0),fw=c(1);Object.assign(ref,{fw,up,axis:up.map((v,i)=>-.962*v-.273*fw[i])})}
  P[name]={...(P[name]||{sides:'RL'}),shape:null,near:null,pose:round(J.pose),ref};console.log(name,'<-',f)}
fs.writeFileSync(pout,JSON.stringify(P));for(const k in P)R.poses[k]={pose:P[k].pose,ref:P[k].ref,sides:P[k].sides};fs.writeFileSync(rout,JSON.stringify(R));
