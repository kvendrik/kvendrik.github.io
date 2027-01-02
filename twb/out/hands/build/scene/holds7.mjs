// Round 7 holds: every one fitted on the real thing with the player's picture as part of the goal (fit7.mjs)
import {THREE} from './world.mjs';
const TIP=[0,.012,-.008],PAD=[0,.011,-.0085],V=(...a)=>new THREE.Vector3(...a);
// a point of the picture at time t: u,v from 0 to 1, depth in metres
export const at=(C,t,u,v,d)=>{const M=C.head(t);C.A.set(t);const h=Math.tan(C.A.camera.fov*Math.PI/360);return V((u*2-1)*h*16/9*d,(1-v*2)*h*d,-d).applyMatrix4(M)};
const along=(o,dir,up=V(0,1,0))=>{const z=dir.clone().negate().normalize(),x=up.clone().cross(z).normalize();return new THREE.Matrix4().makeBasis(x,z.clone().cross(x),z).setPosition(o)};
export const HOVER=C=>{const b=at(C,97,.775,.475,.335),t=at(C,97,.668,.605,.352),d=t.clone().sub(b).normalize();return along(b.clone().addScaledVector(d,.034),d)};
export const STUB=C=>{const c=at(C,21,.585,.40,.36),q=at(C,21,.545,.43,.357);return along(c,q.clone().sub(c))};
const PINCH=[40,3,40,14,44,-3,42,16,58,-3,60,33,62,-6,64,36,14,10,10,4,4,3,8];
export default{
  // the round in the light beside the open breech, as in open5-round: thumb under it on the near side, index and middle on the far side, all on the rear third
  round:C=>({side:'R',t:[97],thing:()=>HOVER(C),move:['cartridge'],only:['cartridge'],solids:(C,s)=>s(C.G.cartridge,['cartridge'],.006),step:22,pose:PINCH,s:[.03,.4],tol:.9,nat:.8,
    world:{from:[0,0,.03],off:[.115,-.012,-.005],dir:[-.93,.10,-.30],back:[.05,.85,.35]},near:{index3:[2.5,-.5],middle3:[2,-.4],thumb3:[2.5,-.6]},pads:[['thumb3','index3',30],['thumb3','middle3',14]],
    tips:[['thumb3',PAD,[null,null,.018],5,2],['index3',PAD,[null,null,.014],5,2],['middle3',PAD,[null,null,.027],5,1.5]],clear:[{a:[0,0,-.060],b:[0,0,.006],r:.0085}],clr:5,view:{dir:[-1,.05,-.3],dirMin:.82,back:[.0,.8,.5],backMin:.86},reach:2}),
  // the cigarette end over the tin, as in open2-tin
  stub:C=>({side:'R',t:[21],thing:()=>STUB(C),move:['stub'],only:['stub'],solids:(C,s)=>s(C.G.stub,['stub'],.004),step:22,pose:PINCH,s:[.03,.4],tol:.9,nat:.8,
    world:{from:[0,0,.013],off:[.115,-.012,-.005],dir:[-.93,.12,-.30],back:[.10,.85,.35]},near:{index3:[2.5,-.5],middle3:[.8,.5,1.5],thumb3:[2.5,-.6]},pads:[['thumb3','index3',30],['thumb3','middle3',4]],
    tips:[['thumb3',[0,.015,-.0075],[null,null,.010],2,4],['index3',[0,.015,-.0075],[null,null,.009],2,4],['middle3',PAD,[null,null,.016],4,1]],clear:[{a:[0,0,-.023],b:[0,0,.004],r:.0055}],clr:12,view:{dir:[-1,.05,-.3],dirMin:.82,back:[.05,.8,.5],backMin:.86},reach:2}),
  // the tin on the palm: the fingers come out under its right edge and curl up past it (open2-tin), the thumb stands at the left edge
  tin:C=>({side:'L',start:21,t:[21,22.7],thing:(C,t)=>{C.S.at(t);return C.S.w('tin')},solids:(C,s)=>[...s(C.G.tin,['tin_base'],.032),...s(C.G.tin,['lid'])],step:30,pose:'tinHold',s:[.02,.25],reach:2,roll:76,tol:.9,nat:.7,
    near:{hand:[1,-.2,.6],index1:[.6,0,1],middle1:[1,0,.8],ring1:[1,0,.8],middle2:[1,0,.8],ring2:[1,0,.8],index2:[.6,0,1],thumb3:[1.2,-.3,.6]},
    tips:[['index3',TIP,[.066,.010,-.034],[5,5,8]],['middle3',TIP,[.071,.012,-.012],[5,5,7]],['ring3',TIP,[.069,.011,.010],[5,5,7]],['pinky3',TIP,[.060,.006,.030],[6,5,8]],['thumb3',TIP,[-.050,.014,-.018],[4,7,12]]]}),
  // the left hand on the butt of the folded stock with a straight wrist, back of the hand to his eyes (open3-unfold)
  stock:C=>({side:'L',t:[45.05,45.35,45.6],thing:(C,t)=>{C.S.at(t);C.S.t=t;for(const f of C.tick)f(t,C.S);return C.node('rifle','stock')},step:45,pose:[34,5,38,20,40,1,42,23,42,-3,42,23,42,-7,42,23,6,6,8,12,18,3,8],s:[.04,.4],reach:2,flex:22,dev:14,nat:1,
    world:{from:[.018,-.030,.215],off:[-.075,-.045,.055],dir:[.72,.42,-.45],back:[-.35,.45,.80]},near:{hand:[1,0,.8],index2:.8,middle2:.8,ring2:.8,index3:1.4,middle3:1.4,ring3:1.2,pinky3:.8,thumb3:[1.6,-.3],thumb2:.4},view:{back:[-.2,.45,.85],backMin:.72,dir:[.75,.4,-.4],dirMin:.7}}),
  // the right hand round the pistol grip, all pads closed
  grip:C=>({side:'R',start:67.3,t:[67.3,44.4,45.5,78,90.4],w:[1.6,1.2,1,.7,1],thing:(C,t)=>{C.S.at(t);return C.S.w('rifle').clone().multiply(new THREE.Matrix4().makeTranslation(0,-.040,.010))},step:55,pose:'rifleGrip',s:[.02,.2],flex:34,dev:16,reach:3,nat:.7,
    near:{hand:[1.2,0,.6],middle1:.6,ring1:.6,middle2:[1.4,-.2],ring2:[1.4,-.2],pinky2:1.1,middle3:[1.8,-.3],ring3:[1.8,-.3],pinky3:[1.5,-.3],thumb1:.8,thumb2:1,thumb3:[1.4,-.3],index3:[1.4,-.2],index2:.4}}),
  // the left hand carries the rifle under the handguard; the thumb lies along the near side, not up like a peg
  lift:C=>({side:'L',start:67.3,t:[67.3,43.4,47.8,66.7],w:[1.8,1,1,1],thing:(C,t)=>{C.S.at(t);return C.S.w('rifle').clone()},step:50,pose:'foreLift',s:[.03,.3],flex:32,dev:14,reach:3,nat:.8,
    near:{hand:[1.6,-.2],index1:.6,middle1:.8,ring1:.8,index2:.8,middle2:1,ring2:1,index3:[1.2,-.3],middle3:[1.4,-.3],ring3:[1.4,-.3],pinky3:[1,-.3],thumb2:.8,thumb3:[2.4,-.5]},
    tips:[['thumb3',[0,.014,-.008],[-.0255,.044,null],[4,6,1e9],2]],
    also:({h,c,V,sq})=>{const d=V(0,1,0).transformDirection(h.bone('thumb3')).transformDirection(c.Ti);return 14*Math.max(0,.25-(-d.z))**2*4}/* the thumb lies slanting up the near side of the handguard, seen in front of the white metal */}),
  // round the suppressor: the same place as before, thumb and fingers close until the pads press
  screw:C=>({side:'L',start:56.6,t:[56.6,53.1,54.4,57.9],thing:(C,t)=>{C.S.at(t);C.S.t=t;for(const f of C.tick)f(t,C.S);return C.S.w('rifle').clone().multiply(new THREE.Matrix4().makeTranslation(C.SUP0.x,C.SUP0.y,C.SUP0.z-.10))},step:45,pose:'screwGrip',s:[.012,.12],flex:36,dev:16,reach:3,nat:.8,free:Array(9).fill(1),
    near:{hand:[1,0,1],index1:.6,middle1:.8,ring1:.6,index2:1,middle2:1,ring2:1,index3:[1.4,-.3],middle3:[1.4,-.3],ring3:[1.3,-.3],pinky3:[1,-.2],thumb2:[1.2,-.1],thumb3:[2.4,-.4]}}),
  // the knob of the bolt between the thumb and the first two fingers, no gap
  bolt:C=>({side:'R',start:93.0,t:[93.0,93.6,101.6],thing:(C,t)=>{C.S.at(t);C.S.t=t;for(const f of C.tick)f(t,C.S);const z=C.look(V(),V(.84,-.55,0),V(0,0,1));return C.node('rifle','boltHandle',[.061,-.040,.014]).multiply(z)},step:45,pose:'boltKnob',s:[.015,.2],flex:32,dev:16,reach:3,nat:.7,
    near:{index2:[1,-.1],index3:[1.8,-.3],middle3:[1.4,-.2],thumb3:[2.4,-.5]},pads:[['thumb3','index3',24],['thumb3','middle3',14]],
    tips:[['thumb3',PAD,[null,null,0],4,1.5],['index3',PAD,[null,null,-.004],5,1.5],['middle3',PAD,[null,null,.010],6,1]],also:({h,c,sq})=>['thumb3','index3','middle3'].reduce((a,k)=>{const v=h.tip(k,PAD).applyMatrix4(c.Ti);return a+sq(Math.max(0,Math.hypot(v.x,v.y)*1e3-13),4)*1.5},0)}),
};
