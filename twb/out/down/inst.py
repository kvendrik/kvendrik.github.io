import re
p='src/shots/7-frost.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
i=s.index("  // the cap: pulled open");j=s.index("  // frost on the rear glass: a mask")
s=s[:i]+"""  // the holds were fitted on the thing itself (out/down/fit.mjs): p and q = wrist seen from the point he touches, f = finger angles
  const held=h=>new THREE.Matrix4().compose(V(...h.p),new THREE.Quaternion(...h.q),V(1,1,1)),CAP={p:[.1106,-.0148,.1064],q:[-.1782,-.0946,.5088,.8369],f:{index:[33.9,2.2,36.3,18.9],middle:[21,3.5,52.5,32.4],ring:[42.7,-5.6,87.1,50.3],pinky:[47.7,-4.8,87.8,53.2],thumb:[-10.2,13.7,1.3,9.3,24.4],cup:[4.9,14.9],wrist:[0,0,0]}},WIPE={p:[.1135,-.0614,.015],q:[-.2099,.2994,.201,.9088],f:{index:[25.6,5.8,36.3,21.3],middle:[25.4,-1.9,42.5,26.6],ring:[55.3,-4.7,69.5,40.2],pinky:[53.6,-3.5,55.2,29.8],thumb:[-2.9,9.2,37,-6.5,-3.3],cup:[-.4,4.8],wrist:[0,0,0]}};
  // the cap: the forefinger hooks its left edge and swings it round towards him for the first quarter turn, then its spring claps it against the right side
  const cap=t=>t<81.27?.07:t<81.49?.07+.12*E.soft(span(t,81.27,81.49)):.19+.41*span(t,81.49,81.68);C.tick.push(t=>{C.clip('rifle','capsOpen',cap(t),['capRear','capMounts']);C.clip('rifle','capsOpen',.6*E.out(span(t,75.75,76.05)),['capFront'])});
  const turned=C.flow([[.07,1],[.08,3],[.09,6],[.10,9],[.12,19],[.13,25],[.14,32],[.15,40],[.16,50],[.17,60],[.18,72],[.19,84]]),hC=held(CAP),onCap=()=>{const a=turned(cap(Math.min(S.t,81.49)))*D,h=[.027,.027],x=-.0535,z=.001;return S.w('rifle').clone().multiply(mat([h[0]+x*Math.cos(a)+z*Math.sin(a),.129,h[1]-x*Math.sin(a)+z*Math.cos(a)])).multiply(hC)};
  // the thumb on the glass: [time, place of the pad on the lens, hand rolls round the tube (degrees) and shifts (mm), what the thumb adds to its angles]. First two fingers stay on top of the tube
  const RUB=[[82.6,[-.0124,-.0052],[-13.6,-3,.3],[1,-5.6,-.9,-2.8,-3.3]],[83.55,[.0032,.0130],[11.7,-1.4,-.3],[2.4,10.7,.1,-.5,-3.6]],[84.4,[-.0078,-.0091],[.5,0,0],[-.2,-6.7,.3,-1.4,-.3]],[85.3,[.0086,.0085],[-5.8,1.1,-.1],[-1,7.7,-1.1,3.8,2.4]],[86.2,[-.0019,-.0115],[12.3,3.3,.8],[-2.7,-8.5,.9,2.1,2.7]],[87.0,[.0125,.0038],[-17.8,3.1,-1],[-5.4,5.6,-2.1,11.2,5.7]]];
  const hW=held(WIPE),onGlass=(h,o=0)=>S.w('rifle').clone().multiply(mat([h[1]/1000,.129+h[2]/1000,.0245+o],[0,0,h[0]])).multiply(hW),rubPose=a=>({...WIPE.f,thumb:WIPE.f.thumb.map((v,i)=>v+a[i])});
  const path=t=>{let i=0;while(i<RUB.length-2&&t>=RUB[i+1][0])i++;const k=E.mj(span(t,RUB[i][0],RUB[i+1][0]));return RUB[i][1].map((v,j)=>v+(RUB[i+1][1][j]-v)*k)};
  S.add('R',[{t:79.35,at:C.gripR},{t:81.0,stay:.5,at:onCap},...RUB.map(([t,,h])=>({t,at:()=>onGlass(h)})),{t:89.9,at:C.gripR}]);
  C.fingers.R.push({t:80.9,stay:.62,p:CAP.f},...RUB.map(([t,,,a])=>({t,p:rubPose(a)})),{t:90.0,stay:1,p:'rifleGrip',ease:'soft'});
"""+s[j:]
s=s.replace("if(u<82.6||u>87)continue","if(u<82.62||u>87)continue")
open(p,'w').write(s)
p='src/shots/8-round.js';s=open(p).read()
i=s.index("  const turn=C.pickTurn??0");j=s.index("  S.thing('cartridge'")
s=s[:i]+"""  // out of the loop it is taken with the hand above it (out/down/fit.mjs pick); on the way up it swings 65 degrees between thumb and fingers into the grip in which it goes into the rifle
  const PICK={index:[64.3,13.6,32.9,14.2],middle:[73.3,7.2,44.7,27.6],ring:[66.9,-2.9,82.8,51],pinky:[47.3,-1.7,72.9,49.8],thumb:[20.2,-8,17.1,-5.2,-.3],cup:[4.5,3.7],wrist:[0,0,0]},hP=new THREE.Matrix4().compose(V(-.0215,.0677,.1246),new THREE.Quaternion(-.653,-.2082,-.0634,.7254),V(1,1,1));
  const lies=()=>{const M=loop(),e=M.elements;return look(V(e[12],e[13],e[14]),V(-e[8],-e[9],-e[10]))},gP=(()=>{const M=mesh.matrixWorld;mesh.updateWorldMatrix(true,false);return null})(),take=()=>loop().multiply(hP),inPick=()=>take().invert().multiply(lies()),SW=[95.2,95.95],rnd=()=>C.mixM(inPick(),gR,E.soft(span(S.t,...SW)));
  const out=(b,up)=>()=>{const M=lies(),e=M.elements;return take().premultiply(mat([e[8]*b,e[9]*b+up,e[10]*b]))};
  S.add('R',[{t:91.2,at:C.gripR},{t:92.4,stay:1.25,at:atKnob,arc:[.03,.02,.02]},{t:94.62,stay:.14,at:take},{t:95.1,at:out(.058,.012),ease:'soft'},{t:96.0,stay:1.25,at:at(hover),arc:[.04,.05,.0]},{t:97.88,stay:.04,at:at(lay),arc:[.004,.012,0]},{t:98.28,stay:.34,at:at(slid),ease:'soft'},{t:99.45,stay:3.17,at:atKnob},{t:103.8,at:C.gripR,arc:[.03,.0,.02]}]);
  C.fingers.R.push({t:92.45,stay:1.2,p:'boltKnob',ease:'soft'},{t:94.6,stay:.6,p:PICK,ease:'soft'},{t:SW[1],stay:2.67,p:'roundPinch',ease:'soft'},{t:98.85,p:C.mixPose(C.pose('roundPinch'),C.pose('ease'),.45),ease:'soft'},{t:99.45,stay:3.15,p:'boltKnob',ease:'soft'},{t:103.9,stay:20,p:'rifleGrip',ease:'soft'});
"""+s[j:]
s=s.replace(",gP=(()=>{const M=mesh.matrixWorld;mesh.updateWorldMatrix(true,false);return null})()","")
open(p,'w').write(s)
