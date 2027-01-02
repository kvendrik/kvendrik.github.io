// 1:03 to 1:20. He folds the legs of the rifle down, sets it on its feet beyond the canvas, puts the radio where his left elbow will be and lies down behind the rifle. Ruth answers out of the radio beside him.
import {BODY} from './6-body.js'; import puff from './6-puff.js';
export default C=>{const{S,V,mat,look,frame,span,E,wob,clamp,lerp,THREE}=C;
  // --- helpers for the shots 6 to 8 ---
  // a flowing line through keys [t,value]: no stop at a key unless the value stands still there (monotone cubic, never overshoots)
  C.flow=K=>{const n=K.length,A=Array.isArray(K[0][1]),m=A?K[0][1].length:1,g=(i,j)=>A?K[i][1][j]:K[i][1],h=[],M=[];for(let i=0;i<n-1;i++)h.push(K[i+1][0]-K[i][0]);for(let j=0;j<m;j++){const d=h.map((x,i)=>(g(i+1,j)-g(i,j))/x);M.push(K.map((_,i)=>i===0||i===n-1||d[i-1]*d[i]<=0?0:(3*(h[i-1]+h[i]))/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i])))}
    return t=>{t=clamp(t,K[0][0],K[n-1][0]);let i=0;while(i<n-2&&t>=K[i+1][0])i++;const x=h[i],u=(t-K[i][0])/x,a=u*u*(3-2*u),b=u*(1-u)**2*x,c=u*u*(u-1)*x,o=[];for(let j=0;j<m;j++)o.push(g(i,j)*(1-a)+g(i+1,j)*a+M[j][i]*b+M[j][i+1]*c);return A?o:o[0]}};
  C.flowCam=K=>{const f=C.flow(K),a=K[0][0],b=K[K.length-1][0],n=Math.round((b-a)*40);for(let i=0;i<=n;i++){const t=a+(b-a)*i/n,v=f(t),[y,p,r]=C.heave(t);v[1]+=y;v[4]+=p;v[5]+=r;C.cam.push([t,v,'lin'])}};
  // the blow when his chest meets the ground (HIT), and the breath it knocks out of him: nothing for most of a second, then he drags the air in and breathes heavily, less and less, until he lies behind the scope
  const HIT=C.HIT=72.86;C.heave=t=>{const a=t-HIT,b=t-73.75;if(a<=0||t>84)return[0,0,0];const k=Math.exp(-a*8.5),q=b>0?Math.min(1,b*1.6)*Math.exp(-b/3.2)*(1-span(t,81,84)):0,w=Math.sin(b*2*Math.PI/(1.75+.12*b));return[-.009*k*Math.cos(a*41)+.0075*q*w,-1.1*k*Math.sin(a*37)+.55*q*w,.9*k*Math.sin(a*29+.6)+.12*q*Math.sin(b*2.3)]};
  // both shoulders from the middle of the chest: [x,y,z,yaw,tilt], tilt > 0 = left side down. Used from 63 to 104.5 s, before and after that C.body
  const TK=C.torsoKeys=[];let tf=null;C.torso=t=>{if(t<=63||t>=105)return null;tf??=(()=>{const[l,s,w,u]=C.bodyAt(63),p=V(s,.57+u,.05-l).applyAxisAngle(V(0,1,0),w*C.D);return C.flow([[63,[p.x,p.y,p.z,w,0]],...TK.sort((a,b)=>a[0]-b[0])])})();const[x,y,z,w,q]=tf(t),b=.004*Math.sin(t*2*Math.PI/4.3),s=(d)=>V(d,0,0).applyEuler(new THREE.Euler(0,w*C.D,q*C.D,'YXZ')).add(V(x,y+b,z));return{R:s(.2),L:s(-.2)}};
  C.poleR??=[[0,[.55,-1,.35]]];C.poleL??=[[0,[-.55,-1,.35]]];

  // --- places ---
  const LIFT=.133,g=C.ground(.03,-1.28),dy=g+LIFT;C.dy=dy;C.PRONE=mat([.03,dy+.128,-.80],[-14.5,0,0]); /* LIFT: the bipod stands on its feet, 2.4 cm in the snow; rifle, eye, shoulders and scope view rise together */const eye=V(0,.129,.115+.055).applyMatrix4(C.PRONE);C.EYE=eye;
  // the rifle on its feet: it can only turn about them. p = pitch, w = yaw, r = leaning over; -14.5 is the shooting pitch
  const foot=V(0,-.162,-.478),footW=foot.clone().applyMatrix4(C.PRONE),stand=(p,w=0,r=0,up=0,z=0)=>mat([footW.x,footW.y+up,footW.z+z],[p,w,r]).multiply(new THREE.Matrix4().makeTranslation(-foot.x,-foot.y,-foot.z));C.stand=stand;

  // --- camera and body ---
  const last=C.cam.filter(k=>k[0]<=63).sort((a,b)=>a[0]-b[0]).pop()[1];
  C.flowCam([[63.05,last],[64.2,[-.01,.79,.0,14,-24,1,48]],[65.8,[0,.79,.0,11,-25,0,48]],[66.7,[.02,.79,-.02,3,-26,-.5,48]],[67.5,[.02,.80,-.08,4,-24,0,48]],[68.25,[.02,.765,-.27,2,-29,1,48]],[69.0,[.0,.70,-.45,1,-36,1,48]],[69.35,[-.005,.70,-.43,2,-42,1,48]],[69.8,[-.03,.72,-.32,4,-50,2,48]],[70.25,[-.04,.71,-.36,10,-45,2,48]],[70.95,[-.07,.66,-.48,19,-38,3,48]],
    // the weight goes onto the left hand, the hips lift and the feet go back; he lets himself down on that arm and for the last hand's breadth he simply drops: chest on the ground at HIT, the chin dips, the snow is before his eyes. Then slowly up on the elbows
    [71.4,[-.11,.645,-.50,24,-41,6,48]],[71.9,[-.205,.60,-.50,31,-37,13,48]],[72.25,[-.26,.535,-.49,29,-31,15,48]],[72.52,[-.253,.452,-.495,21,-23,12,48]],[72.72,[-.222,.345,-.505,13,-19,6,48]],[72.86,[-.197,.258,-.512,8,-23,1,48]],[72.96,[-.187,.243,-.514,6,-25.5,-2.2,48]],[73.12,[-.18,.262,-.512,5,-20,-2,48]],[73.4,[-.174,.262,-.51,5,-14,-1,48]],[73.75,[-.162,.275,-.505,7,-10.5,-.5,48]],[74.35,[-.128,.43,-.478,12,-15,1.2,48]],[75.0,[-.10,.545,-.462,15,-19.5,2.6,48]],[75.35,[-.095,.41+dy,-.46,13.5,-19,2.8,48]],[76.4,[-.10,.405+dy,-.46,-3,-13,2,48]],[79.6,[-.10,.405+dy,-.46,-3,-13.5,2,48]]]);
  for(const[t,x,y,z,w,q]of BODY)TK.push([t,[x,y,z,w,q]]);
  C.legsOff=71.5;
  // where the elbows are, for the whole stretch: angle round the line shoulder to wrist, 0 = under it, 90 = straight out to the side, 150 = above the hand (the weight is on it).
  // Numbers in 6-body.js. The arm may only search a little round it, so an elbow never jumps
  for(const k of ['poleR','poleL'])C[k]=C[k].filter(a=>a[0]<=63);
  const elbow=(side,P,K)=>{const m=side==='R'?1:-1,f=C.flow(K),a=K[0][0],b=K[K.length-1][0],n=Math.round((b-a)*20);for(let i=0;i<=n;i++){const t=a+(b-a)*i/n,g=f(t)*C.D;P.push([t,[m*Math.sin(g),-Math.cos(g),.15],'lin'])}};
  elbow('R',C.poleR,BODY.map(b=>[b[0],b[6]]));elbow('L',C.poleL,BODY.map(b=>[b[0],b[7]]));
  C.poleR.push([105,[.55,-1,.35]]);C.poleL.push([105,[-.55,-1,.35]]);const before=C.free||C.free4;C.free=(s,t)=>t<63?before?.(s,t)??1:.12+.88*E.soft(span(t,104.3,105));

  // --- the rifle: lifted from the knee, muzzle swung to the front, set down on its feet; the right hand never leaves the grip until it is in the shoulder ---
  const push=t=>.014*(E.soft(span(t,76.5,77.0))-.35*E.soft(span(t,77.2,77.8)));
  const tilt=C.flow([[69.0,[-17,0,0]],[69.2,[-15.6,.3,0]],[69.65,[-15.8,5,1]],[70.8,[-15.8,5,1]],[71.6,[-14,4,1]],[72.5,[-10,3,3]],[73.1,[-9.2,3.4,2]],[74.0,[-11,1.5,1]],[75.3,[-11,1.5,1]],[76.2,[-14.5,0,0]]]);
  const mid=V(0,0,-.12),pos=()=>{const a=mid.clone().applyMatrix4(C.LAP()),b=mid.clone().applyMatrix4(stand(-17));return C.flow([[67.2,a.toArray()],[67.75,[a.x-.06,a.y+.10,a.z+.02]],[68.27,[.075,b.y+.27,b.z+.10]],[68.6,[b.x+.005,b.y+.13,b.z+.02]],[69.0,b.toArray()]])};let pf=null;
  const carry=t=>{pf??=pos();const q=[C.LAP(),stand(-17)].map(m=>new THREE.Quaternion().setFromRotationMatrix(m)),k=E.soft(span(t,67.3,68.7)),r=q[0].slerp(q[1],k),p=V(...pf(t));return new THREE.Matrix4().compose(p.sub(mid.clone().applyQuaternion(r)),r,V(1,1,1))};
  S.add('rifle',[{t:67.19,at:C.LAP},{t:67.2,stay:1.8,at:()=>carry(S.t)},{t:69.0001,stay:300,at:()=>{const t=S.t,[p,w,r]=tilt(t),j=(t<76?.25*wob(t,33,.5):0)+(t>HIT?.55*Math.exp(-(t-HIT)*6)*Math.sin((t-HIT)*38):0);return stand(p+j,w,r).premultiply(mat([0,-push(t)*.5,-push(t)]))}}]);
  const FREE=65.3,fold=t=>.21*E.in(span(t,64.78,FREE))+.30*E.in(span(t,FREE-.16,65.52))+.49*E.soft(span(t,65.48,65.73));C.tick.push(t=>C.clip('rifle','bipodOpen',fold(t))); /* the fingers pull them off their catch for the first 20 degrees, then their springs take them down, the feet spread and lock with the click at 65.72 */

  // --- the left hand: legs down, fore-end, radio, the ground, fore-end ---
  const swing=C.flow([[0,0],[.10,1],[.15,4],[.20,11],[.25,20],[.30,33],[.35,48],[.40,60],[.45,72],[.50,84],[.55,87],[1,87]]);C.legsAt=()=>{const a=swing(fold(Math.min(S.t,FREE)));return S.w('rifle').clone().multiply(mat([0,-.002,-.484],[-a,0,0])).multiply(mat([0,0,-.115],[a/2-45,0,0]))}; /* the two folded legs, 11.5 cm from their hinge; the hand turns half as much as they do, they roll under the fingers */
  const PULL={index:[37.6,7.5,54.1,28.4],middle:[58.3,-0.6,48.4,20.3],ring:[45.1,-7.8,80.1,50.7],pinky:[32.9,-13.8,46.6,39.3],thumb:[-11.3,19.3,39.2,8.6,17.5],cup:[5.8,6.1],wrist:[0,0,0]},hL=new THREE.Matrix4().fromArray([-0.58912,0.64396,-0.48811,0,0.80566,0.42168,-0.41606,0,-0.0621,-0.63836,-0.76723,0,-0.05813,-0.09173,0.02,1]),leg=()=>C.legsAt().multiply(hL),fp=C.grasp('L','foreUnder'),R1=C.RADIO1,R2=C.RADIO2;
  const FORE={index:[46.5,8.9,59.8,28.1],middle:[38.8,0.9,73,52.5],ring:[16.1,-3.6,50.7,38.4],pinky:[-4.9,-15.1,14.8,9.7],thumb:[-19.3,-1.9,-16.6,18.1,-3.3],cup:[0.1,-1.1],wrist:[0,0,0]},hF=new THREE.Matrix4().makeTranslation(0,-.005,-.395).multiply(new THREE.Matrix4().fromArray([0.06923,-0.98151,-0.17846,0,0.99317,0.08465,-0.08032,0,0.09394,-0.17168,0.98066,0,-0.08181,-0.02401,-0.03264,1])); /* the fore-end from below, the forearm up between the knees */
  const inR=(p,M)=>S.w('rifle').clone().multiply(mat(p)).multiply(S.w('rifle').clone().invert()).multiply(M),under=()=>inR([0,-.002,-.008],fp.at()); /* a finger's breadth in front of the magazine */
  // he takes the fore-end between the knees, close to the folded-out legs; while the muzzle goes to the front it turns and slides in his palm until the hand is in front of the magazine
  const palm=V(0,.085,-.02),swap=k=>{const A=S.w('rifle').clone().multiply(hF),B=under(),q=[A,B].map(m=>new THREE.Quaternion().setFromRotationMatrix(m)),a=palm.clone().applyMatrix4(A).lerp(palm.clone().applyMatrix4(B),k),r=q[0].slerp(q[1],k);return inR([0,-.014*Math.sin(Math.PI*k),0],new THREE.Matrix4().compose(a.sub(palm.clone().applyQuaternion(r)),r,V(1,1,1)))};
  const RADIO={index:[80.3,10.6,44.4,21.8],middle:[75.1,6.8,35.5,13.5],ring:[47.4,8.9,47.3,37.3],pinky:[27.3,9.9,61,44.4],thumb:[-15.2,-21.6,-4.3,6.3,30.4],cup:[-0.9,-0.8],wrist:[0,0,0]},hR=new THREE.Matrix4().fromArray([-0.3369,0.94134,0.01946,0,0.6254,0.23919,-0.74274,0,-0.70382,-0.23806,-0.6693,0,-0.09703,0.02426,0.03093,1]),rh={at:()=>S.w('radio').clone().multiply(hR)};
  S.add('radio',[{t:69.93,at:R1},{t:70.88,at:R2,arc:[-.03,.10,.03]},{t:300,at:R2}]);
  const plant=frame(V(-.405,.059,-.77),V(-.071,-.101,-.992),V(-.12,.989,-.092)); /* fitted on the cloth (top at .028) by out/down/press.mjs: heel, thumb and every finger rest on it, left of the full pocket */
  S.add('L',[{t:63.0,stay:.35,at:()=>C.scr.at(-52)},{t:64.6,stay:FREE-64.6,at:leg,arc:[-.02,-.05,.05]},{t:66.2,stay:2.95,at:()=>swap(E.soft(span(S.t,67.4,68.5))),arc:[-.04,-.04,.03]}/* the palm stays where it is under the fore-end; the wrist swings round it as the muzzle goes to the front */,{t:69.85,stay:1.07,at:()=>rh.at(),arc:[-.04,.0,.03]},{t:71.5,stay:3.6,at:()=>plant,arc:[0,.05,.02]},{t:76.2,stay:200,at:under,arc:[-.03,-.01,.0]}]);
  C.fingers.L.push({t:64.65,stay:FREE-64.65,p:PULL,ease:'soft'},{t:66.2,stay:1.2,p:FORE,ease:'soft'},{t:68.5,stay:.63,p:'foreUnder',ease:'soft'},{t:69.45,p:'ready'},{t:69.85,stay:1.07,p:RADIO,ease:'soft'},{t:71.2,p:'ready'},{t:71.5,stay:3.6,p:PRESS},{t:75.7,p:'ready'},{t:76.3,stay:200,p:'foreUnder',ease:'soft'});
  puff(C,HIT,-.17,-.60);C.exhale.push({t:HIT+.02,len:.38,power:1.1,reach:.55,slow:3.2,dir:[-.10,-.05,-1],life:1.5,size:[.04,.42],alpha:.34},{t:74.75,len:.9,power:.85,reach:.7,slow:2,dir:[-.16,-.10,-1],life:1.5,size:[.04,.42],alpha:.24});
  // --- the right hand: from the fore-end back to the grip ---
  S.add('R',[{t:66.05,at:()=>C.topR.at()},{t:67.25,stay:12.35,at:C.gripR,arc:[.03,.05,.05]}]);C.fingers.R.push({t:66.05,p:'foreOver'},{t:67.25,stay:12.35,p:'rifleGrip',ease:'soft'});
};
// the hand flat on the ground with his weight on it
export const PRESS={index:[6.9,7.1,.7,.4],middle:[4.2,.8,-.4,.9],ring:[1.6,-5.3,2.7,3],pinky:[-3.6,-11.6,6.1,3.7],thumb:[-8.6,19.2,-.3,7.8,5.8],cup:[0,1],wrist:[0,0,0]};
