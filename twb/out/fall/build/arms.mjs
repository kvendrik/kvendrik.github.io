// where a hand ends up for a direction of the upper arm, its turn and the bend of the elbow (left arm, axes of the chest, metres from spine_03); and the best turn and bend for a wanted place
import './hook.mjs';const THREE=await import('three');const V=THREE.Vector3,Q=THREE.Quaternion,D=Math.PI/180;
const sh=new V(.212,.144,-.072),U=.251,L=.243+.07;
const hand=(d,turn,el)=>{const dd=new V(...d).normalize(),q=new Q().setFromUnitVectors(new V(1,0,0),dd).multiply(new Q().setFromAxisAngle(new V(1,0,0),-turn*D)),e=q.clone().multiply(new Q().setFromAxisAngle(new V(0,-1,0),el*D));return sh.clone().add(new V(U,0,0).applyQuaternion(q)).add(new V(L,0,0).applyQuaternion(e))};
const G={chest:[[.30,-.86,.30],[.0,-.02,.20]],belly:[[.30,-.92,.12],[.04,-.26,.22]],across:[[.12,-.80,.52],[-.17,.02,.17]],lap:[[.26,-.93,.22],[.10,-.38,.24]],reach:[[.36,-.42,.82],[.30,.10,.52]]};
for(const k in G){const [d,g]=G[k],t=new V(...g);let best=[9];for(let a=-90;a<=100;a+=2)for(let e=0;e<=140;e+=2){const h=hand(d,a,e).distanceTo(t);if(h<best[0])best=[h,a,e]}console.log(k,'turn',best[1],'elbow',best[2],'miss',best[0].toFixed(3),hand(d,best[1],best[2]).toArray().map(x=>x.toFixed(2)).join())}
for(const [n,d,t,e]of [['old chest',[.32,-.80,.42],52,122],['loose',[.30,-.93,.05],12,22]])console.log(n,hand(d,t,e).toArray().map(x=>x.toFixed(2)).join());
