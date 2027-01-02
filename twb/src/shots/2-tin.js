// 0:17 to 0:25.5. He leans forward and presses the cigarette out in the snow between his boots, puts the stub in the tin with the others, closes it and puts it back in his chest pocket.
export default C=>{const{S,V,look,inHand,on,mat,wob,lerp,clamp,span,E,frame,D}=C,Q4=C.THREE.Quaternion;
  // the eyes go first: down to the place in the snow, up to the left hand that brings the tin, last to the station
  C.cam.push([16.6,C.REST_CAM],[17.75,[-.12,.68,-.275,-12,-67,-1.5,35]],[18.75,[-.12,.67,-.28,-12,-68,-1.5,34]],[19.85,[.0,.79,0,1,-33,-.5,54]],[23.3,[.0,.79,0,1,-33,-.3,54]],[25.4,[0,.80,0,0,-19,0,48],'heavy']);
  C.body.push([16.7,[-.05,0,0,0]],[18.0,[.201,-.14,24.8,-.039]],[18.72,[.201,-.14,24.8,-.039]],[19.85,[-.03,0,0,0]],[23.6,[-.03,0,0,0]],[25.2,[0,0,0,0]]);C.fade.push([17,1]);
  C.poleR.push([17.2,[.8,-.6,.3]],[17.6,[.138,.831,-.87]],[19.1,[.138,.831,-.87]],[19.7,[1,-.7,.2]],[23.2,[1,-.7,.2]],[24.1,[1,-.55,.1]]);
  (C.poleL=C.poleL||[]).push([0,[-1,-.2,.15]],[17.0,[-1,-.2,.15]],[18.0,[-1,-.6,.5]],[19.2,[-1,-.6,.5]],[19.8,[-1,-.7,.2]],[23.3,[-1,-.7,.2]],[24.2,[-1,-.6,.5]],[25.3,[-1,-.2,.15]]);
  // a way in one swing: leaves A towards b, arrives at B from c (offsets in metres); rot = part of the way in which the hand turns
  const way=(t0,t1,A,B,b,c,{ease='mj',rot=[.04,.92],pole,side='R'}={})=>{if(pole)POLES.push([side,t0,t1,pole]);return{t:t0,stay:t1-t0-1e-4,at:()=>{const u=span(S.t,t0,t1),k=E[ease](u),i=1-k,p=[V(),V()],q=[new Q4,new Q4],s=V();(typeof A==='function'?A():A).decompose(p[0],q[0],s);(typeof B==='function'?B():B).decompose(p[1],q[1],s);
    return new C.THREE.Matrix4().compose(p[0].clone().multiplyScalar(i**3).addScaledVector(p[0].clone().add(V(...b)),3*i*i*k).addScaledVector(p[1].clone().add(V(...c)),3*i*k*k).addScaledVector(p[1],k**3),q[0].slerp(q[1],E.mj(span(u,...rot))),V(1,1,1))}}},POLES=[];
  // thumb and first two fingers hold the filter; what is held lies with -z to the ember. cigarette and stub have their filter at the same place
  const gS=inHand('R','cigPinch','grip'),CIG=mat([0,0,-.0105]);
  // the ember goes into the snow at SP, slanted, so that he (and we) can see it go out; h = how far the fingers are from the snow along the cigarette (the ember is .057 from them, the end of the stub .023)
  const SP=C.STUB,g=C.ground(...SP),DN=V(-.206,-.731,.384).normalize(),h=t=>lerp(lerp(.073,.0560,E.soft(span(t,17.95,18.12))),.0215,E.soft(span(t,18.12,18.5)))+.05*E.in(span(t,18.7,18.95));
  const press=t=>{const tw=Math.sin(span(t,18.15,18.68)*Math.PI*2.5)*(1-span(t,18.5,18.7));return look(V(SP[0]+.0015*tw,g,SP[1]+.001*tw).addScaledVector(DN,-h(t)),DN,V(0,1,-.2)).multiply(mat([0,0,0],[0,0,-48.4+13*tw]))};
  const PR=()=>on(press(S.t),gS);
  // over the tin, like open2-tin: the stub between thumb and first finger, its burnt end to the left, the forearm on the right knee
  const ST={p:[.043,.563,-.366],d:[-1.103,-.331,-.192]},over=()=>on(look(V(...ST.p).add(V(0,.0010*wob(S.t,19,.6),0)),V(...ST.d)),gS),drop=()=>on(look(V(-.035,.581,-.324),V(-1.295,-.741,.232)),gS);
  // the first finger shuts the lid: its pad lies on the outside near the edge and goes with it (fitted: out/an1/fitk.mjs lid)
  const lid=C.find('tin','lid'),q0=lid.quaternion.clone(),shut=new Q4,PF=C.POSES.press1={index:[43.7,.9,7.3,3.7],middle:[34,0,42,22],ring:[46,-3,54,30],pinky:[50,-6,58,34],thumb:[6,-4,6,12,18],cup:[3,8],wrist:[0,0,0]};
  const lidK=t=>t<21.8?.35*E.in(span(t,20.08,20.18))+.65*E.out(span(t,20.18,20.34)):1-E.in(span(t,22.52,22.86)); // 1 = open. the thumb lifts it, then it falls open by itself
  C.tick.push(t=>lid.quaternion.copy(shut).slerp(q0,clamp(lidK(t))));
  const qO=new Q4().setFromRotationMatrix(frame(V(),V(-1.802,.583,-1.576),V(-.044,.801,-.268))),qC=new Q4().setFromRotationMatrix(frame(V(),V(-1.436,.635,-.905),V(-.042,.695,.146))),TIP=V(0,.017,-.010).applyMatrix4(C.arm.R.fk(PF).index3);
  const lidAt=(off=0)=>()=>{const k=1-lidK(S.t),q=qO.clone().slerp(qC,k),c=V(.036,.0074+off,lerp(.056,.043,k)).applyMatrix4(S.w('tin').clone().multiply(new C.THREE.Matrix4().compose(lid.position,shut.clone().slerp(q0,1-k),V(1,1,1))));return new C.THREE.Matrix4().compose(c.sub(TIP.clone().applyQuaternion(q)),q,V(1,1,1))};
  const T0=17.0,t5=18.72,K1=()=>C.K1();
  S.add('R',[way(16.7,17.95,K1,PR,[-0.051,0.168,-0.085],[-0.179,0.163,-0.003],{rot:[0,0.49],pole:[-0.27,0.75,-0.08]}),{t:17.95,stay:.95,at:PR},way(18.9,20.3,C.past(PR,18.9),over,[-.119,.403,.191],[.123,.021,-.358],{rot:[.227,.631],pole:[-1.268,1.294,2.468]}),{t:20.3,stay:1.3,at:over},{t:22.02,stay:.2,at:drop},{t:22.50,at:lidAt(),arc:[.03,.03,0]},{t:22.51,stay:.45,at:lidAt()},way(22.96,24.1,C.past(lidAt(),22.96),()=>C.REST_R(),[.01,.03,.005],[0,.02,0],{rot:[.5,1],pole:[.03,.01,-.06]}),{t:24.1,stay:1.4,at:C.REST_R}]);
  // the way of the elbow goes with the way of the hand
  const seal=()=>{for(const side of ['R','L']){const L=C['pole'+side].sort((a,b)=>a[0]-b[0]),base=C.curve(L),add=[];for(const[s,a,b,p]of POLES)if(s===side)for(let i=0;i<=12;i++){const t=a+(b-a)*i/12,w=1-Math.abs(i/6-1),v=V(...base(t)).normalize().add(V(...p).multiplyScalar(w));add.push([t,v.toArray(),'lin'])}
    for(let i=L.length-1;i>=0;i--)if(POLES.some(([s,a,b])=>s===side&&L[i][0]>a&&L[i][0]<b))L.splice(i,1);L.push(...add)}};
  C.fingers.R.push({t:17.0,p:'onKnee'},{t:17.7,stay:4.42,p:'cigPinch'},{t:22.3,p:C.mixPose(C.pose('cigPinch'),C.pose('loose'),.5),ease:'soft'},{t:22.46,stay:.50,p:'press1'},{t:23.8,p:'restKnee'});
  // the cigarette goes from between the two fingers to the thumb and first finger while the hand is on its way down
  // (it is round: it turns the shortest way and does not spin about itself)
  const rollIn=()=>{const p=[V(),V()],q=[new Q4,new Q4],n=V(),a=C.past(()=>C.cigNow(),17.05)();a.decompose(p[0],q[0],n);gS.clone().multiply(CIG).decompose(p[1],q[1],n);const d=k=>V(0,0,-1).applyQuaternion(q[k]);q[1]=new Q4().setFromUnitVectors(d(0),d(1)).multiply(q[0]);const k=E.mj(span(S.t,17.05,17.75));return new C.THREE.Matrix4().compose(p[0].lerp(p[1],k),q[0].slerp(q[1],k),V(1,1,1))};
  S.add('cigarette',[{t:17.05,stay:1.46,at:()=>S.w('R').clone().multiply(rollIn())},{t:18.52,show:false,at:()=>S.w('R').clone().multiply(rollIn())}]);
  const pin=()=>S.w('R').clone().multiply(gS),lie=()=>S.w('tin').clone().multiply(mat([.006,.0085,-.004],[4,118,0]));
  S.thing('stub',[{t:18.52,show:true,hideBefore:true,stay:3.64,at:pin},{t:22.16,at:C.past(pin,22.16)},{t:22.33,ease:'in',at:lie},{t:24.9,show:false,at:lie}]);
  // the tin: box in hand space has x = long side, z = towards the back of the hand; the model stands on y and its hinge is at -z
  const tinIn=inHand('L','tinHold','grip'),TI=[[-.059,.530,-.326],[15.7,38.7,3.1]],held=()=>mat([TI[0][0],TI[0][1]+.0008*wob(S.t,21,.6),TI[0][2]],TI[1]),onL=()=>on(held(),tinIn);
  // left chest pocket: it moves with his chest
  const pocket=()=>{const s=C.shoulders(S.t).L;return frame(V(s.x+.045,s.y-.135,s.z-.10),V(.55,.45,-.35),V(-.35,-.1,-1))};
  S.add('L',[way(17.0,18.0,()=>C.REST_L(),pocket,[-0.187,0.155,-0.056],[-0.001,-0.001,0],{side:'L',rot:[0,1],pole:[-0.03,-0.02,-0.15]}),{t:18.0,stay:1.32,at:pocket},way(19.32,20.12,pocket,onL,[0.001,0,0],[0.018,0.007,0.039],{side:'L',rot:[0.43,1],pole:[0.34,-0.27,0.25]}),{t:20.12,stay:3.08,at:onL},way(23.2,24.4,onL,pocket,[0.013,0.001,0.014],[0,0,0],{side:'L',rot:[0,0.56],pole:[0.2,-0.34,0.08]}),{t:24.4,stay:.2,at:pocket},way(24.6,25.45,pocket,()=>C.REST_L(),[-0.007,-0.001,-0.004],[-0.019,0.052,-0.025],{side:'L',rot:[0,1],pole:[0.12,-0.29,-0.16]}),{t:25.45,at:C.REST_L}]);
  // closed, the thumb lies on the lid; it goes to the front edge, lifts the lid and makes room
  const TH=th=>({...C.pose('tinHold'),thumb:th}),TOP=TH([-3.7,-11.9,-30.7,18.7,49.2]);
  seal();C.fingers.L.push({t:17.0,p:'restKnee'},{t:17.45,p:'loose'},{t:19.25,stay:.65,p:TOP},{t:20.08,p:TH([10.7,-33.4,-30.6,61.2,51]),ease:'soft'},{t:20.18,p:TH([10.1,-38.1,-29.9,34.9,46]),ease:'soft'},{t:20.46,stay:2.46,p:'tinHold',ease:'soft'},{t:23.25,stay:1.15,p:TOP},{t:25.3,p:'restKnee'});
  S.thing('tin',[{t:19.25,show:true,hideBefore:true,stay:5.2,at:()=>S.w('L').clone().multiply(tinIn)},{t:24.5,show:false,at:()=>S.w('L').clone().multiply(tinIn)}]);
  // the ember dies: a small puff of steam over the place
  C.exhale.push({t:18.14,len:.42,power:1,at:[SP[0],g+.006,SP[1]],reach:.04,rise:.085,drift:.006,life:1.05,size:[.014,.085],alpha:.60});
  // the small burnt hole that stays in the snow: the node snow_burn of props.glb, or drawn here while that is not there yet
  if(!C.find('roll','snow_burn')){const T=C.THREE,cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d'),G=(r,c,X=64,Y=64)=>{const q=x.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,c);q.addColorStop(.55,c);q.addColorStop(1,'rgba(40,34,30,0)');x.fillStyle=q;x.fillRect(0,0,128,128)};G(46,'rgba(58,54,54,.35)');G(24,'rgba(22,19,18,.9)');for(let i=0;i<26;i++)G(3+3*Math.abs(Math.sin(i*7.3)),'rgba(20,18,17,.8)',64+34*Math.sin(i*12.9)*Math.abs(Math.sin(i*4.1)),64+34*Math.cos(i*7.7)*Math.abs(Math.sin(i*4.1)));
  const hole=new T.Mesh(new T.PlaneGeometry(.034,.034),new T.MeshStandardMaterial({map:new T.CanvasTexture(cv),transparent:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-4}));hole.rotation.x=-Math.PI/2;hole.position.set(SP[0],g+.004,SP[1]);hole.renderOrder=2;C.scene.add(hole);C.tick.push(t=>{hole.visible=t>18.3;hole.scale.setScalar(.5+.5*span(t,18.3,18.8))})}
};
