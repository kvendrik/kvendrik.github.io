// 0:25 to 0:37. He leans forward between his knees to the canvas bundle: the left hand pulls the strap loose, pushes the bundle to the right and lets it run out, smooths the cloth and comes to rest on the five rounds. "So he waved." At "waved back" the hand closes to a fist. Then he sits up.
export default C=>{const{S,V,mat,frame,span,E,inHand,clamp,lerp,curve}=C,T=C.THREE,D=C.D;
  // a hold that was fitted on the real thing (out/hands/build/scene/fit.mjs): the hand sits there exactly, no search for an easy turn
  C.grasp=(side,p,thing=()=>S.w('rifle').clone())=>{const g=inHand(side,p,'grip'),on=C.on;return{at:()=>on(thing(),g)}};
  // where his chest is: the middle between the shoulders over the point (x,z); with a minus twist the left shoulder comes forward
  C.chest=(x,z,twist,up)=>{const c=Math.cos(twist*D),s=Math.sin(twist*D);return[.05-(x*s+z*c),x*c-z*s,twist,up]};
  // a way through several points without stopping at them (written out 20 times a second)
  const flow=(to,K)=>{const n=K.length,h=[],M=[];for(let i=0;i<n-1;i++)h.push(K[i+1][0]-K[i][0]);for(let j=0;j<K[0][1].length;j++){const d=h.map((x,i)=>(K[i+1][1][j]-K[i][1][j])/x);M.push(K.map((_,i)=>i===0||i===n-1||d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i])))}
    for(let i=0;i<n-1;i++){const N=Math.max(1,Math.round(h[i]*20));for(let q=i?1:0;q<=N;q++){const u=q/N,a=u*u;to.push([K[i][0]+h[i]*u,K[0][1].map((_,j)=>(1+2*u)*(1-u)**2*K[i][1][j]+u*(1-u)**2*h[i]*M[j][i]+a*(3-2*u)*K[i+1][1][j]+a*(u-1)*h[i]*M[j][i+1]),'lin'])}}};
  C.cam.push([25.5,[0,.80,0,0,-19,0,48]],[26.0,[0,.80,-.01,2,-20,0,48]],[27.9,[.025,.752,-.535,14.5,-60,1.5,43.5],'heavy'],[29.0,[.025,.748,-.54,13.5,-61,1.5,43]],[31.1,[.055,.724,-.49,-5,-55.5,-1,50]],[31.9,[.06,.722,-.49,-4.5,-56.5,-1,50]],[33.2,[.115,.722,-.535,-5,-60.5,-1,40]],[35.95,[.128,.716,-.558,-6.3,-62.5,-1,34]]);
  flow(C.cam,[[35.95,[.128,.716,-.558,-6.3,-62.5,-1,34]],[36.52,[.085,.795,-.33,-5,-50,-.6,46]],[36.85,[.065,.850,-.15,-3,-46,-.3,49]],[37.3,[.01,.795,-.045,-1.5,-51.5,0,50]],[37.70,[.01,.795,-.045,-1.5,-51.5,0,50]],[38.17,[.0,.80,-.02,5,-35,0,49]],[38.53,[0,.803,-.01,9.5,-19.5,0,48]],[38.85,[0,.803,-.01,10.5,-17,0,48]]]);
  // the shoulders go up and over the knees, not through them; on the way up he leans on the right hand, so that the left arm comes back between the knees
  C.body.push([25.5,[0,0,0,0]],[26.0,[0,0,0,0]],[26.95,C.chest(-.03,-.17,-8,.10)],[27.95,C.chest(.0,-.36,-22,-.05)],[29.0,C.chest(.0,-.365,-22,-.05)],[31.2,C.chest(.045,-.375,-30,-.05)],[33.0,C.chest(.05,-.38,-31,-.05)],[36.05,C.chest(.05,-.375,-31,-.05)]);
  flow(C.body,[[36.05,C.chest(.05,-.375,-31,-.05)],[36.7,C.chest(.12,-.20,-28,.09)],[37.0,C.chest(.09,-.06,-18,.06)],[37.5,[0,0,0,0]]]);
  (C.poleL=C.poleL||[]).push([25.5,[-1,-.55,.1]],[26.4,[-1,-.55,.1]],[27.6,[-1,-.35,.1]],[30,[-1,-.35,.1]],[32.6,[-1,-.55,.1]],[36.0,[-1,-.55,.1]],[36.35,[-.56,-.10,-.23]],[36.7,[-.24,.10,.68]]);
  (C.poleR=C.poleR||[]).push([25.5,[1,-.55,.1]],[37.1,[1,-.55,.1]]);
  S.thing('roll',[{t:0,at:C.ROLL}]);
  // how far the canvas is open: seconds of the clip rollOpen (the first .374 s are the strap). The rolling follows a path of the roll itself: pushed from 29.35 to 30.3, then it runs out by itself, slower and slower, until 31.4
  const core=()=>{const v=V();for(const n of ['near_35','far_35','near_30','far_30'])v.add(V().setFromMatrixPosition(C.node('roll',n)));return v.multiplyScalar(.25)},N=60,X=[];S.at(29);
  for(let i=0;i<=N;i++){C.clip('roll','rollOpen',.374+(2.2-.374)*i/N);X.push(Math.max(core().x,i?X[i-1]+1e-5:-9))}
  const way=t=>{const a=29.32,b=29.75,c=30.28,d=31.4,v=1/((b-a)/2+(c-b)+(d-c)/2);return t<b?v*Math.max(0,t-a)**2/(b-a)/2:t<c?v*((b-a)/2+t-b):v*((b-a)/2+(c-b)+(d-c)/2*(1-(1-span(t,c,d))**2))};
  const c0=.42,from=(()=>{S.at(29);C.clip('roll','rollOpen',c0+.03);return core().x})();
  const rolled=t=>{const x=lerp(from,X[N],clamp(way(t)));let i=0;while(i<N-1&&X[i+1]<x)i++;return .374+(2.2-.374)*(i+clamp((x-X[i])/(X[i+1]-X[i])))/N};
  // the strap: tugged loose, drawn up over the bundle, let go at 28.9; its end falls over to the left while the hand is on its way down
  const strapC=curve([[28.3,0],[28.52,.19,'soft'],[28.9,.385,'soft'],[29.32,c0+.03,'lin']]),open=t=>t<29.32?strapC(t):rolled(t);C.rollAt=open;
  C.tick.push(t=>C.clip('roll','rollOpen',open(t)));
  // the holds of the left hand, fitted on the canvas itself (out/anim3/fit.mjs), in the axes of the roll
  const H={/*H*/
    strap:{m:frame(V(-.3166,.1501,.1093),V(.3372,-.6082,-.7186),V(.8127,.5733,-.1039)),p:{index:[81.2,2.2,-.3,-.6],middle:[52.9,-1.7,32.4,15.6],ring:[36.5,-2,81.1,44.7],pinky:[65.7,-7.9,105.6,68.5],thumb:[27.4,7.3,42,-.5,13],cup:[-1.4,.4],wrist:[0,0,0]}},
    push:{m:frame(V(-.4247,.1589,.1109),V(.1551,-.2697,-.9504),V(-.4955,.811,-.311)),p:{index:[24.6,-6.3,0,1.1],middle:[-.7,-13.1,-.3,3.4],ring:[-15,-11.5,.5,-.2],pinky:[-14,-13.2,2.9,1.3],thumb:[4.4,-23.9,13.5,20.2,3.5],cup:[-1,-1.5],wrist:[0,0,0]}},
    smooth:{m:frame(V(-.0165,.0493,.1451),V(.1653,-.3461,-.9235),V(-.1113,.9239,-.3662)),p:{index:[-9.5,-3.4,.8,.4],middle:[-10.7,-13.1,-.1,0],ring:[-13.8,-12.1,-.1,0],pinky:[-15,-12.7,.4,.2],thumb:[-22,14.4,.2,5.8,6.9],cup:[1.5,-.2],wrist:[0,0,0]}},
    rounds:{m:frame(V(.0462,.0906,.1347),V(.7637,-.3842,-.5189),V(.2946,.9225,-.2495)),p:{index:[23,10.9,-.1,-.2],middle:[8.4,-.1,0,-.1],ring:[.6,-9.8,12.7,7.4],pinky:[-6.4,-8.3,5,2.7],thumb:[-12.9,-10.8,.5,3.4,21.7],cup:[-.1,-.1],wrist:[0,0,0]}},
    fist:{m:frame(V(.1007,.1232,.1307),V(.5467,-.6072,-.5766),V(.1737,.7559,-.6312)),p:{index:[74,2,96,48],middle:[80,0,100,52],ring:[84,-2,101,54],pinky:[86,-4,99,58],thumb:[-.3,10.6,38,13.6,38],cup:[5,12],wrist:[0,0,0]}}/*/H*/},at=(k,d)=>{const M=C.ROLL.clone().multiply(H[k].m);return d?new T.Matrix4().makeTranslation(...d.toArray()).multiply(M):M};
  // the strap between thumb and fingers: the hand goes with it until it lets go
  const TIE=[...Array(46)].map((_,i)=>{C.clip('roll','rollOpen',i*.01);S.at(28.3);return V().setFromMatrixPosition(C.node('roll','tie_13'))}),tie=c=>{const u=clamp(c/.01,0,44.99),i=Math.floor(u);return TIE[i].clone().lerp(TIE[i+1],u-i)};
  const strap=()=>at('strap',tie(open(Math.min(S.t,28.88))).sub(TIE[0]));
  // the flat hand goes with the bundle, lower and lower as the bundle gets thinner
  const Y=[];for(let i=0;i<=N;i++){C.clip('roll','rollOpen',.374+(2.2-.374)*i/N);S.at(29);Y.push(core())}const coreAt=t=>{const u=clamp((open(t)-.374)/(2.2-.374)*N,0,N-1e-3),i=Math.floor(u);return Y[i].clone().lerp(Y[i+1],u-i)},c1=coreAt(29.36);
  const push=()=>{const c=coreAt(Math.min(S.t,30.28)).sub(c1);return at('push',V(c.x,Math.min(0,c.y*1.4),0))};
  S.add('R',[{t:25.5,stay:15,at:C.REST_R}]);C.fingers.R.push({t:25.5,stay:14.8,p:'restKnee'});
  S.add('L',[{t:25.5,stay:.9,at:C.REST_L},{t:28.2,stay:.68,at:strap,arc:[-.05,.135,.02]},{t:29.36,stay:.86,at:push,arc:[-.02,.03,0]},{t:30.75,at:()=>at('smooth',V(.05,.004,-.03))},{t:31.95,at:()=>at('smooth',V(-.05,0,.03))},{t:33.1,stay:1.7,at:()=>at('rounds'),arc:[0,.05,0]},{t:36.0,stay:.05,at:()=>at('fist')}]);
  C.fingers.L.push({t:25.5,stay:.8,p:'restKnee'},{t:27.5,p:'ready'},{t:28.25,stay:.62,p:H.strap.p,ease:'soft'},{t:29.08,p:'ready',ease:'soft'},{t:29.36,stay:.8,p:H.push.p,ease:'soft'},{t:30.45,p:'loose'},{t:30.8,stay:1.1,p:H.smooth.p},{t:32.4,p:'ready'},{t:33.15,stay:1.65,p:H.rounds.p,ease:'soft'},{t:36.0,stay:.3,p:H.fist.p},{t:36.9,p:'ready'});
};
