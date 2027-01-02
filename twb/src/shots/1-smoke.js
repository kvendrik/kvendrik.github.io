// 0:00 to 0:17. Black, the ember lights the glove at his lips, the hand sinks until the wrist lies on the raised right knee, the valley appears; a second draw while Ruth starts to speak.
export default C=>{const{S,V,look,inHand,on,wob,frame,D}=C;
  // camera keys: x,y,z, yaw,pitch,roll, vertical picture angle
  const DOWN=[.008,.795,.01,2,-27,1,48],REST=[.05,.785,0,-6,-22.5,0,51];
  C.cam.push([0,DOWN],[3.1,DOWN],[5.9,REST,'heavy'],[8.6,REST],[9.7,[.02,.79,-.005,-1,-25.5,.6,48]],[11.5,[.02,.79,-.005,-1,-25,.6,48]],[13.4,REST,'heavy'],[16.6,REST]);
  C.body.push([0,[-.05,0,0,0]]);
  C.fade.push([0,0],[1.6,.015],[3.0,.05,'soft'],[6.8,1,'soft']);
  C.ember.push([0,.0],[.6,.05],[1.7,.25,'soft'],[3.0,.21],[4.4,.18],[9.8,.18],[10.4,.45,'soft'],[11.5,.40],[12.8,.22],[17,.18],[18.3,.1],[18.5,0]);C.burn.push([0,.25],[1,.25],[3.2,.42],[9.9,.44],[11.6,.62],[17,.68]);
  C.exhale.push({t:4.0,len:1.7,power:.9,reach:2.1,slow:.95,dir:[-.26,.20,-1]},{t:12.6,len:2.1,power:1.1,reach:2.1,slow:.95,dir:[-.26,.20,-1]}); // he blows past the hand, to the left; the breath is only seen behind the glove
  // elbow of the right arm: out to the side while the wrist lies on the knee, down while the hand is at the mouth
  (C.poleR=C.poleR||[]).push([0,[.5,-1,.1]],[3.5,[.5,-1,.1]],[4.8,[1,-.55,.1]],[8.8,[1,-.55,.1]],[9.8,[.5,-1,.1]],[11.6,[.5,-1,.1]],[13.0,[1,-.55,.1]],[16.8,[1,-.55,.1]]);
  Object.assign(C.POSES,{lips:{index:[16,6,20,9],middle:[21,-4,24,12],ring:[46,-3,56,32],pinky:[54,-7,62,36],thumb:[2,-10,6,14,20],cup:[3,8],wrist:[0,0,0]},
    onKnee:{index:[26,4,18,9],middle:[33,-2,22,11],ring:[44,-4,36,20],pinky:[50,-8,46,27],thumb:[2,-10,4,8,14],cup:[2,6],wrist:[0,0,0]},
    restKnee:{index:[27,4,23,11.5],middle:[26,0,23,12.7],ring:[24,-3,21.5,12],pinky:[21,-7,18,10],thumb:[-4,-14,3,-4,3],cup:[2,5],wrist:[0,0,0]}});
  // held in his mouth: a place in front of the lens; it points forward and a little to the left, so that ember, glove and paper fill the bottom of the picture
  const lips=()=>C.head(S.t).multiply(look(V(.004,-.051,-.168).add(V(0,.0008*wob(S.t,8,.9),0)),V(-.34,.02,-1),V(-.80,.60,.1)));
  // where the cigarette lies: between the middle parts of index and middle finger, near the filter, square to them; tilt leans it to the finger tips
  C.cigIn=(p,u=.75,tilt=0)=>{const W=C.arm.R.fk(p),P=n=>V().setFromMatrixPosition(W[n]),ax=(n,k)=>V().setFromMatrixColumn(W[n],k),a=P('index2').lerp(P('index3'),u),b=P('middle2').lerp(P('middle3'),u*.75),gap=b.clone().sub(a).normalize(),y=ax('index2',1).add(ax('middle2',1)).normalize(),z=ax('index2',2).add(ax('middle2',2)).normalize(),d=z.multiplyScalar(Math.cos(tilt*D)).addScaledVector(y,Math.sin(tilt*D));d.addScaledVector(gap,-d.dot(gap)).normalize();return look(a.add(b).multiplyScalar(.5).addScaledVector(d,.024),d,y)};
  const inL=C.cigIn(C.pose('lips'),.3,-22),L1=C.easy('R',2,()=>on(lips(),inL),{max:40,pivot:V().setFromMatrixPosition(inL).toArray()}),L2=C.easy('R',10.6,()=>on(lips(),inL),{max:40,pivot:V().setFromMatrixPosition(inL).toArray()});
  // like the storyboard: the wrist lies on the raised right knee, the back of the hand to us
  const K1=()=>frame(V(.207,.540,-.273),V(-.465,.637,-.67),V(.198,.353,.623));
  C.K1=K1;C.REST_CAM=REST;C.REST_R=()=>frame(V(.236,.569,-.268),V(-.745,-.056,-.868),V(-.2,1.416,.155));C.REST_L=()=>frame(V(-.26,.559,-.268),V(.918,-.228,-1.048),V(-.291,1.004,.579));
  S.thing('R',[{t:0,stay:3.3,at:L1},{t:5.0,stay:3.8,at:K1,ease:'settle',arc:[.05,.0,-.05]},{t:9.95,stay:1.65,at:L2,arc:[.04,-.01,-.04]},{t:13.3,stay:3.4,at:K1,ease:'settle',arc:[.05,-.0,-.05]}]);
  C.fingers.R.push({t:0,stay:3.4,p:'lips'},{t:4.7,stay:4.3,p:'onKnee'},{t:9.9,stay:1.8,p:'lips'},{t:13.0,stay:3.9,p:'onKnee'});
  // the cigarette goes with the hand; the place between the fingers follows the finger angles
  S.thing('cigarette',[{t:0,stay:17.05,show:true,at:()=>S.w('R').clone().multiply(C.cigNow())}]);
  const TILT=C.curve([[0,[-22]],[3.4,[-22]],[4.9,[-44]],[8.7,[-44]],[9.9,[-22]],[11.7,[-22]],[13.2,[-44]],[17,[-44]]].map(([t,v])=>[t,v]));
  C.cigNow=()=>{const K=C.fingers.R,t=S.t;let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const a=K[i],b=K[i+1],A=C.pose(a.p),p=b?C.mixPose(A,C.pose(b.p),C.E[b.ease||'mj'](C.span(t,a.t+(a.stay||0),b.t))):A;return C.cigIn(p,.3,TILT(t))};
  S.thing('L',[{t:0,stay:17,at:C.REST_L}]);C.fingers.L.push({t:0,stay:17,p:'restKnee'});
  S.thing('radio',[{t:0,stay:69.6,at:C.RADIO1}]);
};
