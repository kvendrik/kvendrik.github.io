// strips of falls seen from where the player lies (15 degrees above, camera at +z), without a browser.
// node --import ./hook.mjs view.mjs out.png "clip:bone:seed[:turn[:hit second[:kind[:how[:x[:wall]]]]]];..." [times] [width] [height] [metres high] [camera angle]
//   turn = degrees the man is turned away from the camera, wall=1: a low wall at his left hand
import './hook.mjs';const [out,list,times='.05,.1,.2,.3,.4,.5,.6,.7,.8,.9,1,1.15,1.3,1.6,2,3',w='150',h='170',high='2.3',az='0']=process.argv.slice(2);
const {THREE,falls,stand,box}=await import('./real.mjs');const {Pic,skin,png}=await import('./draw.mjs');const V=THREE.Vector3,T=times.split(',').map(Number),pics=[];
for(const q of list.split(';')){const [clip,bone,seed='1',turn='19',at='3',kind='garrow',how,x='0',wall]=q.split(':');const m=stand({clip,kind,seed:+seed,turn:+turn,at:+at,x:+x});m.pose(+at);m.root.updateMatrixWorld(true);
 const boxes=wall?[box([1.55,.5,-.1],[2.2,1.0,.34],-.30)]:[];const F=await falls({boxes}),p=m.bones[bone].getWorldPosition(new V),d=new V(.02,-.27,-.96).normalize();p.addScaledVector(d,-.1);const H=F.hit(m,{bone,point:p,dir:d,speed:760,seed:+seed,t:+at,how:how||undefined}),b0=m.bones.pelvis.getWorldPosition(new V);
 let foot=0,hand=0,down={};for(let t=0;t<3;t+=1/30){F.seek(H,t);const y=n=>m.bones[n].getWorldPosition(new V).y;foot=Math.max(foot,y('foot_l'),y('foot_r'));if(t>.1)hand=Math.max(hand,...['hand_l','hand_r'].map(n=>y(n)-y('spine_03')));if(down.head==null&&y('Head')<.45)down.head=t}
 for(const t of T){F.seek(H,t);const P=new Pic(+w,+h),fo=new V(b0.x,+high*.40,b0.z),e=15/57.3,a=+az/57.3;P.cam(new V(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(80).add(fo),fo,2*Math.atan(+high/2/80)*57.3);P.floor(0,3);for(const b of boxes)P.box(b);P.man(skin(m.root));pics.push(P)}
 console.log(q,'|',H.nerve.way,'| foot up to',foot.toFixed(2),'hand above chest',hand.toFixed(2),'head down at',down.head?.toFixed(2),'lies',H.down?.toFixed(2),'end',H.end.toFixed(2))}
png(out,pics,T.length);process.exit(0);
