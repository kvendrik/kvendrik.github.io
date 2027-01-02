// node --import ./hook.mjs ff.mjs out.png "garrow|guard:bone:seed:wall,..." times az
import {THREE,falls,stand,M,box} from './real.mjs';import {Pic,skin,png} from './draw.mjs';const V=THREE.Vector3;
const [out,list,times='0,.1,.2,.35,.5,.65,.8,.95,1.1,1.4,1.8,2.6,4',az='0']=process.argv.slice(2),T=times.split(',').map(Number),pics=[];
for(const q of list.split(',')){const [who,bone,seed='7',wall='0',clip=who==='garrow'?'smoke':'idleCarbine']=q.split(':'),g=who==='garrow',m=stand({clip,kind:g?'garrow':'guardHood',seed:+seed,turn:32});m.pose(.4);m.root.updateMatrixWorld(true);const c=m.bones.pelvis.getWorldPosition(new V);
 const boxes=+wall?[box([c.x+2.4,.48,c.z-.44],[3.5,1.0,.46],-.13)]:[];const F=await falls({boxes}),p=m.bones[bone].getWorldPosition(new V),d=new V(.03,-.2,-.98).normalize();p.addScaledVector(d,-.1);const H=F.hit(m,{bone,point:p,dir:d,speed:600,seed:+seed,t:.4,kind:g?'garrow':undefined});
 const h0=H.parts.head.body.worldCom().y,Y=n=>H.parts[n].body.worldCom().y;let L=[];for(let k=0;k<240*2.4;k++){F.step();if(k%12===0)L.push([H.t,Y('head'),Y('pelvis'),Y('chest')])}
 const vmax=L.slice(1).map((a,i)=>[a[0],(L[i][1]-a[1])/(a[0]-L[i][0])]).sort((a,b)=>b[1]-a[1])[0];const t2=(k,h)=>L.find(a=>a[k]<h)?.[0].toFixed(2);
 console.log(q,'list',H.play?.name,'mirror',H.play?.mirror,'rest',!!H.play?.hold,'| hips<.4',t2(2,.4),'chest<.4',t2(3,.4),'head<.35',t2(1,.35),'| head fastest',vmax[1].toFixed(1),'m/s at',vmax[0].toFixed(2),'(free fall then',(9.81*vmax[0]).toFixed(1)+')','down',H.down?.toFixed(2),'end',H.end.toFixed(2));
 for(const t of T){F.seek(H,t);const P=new Pic(180,190),b=H.fig.b.pelvis.getWorldPosition(new V),fo=new V(b.x,.75,b.z),z=+az/57.3;P.cam(new V(Math.sin(z),.12,Math.cos(z)).normalize().multiplyScalar(60).add(fo),fo,2.3);P.floor(0,4);P.man(skin(m.root));pics.push(P)}
 const y=['handL','handR','foreL','foreR','calfL','calfR','footL','footR'].map(n=>n+' '+((H.parts[n].body.worldCom().y)*100).toFixed(0));console.log('   end heights cm:',y.join(' '))}
png(out,pics,T.length);
