import {WAYS} from './10-ways.js';import {PRESS} from './6-down.js';
// 1:32 to 1:44. Bolt up and back, one of the five rounds beside the rifle is pulled out of its loop, held over the open bolt, laid in, and the bolt closes after Ruth has finished.
export default C=>{const{S,V,mat,look,frame,on,inHand,span,E,wob,THREE}=C,dy=C.dy;
  // leans in over the open breech, as in the storyboard; before that he looks over the stock down to the rounds; goes lower while the round is laid in, so that brass and thumb are seen under the scope, and comes back up when the bolt is shut
  C.flowCam([[91.05,[-.10,.39+dy,-.52,-13,-19,2,52]],[92.3,[-.13,.385+dy,-.56,-20,-23,2.5,55]],[93.15,[-.125,.40+dy,-.565,-22,-25,2,56]],[94.1,[.06,.44+dy,-.545,-24,-46,-5,55]],[94.95,[.07,.43+dy,-.55,-22,-47,-6,55]],[95.9,[-.13,.385+dy,-.61,-29,-28,2,59]],[96.5,[-.155,.37+dy,-.63,-31,-27,3,60]],[97.2,[-.155,.37+dy,-.63,-31,-27,3,60]],[98.0,[-.17,.318+dy,-.698,-34,-21.5,4,57]],[98.75,[-.17,.316+dy,-.70,-34,-21.5,4,57]],[99.7,[-.155,.35+dy,-.65,-29,-24,3,57]],[101.2,[-.15,.36+dy,-.64,-28,-24,3,57]],[102.6,[-.14,.38+dy,-.60,-23,-24,2.5,56]],[104.2,[-.09,.40+dy,-.47,-8,-15,2,48]]]);
  // clip boltCycle: up, back, forward, down in 1.4 s; open = first half, closed = second half
  const st=(t,L)=>{let v=L[0][2];for(const[x,y,p,q]of L)if(t>x)v=p+(q-p)*E.soft(span(t,x,y));return v},bolt=t=>t<96?st(t,[[92.55,92.92,.07,.24],[92.96,93.4,.25,.56],[93.4,93.6,.56,.70]]):st(t,[[101.35,101.86,.70,1.0],[101.9,102.32,1.02,1.26],[102.32,102.6,1.26,1.40]]);C.tick.push(t=>C.clip('rifle','boltCycle',bolt(t)));
  // the hand goes round with the knob: thumb, index and middle finger were fitted on the handle itself at 93.0, 93.6 and 101.6 (out/hands/build/scene/holds7.mjs)
  const gK=inHand('R','boltKnob','grip'),zK=look(V(),V(.84,-.55,0),V(0,0,1)),atKnob=()=>on(C.node('rifle','boltHandle',[.061,-.040,.014]).multiply(zK),gK);
  // --- the round. It lies in the first loop right of the rifle; that mesh goes at the very moment the same cartridge is between his fingers
  const TAKE=94.72,loop=()=>C.node('roll','round1_mesh'),mesh=C.find('roll','round1_mesh');C.tick.push(t=>{mesh.visible=t<TAKE});
  const ch=(b=0)=>S.w('rifle').clone().multiply(mat([0,.062,-.100+b])),HR={p:[0.105,0.1000,0.0200],d:[-0.6972,-0.5674,-0.4381]},rr=(p,d,s=0)=>look(V(...p),V(...d)).multiply(mat([0,0,0],[0,0,s])),onR=M=>()=>S.w('rifle').clone().multiply(M),hover=onR(rr(HR.p,HR.d,16.4)),lay=onR(rr([.033,.081,-.0791],[-.55,-.35,-.76],40)),slid=onR(rr([.027,.0774,-.089],[-.45,-.29,-.85],50));
  // fitted on the round itself (out/hands/build/scene/holds7.mjs): thumb under it, index and middle finger over it, all on the rear third. It may roll between his fingers, the grip stays the same
  const gR=inHand('R','roundPinch','grip'),at=f=>()=>on(f(),gR);
  // out of the loop it is taken with the hand above it (out/down/fit.mjs pick); on the way up it swings 65 degrees between thumb and fingers into the grip in which it goes into the rifle
  const PICK={index:[64.3,13.6,32.9,14.2],middle:[73.3,7.2,44.7,27.6],ring:[66.9,-2.9,82.8,51],pinky:[47.3,-1.7,72.9,49.8],thumb:[20.2,-8,17.1,-5.2,-.3],cup:[4.5,3.7],wrist:[0,0,0]},hP=new THREE.Matrix4().compose(V(-.0215,.0677,.1246),new THREE.Quaternion(-.653,-.2082,-.0634,.7254),V(1,1,1));
  const lies=()=>{const M=loop(),e=M.elements;return look(V(e[12],e[13],e[14]),V(-e[8],-e[9],-e[10]))},take=()=>loop().multiply(hP),inPick=()=>take().invert().multiply(lies()),SW=[95.2,95.95],rnd=()=>C.mixM(inPick(),gR,E.soft(span(S.t,...SW)));
  const out=(b,up)=>()=>{const M=lies(),e=M.elements;return take().premultiply(mat([e[8]*b,e[9]*b+up,e[10]*b]))};
  S.add('R',[{t:91.2,at:C.gripR},{t:92.4,stay:1.25,at:atKnob,arc:[.03,.02,.02]},{t:94.62,stay:.14,at:take},{t:95.1,at:out(.058,.012),ease:'soft'},{t:96.0,stay:1.25,at:at(hover),arc:[.04,.05,.0]},{t:97.88,stay:.04,at:at(lay),arc:[.004,.012,0]},{t:98.28,stay:.34,at:at(slid),ease:'soft'},{t:99.45,stay:3.17,at:atKnob},{t:103.8,at:C.gripR,arc:[.03,.0,.02]}]);
  C.fingers.R.push({t:92.45,stay:1.2,p:'boltKnob',ease:'soft'},{t:94.6,stay:.6,p:PICK,ease:'soft'},{t:SW[1],stay:2.67,p:'roundPinch',ease:'soft'},{t:98.85,p:C.mixPose(C.pose('roundPinch'),C.pose('ease'),.45),ease:'soft'},{t:99.45,stay:3.15,p:'boltKnob',ease:'soft'},{t:103.9,stay:20,p:'rifleGrip',ease:'soft'});
  S.thing('cartridge',[{t:TAKE,show:true,hideBefore:true,at:()=>S.w('R').clone().multiply(rnd())},{t:98.62,at:()=>S.w('R').clone().multiply(rnd())},{t:98.86,stay:2.5,at:()=>ch(),ease:'in'},{t:102.0,at:()=>S.w('rifle').clone().multiply(mat([0,.060,-.205]))},{t:102.1,show:false,at:()=>S.w('rifle').clone().multiply(mat([0,.060,-.205]))}]);
  // --- the ways between the holds, fitted round rifle, radio, canvas and knees (out/down/ways.mjs); 10-ways.js puts them in ---
  const last=(s,t)=>[...C.fingers[s]].filter(k=>k.t<=t).sort((a,b)=>a.t-b.t).pop()?.t;
  if(!globalThis.NOWAYS)Object.assign(WAYS,{
'L64.6':{f:[last('L',63.3),64.65],off:[-0.103,-0.157,0.026],near:[-0.035,-0.081,0.015],open:0.283,close:0.7,mid:[0.026,0.039,-0.082],rot:[0.033,0.75],lead:0.15},
'L66.2':{f:[64.65,66.2],off:[0.046,0.044,0.078],near:[-0.239,-0.204,-0.02],open:0.224,close:0.556,mid:[-0.086,0.121,-0.045],rot:[0.175,0.656],lead:0.05},
'R67':{f:[66.05,67],off:[-0.114,0.236,-0.13],near:[0.001,-0.084,0.269],open:0.216,close:0.677,mid:[0.207,0.049,0.019],rot:[0.206,0.894],lead:0.1},
'L69.75':{f:[68.4,69.75],off:[-0.285,-0.194,-0.025],near:[-0.237,0.074,-0.157],open:0.498,close:0.784,mid:[-0.006,0.069,0.131],rot:[0.155,0.813],lead:0.1},
'L71.5':{f:[69.75,71.5],off:[-0.284,0.156,-0.114],near:[-0.013,0.105,-0.031],open:0.442,close:0.513,mid:[0.051,-0.06,0.046],rot:[0.292,0.853],lead:0.08},
'L76.2':{f:[71.5,76.3],off:[-0.008,0.065,0.011],near:[-0.075,-0.047,0.004],open:0.424,close:0.576,mid:[0.011,0.005,0.005],rot:[0.18,0.952],via:C.mixPose(PRESS,C.pose('ready'),.3)},
'R81':{f:[67,80.9],off:[-0.012,-0.129,0.082],near:[0.095,0.022,0.033],open:0.325,close:0.666,mid:[0.068,-0.051,0.01],rot:[0.004,0.943],lead:0.15},
'R82.6':{f:[80.9,82.6],off:[0.027,0.035,-0.024],near:[0.08,0.045,0.051],open:0.399,close:0.455,mid:[-0.028,-0.028,-0.025],rot:[0.053,0.883],lead:0.1},
'R88.7':{f:[87,88.7],off:[0.137,0.152,0.182],near:[0.038,-0.148,0.24],open:0.375,close:0.71,mid:[0.089,0.017,0.084],rot:[0.315,0.815],lead:0.15},
'R92.4':{f:[88.7,92.45],off:[-0.024,-0.025,0.072],near:[0.044,-0.051,-0.076],open:0.343,close:0.688,mid:[0.029,-0.002,0.072],rot:[0.226,0.845],lead:0.15},
'R94.62':{f:[92.45,94.6],off:[0.094,0.069,0.017],near:[0.094,0.248,0.208],open:0.206,close:0.451,mid:[0.055,-0.061,-0.044],rot:[0.006,0.829],lead:0.05},
'R99.45':{f:[98.85,99.45],off:[0.104,-0.007,0],near:[0.029,-0.034,-0.016],open:0.437,close:0.824,mid:[0.005,0.031,0.039],rot:[0.231,0.956]},
'R103.8':{f:[99.45,103.9],off:[0.118,0.002,0.053],near:[-0.002,-0.071,0.131],open:0.346,close:0.626,mid:[0.045,0.008,-0.004],rot:[0.085,0.942],lead:0.15}
  });
  // --- end of the ways ---
};
