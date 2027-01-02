// Holds of 63 to 104.5 s, fitted on the real thing with what he sees as part of the goal: node out/down/fit.mjs <name> out/down/<name>.json [seconds] [seed] [start.json]
import {THREE} from '../hands/build/scene/world.mjs';
const PAD=[0,.011,-.0085],TIP=[0,.012,-.008],V=(...a)=>new THREE.Vector3(...a),ro=(C,t)=>{C.A.set(t);return C.S.w('rifle').clone()},T=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z);
// share of the lens (disc of radius r round the origin of the thing, looking along its z) that is hidden from his eye by glove points for which ok() is false
const hides=({h,c},r,ok)=>{const S=h.sk,E=c.eye.clone().applyMatrix4(c.Ti),p=V();let n=0;for(let i=0;i<S.n;i++){if(ok(S.part[i]))continue;p.set(S.out[i*3],S.out[i*3+1],S.out[i*3+2]).applyMatrix4(c.Ti);if(p.z<.001)continue;const u=E.z/(E.z-p.z),x=E.x+(p.x-E.x)*u,y=E.y+(p.y-E.y)*u,d=Math.hypot(x,y)/r;if(d<1)n+=1-d*.6}return n};
export default{
  // thumb on the rear glass, the other fingers over the top of the tube
  wipe:C=>({side:'R',t:[84.6],thing:()=>ro(C,84.6).multiply(T(0,.129,.0245)),step:28,pose:[40,4,45,24,42,0,48,26,46,-4,50,28,48,-8,52,30,10,10,10,12,16,3,8],s:[.03,.35],tol:.9,nat:.9,reach:2,flex:34,dev:16,roll:80,
    world:{from:[0,0,0],off:[.075,-.075,.01],dir:[-.45,.72,-.55],back:[.35,.35,.85]},near:{index3:[1.4,-.2],middle3:[1.4,-.2],ring3:[.6,.5],index2:[.4,1]},
    tips:[['thumb3',PAD,[-.002,0,.0004],[4,4,1],1.4]],
    also:o=>{const{h,c}=o,y=V(0,1,0).transformDirection(h.bone('thumb3')).transformDirection(c.Ti),z=V(0,0,1).transformDirection(h.bone('thumb3')).transformDirection(c.Ti);return 40*Math.max(0,.86-y.dot(V(-.9,.30,-.32).normalize()))**2+30*Math.max(0,.80-z.z)**2+hides(o,.024,k=>k.startsWith('thumb'))*2.2}}),
  // both folded legs of the rifle in the left hand: fingers from above across them, thumb below; the hand turns with the legs
  legs:C=>({side:'L',tight:.45,pole:[.1,-1,.15],t:[64.75,65.1,65.29],thing:(C,t)=>{C.A.set(t);return C.legsAt()},step:26,pose:[35,4,55,34,38,0,58,36,40,-5,58,36,44,-9,56,34,0,-5,14,10,10,4,8],s:[.03,.35],tol:.9,nat:.9,reach:2,flex:42,dev:20,roll:88,
    at:[-.085,-.045,.0],dir:[1,.05,0],back:[0,-1,0],near:{index2:[.7,.3],middle2:[.7,.2],middle3:[1.3,-.2],index3:[1.3,-.2],ring3:[.7,.2],thumb3:[.6,.5]},
    tips:[['middle3',PAD,[.030,.012,-.006],[9,7,10],1],['index3',PAD,[.030,.012,.014],[9,7,10],1]],
    also:({h,c})=>{const E=V(...h.arm.info.elbow),W=V().setFromMatrixPosition(h.bone('hand'));let s=0;for(let i=1;i<=7;i++){const p=E.clone().lerp(W,i/8);for(const l of ['R','L'])for(const[a,b,r]of C.SEAT[l]){const A0=V(...a),B0=V(...b),u=B0.clone().sub(A0),k=Math.max(0,Math.min(1,p.clone().sub(A0).dot(u)/u.lengthSq())),d=p.distanceTo(A0.addScaledVector(u,k))-r-.04;if(d<0)s+=(d*100)**2*.5}}return s}}),
  // the radio in the left hand, from above and behind: thumb on its left side, fingers on its right side
  radio:C=>({side:'L',tight:.12,t:[69.95,70.4,70.85],start:69.95,thing:(C,t)=>{C.A.set(t);return C.S.w('radio').clone()},solids:(C,s,r)=>[...r(C.G),...s(C.G.radio,['radio_body'])],step:24,pose:'screwGrip',s:[.03,.3],tol:.9,nat:.9,reach:2,flex:40,dev:20,roll:85,
    near:{index3:[1.4,-.2],middle3:[1.4,-.2],ring3:[1.2,-.2],pinky3:[.5,0],thumb3:[1.6,-.2],index2:[.5,.5],middle2:[.6,.5],hand:[.3,3]}}),
  // the fore-end from below in the left hand, the forearm comes over the left knee
  fore:C=>({side:'L',tight:.45,pole:[-1,.1,.15],t:[66.25,66.7,67.15],thing:()=>C.A.C.S.w('rifle').clone().multiply(T(0,-.005,-.395)),step:26,pose:[20,6,30,16,24,0,34,18,28,-5,36,20,32,-10,36,22,-5,-15,8,8,8,4,8],s:[.03,.35],tol:.9,nat:.9,reach:2,flex:45,dev:20,roll:88,
    at:[-.068,-.05,-.045],dir:[.8,-.14,.57],back:[0,-1,.1],near:{palmring:[1,-.3],middle1:[.8,-.3],middle3:[1.2,-.2],index3:[1.2,-.2],ring3:[.8,-.2],thumb3:[1.2,-.2]},
    also:({h,c,n})=>{const E=V(...h.arm.info.elbow),W=V().setFromMatrixPosition(h.bone('hand')),S=h.sh;let s=0;const lim=(p,r0)=>{for(const l of ['R','L'])for(const[a,b,r]of C.SEAT[l]){const A0=V(...a),B0=V(...b),u=B0.clone().sub(A0),k=Math.max(0,Math.min(1,p.clone().sub(A0).dot(u)/u.lengthSq())),d=p.distanceTo(A0.addScaledVector(u,k))-r-r0;if(d<0)s+=(d*100)**2*.5}};for(let i=1;i<=9;i++)lim(E.clone().lerp(W,i/9),.041);for(let i=2;i<=6;i++)lim(S.clone().lerp(E,i/6),.05);lim(V(0,.08,0).applyMatrix4(h.bone('hand')),.02);return s}}),
  // the forefinger behind the left rim of the closed cap
  cap:C=>({side:'R',t:[81.15],thing:()=>ro(C,81.15).multiply(T(-.0265,.129,.028)),step:28,pose:[30,4,55,34,40,0,60,34,48,-4,62,36,50,-8,62,36,6,4,10,12,18,3,8],s:[.03,.35],tol:.9,nat:.9,reach:2,flex:34,dev:16,roll:80,
    world:{from:[0,0,0],off:[.115,-.055,.02],dir:[-.80,.45,-.35],back:[.10,.35,.9]},near:{index3:[1.8,-.2],middle3:[.5,3]},
    tips:[['index3',PAD,[0,0,-.003],[3,6,3],1.6]],
    also:({h,c})=>{const z=V(0,0,1).transformDirection(h.bone('index3')).transformDirection(c.Ti);return 40*Math.max(0,.70+z.x)**2}}),
  // a round lying in its loop: thumb on one side, first two fingers on the other, the back of the hand up
  pick:C=>({side:'R',t:[94.6],thing:()=>{C.A.set(94.6);return C.node('roll','round1_mesh')},only:['cartridge'],move:['cartridge'],solids:(C,s)=>s(C.G.cartridge,['cartridge'],.006),step:22,pose:[40,3,40,14,44,-3,42,16,58,-3,60,33,62,-6,64,36,14,10,10,4,4,3,8],s:[.03,.35],tol:.9,nat:.8,reach:2,
    world:{from:[0,0,.022],off:[.03,-.02,.12],dir:[-.2,.37,-.91],back:[0,.91,.37]},near:{index3:[2.5,-.5],middle3:[2,-.4],thumb3:[2.5,-.6]},pads:[['thumb3','index3',30],['thumb3','middle3',14]],
    tips:[['thumb3',PAD,[null,null,.018],5,2],['index3',PAD,[null,null,.014],5,2],['middle3',PAD,[null,null,.027],5,1.5]],
    also:({h,c})=>{let s=0;for(let i=0;i<h.sk.n;i++){const y=h.sk.out[i*3+1]-(c.T.elements[13]-.0135);if(y<.001)s+=((.001-y)*1e3/2)**2}return s*.02}}),
};
