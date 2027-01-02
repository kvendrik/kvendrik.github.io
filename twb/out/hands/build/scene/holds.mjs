// What each hold should look like. Everything in the axes of the thing (metres). pose = start angles: index, middle, ring, pinky [4 each], thumb [5], cup [2].
import {THREE} from './world.mjs';import {cloth} from './solid.mjs';
const OPEN=[10,4,16,8,14,0,20,10,16,-3,22,12,18,-6,24,14,2,-4,4,8,12,3,8],CURL=[40,3,40,22,44,0,44,24,46,-3,46,26,48,-6,48,28,10,0,10,12,18,3,8];
const TIP=[0,.012,-.008];
export default{
  // the open tin lies on the palm and the first finger joints; the tips curl up along its right side, the thumb stands against the left edge (open2-tin)
  tin:C=>({side:'L',t:[20.6,23],thing:(C,t)=>{C.S.at(t);return C.S.w('tin')},solids:(C,s)=>[...s(C.G.tin,['tin_base'],.032),...s(C.G.tin,['lid'])],step:22,at:[-.075,-.035,.075],dir:[.80,-.05,-.55],back:[0,-1,0],pose:OPEN,reach:1,roll:76,tol:-.9,
    near:{hand:[1.2,1.4],index1:[.6,1.4],middle1:[1,1.4],ring1:[1,1.4],middle2:[1,1.4],ring2:[1,1.4],pinky2:[.6,1.4],index3:[.7,1.4],middle3:[.8,1.4],ring3:[.8,1.4],pinky3:[.8,1.4],thumb3:[1,1.2]},
    tips:[['index3',TIP,[.050,.011,-.036],[6,5,12]],['middle3',TIP,[.053,.013,-.014],[5,5,10]],['ring3',TIP,[.053,.012,.008],[5,5,10]],['pinky3',TIP,[.048,.007,.028],[7,6,12]],['thumb3',TIP,[-.050,.012,-.012],[5,8,12]]]}),
  // left hand under the fore-end, lying down
  foreUnder:C=>({side:'L',t:[78,97],thing:(C,t)=>{C.S.at(t);return C.S.w('rifle')},flex:30,at:[-.03,-.05,-.20],dir:[.55,.25,-.8],back:[-.2,-1,-.2],pose:CURL,near:{hand:1.6,index1:.5,middle1:.8,ring1:.8,middle2:1,ring2:1,pinky2:.7,index3:.8,middle3:1,ring3:1,pinky3:.8,thumb3:1.2,thumb2:.6},
    tips:[['thumb3',TIP,[-.028,null,null],[8,1e9,1e9]],['middle3',TIP,[.026,null,null],[8,1e9,1e9]]]}),
  // left hand under the handguard while the rifle comes up, is locked and is set down
  foreLift:C=>({side:'L',t:[43.6,47.8,66.7,67.0,67.3],w:[.5,1,1,1,1.4],thing:(C,t)=>{C.S.at(t);return C.S.w('rifle')},at:[-.03,-.03,-.27],dir:[.6,.1,-.7],back:[-.1,-1,0],pose:CURL,near:{hand:1.6,middle1:.8,ring1:.8,middle2:1,ring2:1,index3:.8,middle3:1,ring3:1,pinky3:.6,thumb3:1.2},
    tips:[['thumb3',TIP,[-.032,null,null],[8,1e9,1e9]],['middle3',TIP,[.032,null,null],[8,1e9,1e9]]]}),
  // left hand on the end of the folded stock, pushes it round
  stockEnd:C=>({side:'L',t:[45.05,45.3,45.55],thing:(C,t)=>{C.S.at(t);C.S.t=t;for(const f of C.tick)f(t,C.S);return C.node('rifle','stock')},at:[-.09,.03,.14],dir:[.7,.1,-.5],back:[-.6,.2,-.7],pose:CURL,flex:45,roll:88,near:{hand:.7,index2:.8,middle2:.8,ring2:.6,middle3:1,ring3:1,index3:1,pinky3:.6,thumb3:1}}),
  // left hand pulls a leg of the bipod down: thumb against the first two fingers, the leg between them; turns with the leg
  legPull:C=>({side:'L',start:65.2,t:[64.7,65.2,65.65],thing:(C,t)=>{C.S.at(t);C.S.t=t;for(const f of C.tick)f(t,C.S);return C.node('rifle','bipodL')},at:[0,0,0],dir:[1,0,0],back:[0,0,1],pose:CURL,flex:45,roll:85,reach:4,near:{index3:1.2,index2:.6,middle3:1.2,middle2:.6,ring3:.7,ring2:.4,thumb3:1.4},
    tips:[['index3',TIP,[null,null,-.115],[1e9,1e9,18]],['thumb3',TIP,[null,null,-.110],[1e9,1e9,18]]]}),
  // thumb and index finger close on the strap on top of the bundle, the other fingers lie on the cloth
  strapPinch:C=>{C.A.set(28.1);const q=new THREE.Vector3().setFromMatrixPosition(C.node('roll','tie_14')).applyMatrix4(C.ROLL.clone().invert());return{side:'L',step:35,start:28.1,t:[28.1],pre:(C,t)=>C.A.set(t),solids:C=>{C.A.set(28.1);C.A.scene.updateMatrixWorld(true);return cloth(C.G,[-.56,-.15,-.25,.30])},thing:(C,t)=>C.ROLL.clone(),pose:[40,3,45,24,44,0,50,28,46,-3,50,28,48,-6,50,28,8,-8,10,16,24,3,8],flex:45,near:{index3:1,thumb3:1,middle3:.8,ring3:.6,pinky3:.5},
    tips:[['index3',TIP,[q.x+.006,null,q.z],[3,1e9,6],2],['thumb3',TIP,[q.x-.008,null,q.z],[3,1e9,6],2]]}},
  // left hand flat on the bundle, pushes it on
  rollPush:C=>({side:'L',step:35,start:29.0,t:[29.0],pre:(C,t)=>C.A.set(t),solids:C=>{C.A.set(29.0);C.A.scene.updateMatrixWorld(true);return cloth(C.G,[-.55,.1,-.30,.30])},thing:(C,t)=>C.ROLL.clone(),pose:OPEN,flex:50,near:{hand:.7,index3:1,middle3:1,ring3:1,pinky3:.7,index2:.6,middle2:.6,ring2:.5,thumb3:1}}),
  // left hand smooths the open canvas
  smooth:C=>({side:'L',step:35,start:31.8,t:[31.8],pre:(C,t)=>C.A.set(t),solids:C=>{C.A.set(34);C.A.scene.updateMatrixWorld(true);return cloth(C.G,[-.30,.30,-.25,.25])},thing:(C,t)=>C.ROLL.clone(),pose:OPEN,flex:55,near:{hand:.5,index3:1,middle3:1,ring3:1,pinky3:.8,index2:.4,middle2:.4,ring2:.4,thumb3:.8}}),
  // and comes to rest on the magazine
  magRest:C=>({side:'L',step:35,t:[34],at:[-.29,.075,.10],dir:[.75,-.25,-.75],back:[0,1,0],pre:(C,t)=>C.A.set(t),solids:C=>{C.A.set(34);C.A.scene.updateMatrixWorld(true);return cloth(C.G,[-.40,.06,-.20,.24])},thing:(C,t)=>C.ROLL.clone(),pose:OPEN,flex:50,near:{hand:.4,index3:1,middle3:1,ring3:1,pinky3:.8,index2:.4,middle2:.4,ring2:.4,thumb3:1},
    tips:[['middle3',TIP,[-.200,null,-.022],[9,1e9,9]],['index3',TIP,[-.178,null,-.012],[12,1e9,12]],['thumb3',TIP,[-.150,null,.035],[14,1e9,14]]]}),
  // right hand over the handguard, holds the rifle still for the other hand (open4)
  foreOver:C=>({side:'R',t:[52.5,57.9,65],flex:30,reach:3,thing:(C,t)=>{C.S.at(t);return C.S.w('rifle')},at:[-.045,.115,-.33],dir:[.95,-.05,-.30],back:[0,1,0],pose:CURL,near:{hand:1.6,index1:.5,middle1:1,ring1:1,index2:.6,middle2:1,ring2:1,pinky2:.6,index3:1,middle3:1,ring3:1,pinky3:.8,thumb3:1.2},
    // seen from him the rifle lies across: its right side is the far one, there the fingers go down; the thumb lies on the near side
    tips:[['thumb3',TIP,[-.032,.050,null],[7,14,1e9]],['middle3',TIP,[.032,.055,null],[7,14,1e9]],['index3',TIP,[.032,null,null],[8,1e9,1e9]],['ring3',TIP,[.032,null,null],[8,1e9,1e9]]]}),
  // the radio: thumb on its front, the web of the thumb round its left edge, the fingers behind it with their tips on the right edge
  radioGrip:C=>({side:'L',t:[69.7,70.4,71.0],step:35,flex:45,reach:2,thing:(C,t)=>{C.S.at(t);return C.S.w('radio')},solids:(C,s)=>s(C.G.radio,['radio_body'],.006),at:[-.095,.02,-.005],dir:[.92,.15,-.35],back:[-.35,.25,-.9],pose:[42,3,30,16,44,0,32,18,46,-3,34,18,48,-6,34,18,4,6,14,12,18,3,8],near:{hand:[.6,1],index1:.4,index2:.8,middle2:1,ring2:.8,index3:1,middle3:1,ring3:1,pinky3:.6,thumb3:1.4,thumb2:.8},
    tips:[['thumb3',TIP,[-.004,.050,.021],[11,18,2.5]],['middle3',TIP,[.030,null,null],[8,1e9,1e9]],['index3',TIP,[.030,null,null],[9,1e9,1e9]]]}),
  // two stretched fingers sweep the snow off the rear glass, the back of the hand is turned to his eyes (hide.jpg); the edge round the glass stands 2.7 mm proud, the finger tips ride on it
  wipe:C=>({side:'R',sel:{t:84.6,flips:[0],gate:90},t:[82.8,83.6,84.4,85.3,86.2,87.0],step:45,flex:45,thing:(C,t)=>{C.S.at(t);const p=P(t);return C.S.w('rifle').clone().multiply(M4([p[0],.129+p[1],.0375]))},at:[.085,-.115,.075],dir:[-.55,.75,-.40],back:[.30,.45,.84],roll:80,nat:1.6,pose:[24,3,16,8,26,-1,18,9,34,-4,30,17,40,-9,36,20,10,-12,8,10,14,3,8],
    near:{index3:1,middle3:1,ring3:.3},tips:[['index3',[0,.010,-.0085],[0,0,-.0105],[14,14,1.2],1.5],['middle3',[0,.010,-.0085],[0,0,-.0105],[14,14,1.2],1.5]],
    also:({c,M,h,V,x})=>{const z=V(0,0,1).transformDirection(c.T);const q=x.slice(9);let s=0;for(const n of ['index3','middle3']){const d=V(0,0,-1).transformDirection(h.bone(n)).dot(z);s+=6*Math.max(0,.80+d)**2*10}/* pads on the glass */const b=V(0,0,1).transformDirection(M).dot(z);const a=h.tip('index3',[0,.010,-.0085]).add(h.tip('middle3',[0,.010,-.0085])).multiplyScalar(.5).applyMatrix4(c.Ti);s+=((a.x*1e3)/2.5)**2+((a.y*1e3)/2.5)**2;return s+20*Math.max(0,.70-b)**2+.6*(Math.max(0,q[2]-26)/8)**2+.6*(Math.max(0,q[6]-26)/8)**2+.5*(Math.max(0,q[10]-38)/10)**2+.5*(Math.max(0,q[14]-44)/10)**2}}),
  // the hand keeps clear of the scope while the thumb rubs the rear glass; the fingers lie outside round the tube
  wipeThumb:C=>({side:'R',sel:{t:84.6,flips:[0],gate:60},t:[82.8,83.6,84.4,85.3,86.2,87.0],step:45,thing:(C,t)=>{C.S.at(t);const p=P(t);return C.S.w('rifle').multiply?C.S.w('rifle').clone().multiply(M4([p[0],.129+p[1],.0375])):0},at:[.075,-.06,.10],dir:[-.45,.65,-.55],back:[.7,.35,-.2],pose:CURL,
    near:{index3:.5,index2:.3,middle3:.4},tips:[['thumb3',[0,.011,-.0085],[0,0,.0012],[2.5,2.5,1.2],2]],also:({c,M,h,V,sq})=>{const n=V(0,0,-1).transformDirection(h.bone('thumb3')),z=V(0,0,-1).transformDirection(c.T);return 12*Math.max(0,.86-n.dot(z))**2*10}}),
};
const M4=(p,e=[0,0,0])=>new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...e.map(v=>v*Math.PI/180),'YXZ')),new THREE.Vector3(1,1,1));
// the way of the thumb over the glass, the same as in src/shots/7-frost.js
const K=[[82.6,[-.012,.012]],[83.6,[.010,.010]],[84.4,[-.010,.000]],[85.3,[.011,-.004]],[86.2,[-.009,-.012]],[87.0,[.010,-.013]]],P=t=>{for(let i=0;i<K.length-1;i++)if(t<=K[i+1][0]){const u=(t-K[i][0])/(K[i+1][0]-K[i][0]),e=u*u*(3-2*u);return K[i][1].map((v,j)=>v+(K[i+1][1][j]-v)*e)}return K.at(-1)[1]};
