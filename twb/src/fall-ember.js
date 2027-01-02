// Garrow's cigarette after the hit: it flies out of his hand or mouth, drops into the snow in front of him and goes on burning there, with a glow on the snow and a thin thread of smoke.
// Used by fall.js only. Everything follows from the seconds since the hit, so any moment can be shown.
//   const e=ember({scene,wind});  e.start(cigarette Object3D, landing place V3, lit);  e.show(seconds since the hit, second of the story);  e.off()
import * as THREE from 'three/webgpu';
import {attribute,cameraPosition,cameraProjectionMatrix,cameraViewMatrix,screenSize,positionLocal,uniform,uv,vec3,mix as tmix} from 'three/tsl';import {smoothstep} from './safe.js';
const {Vector3:V,Quaternion:Q}=THREE,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},N=46,G=9.81;
export function ember({scene,wind=null}){
  // the stick: a little thicker than a real one, so that it is still there from 290 m
  const LEN=.074,RAD=.0058,g=new THREE.Group;g.name='ember';g.visible=false;scene.add(g);
  const near=o=>{o.frustumCulled=false;o.castShadow=false;o.receiveShadow=true;const m=new THREE.Matrix4;o.onBeforeRender=(r,s,cam)=>{/* drawn a hand's breadth nearer to the eye, or it would flicker with the snow it lies on */const e=o.matrixWorld.elements,c=cam.matrixWorld.elements,k=.00055;m.copy(g.matrixWorld);o.updateMatrix();m.multiply(o.matrix);o.matrixWorld.copy(m);e[12]+=(c[12]-e[12])*k;e[13]+=(c[13]-e[13])*k;e[14]+=(c[14]-e[14])*k};return o};
  const paper=new THREE.MeshStandardNodeMaterial({roughness:.9});{const z=positionLocal.y.div(LEN).add(.5);paper.colorNode=tmix(tmix(vec3(.50,.27,.10),vec3(.80,.78,.73),smoothstep(.29,.31,z)),vec3(.10,.09,.085),smoothstep(.90,.95,z))}
  const stick=near(new THREE.Mesh(new THREE.CylinderGeometry(RAD,RAD,LEN,8),paper));stick.rotation.x=Math.PI/2;g.add(stick);
  const uG=uniform(1),coalM=new THREE.MeshBasicNodeMaterial();coalM.colorNode=vec3(5.2,1.25,.16).mul(uG);const coal=near(new THREE.Mesh(new THREE.SphereGeometry(RAD*1.12,8,6),coalM));coal.scale.z=1.7;coal.position.z=LEN/2+.001;coal.receiveShadow=false;g.add(coal);
  // soft round spots in two layers: light (the ember as seen from far away, never smaller than two points, and its light on the snow) and smoke
  const layer=(n,add)=>{const I=new THREE.InstancedBufferGeometry,q=new THREE.PlaneGeometry(1,1),b3=[0,1,2].map(()=>new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));I.index=q.index;I.attributes.position=q.attributes.position;I.attributes.uv=q.attributes.uv;b3.forEach((x,i)=>{x.setUsage(THREE.DynamicDrawUsage);I.setAttribute('e'+'abc'[i],x)});I.instanceCount=0;
    const A=attribute('ea','vec4'),B=attribute('eb','vec4'),C=attribute('ec','vec4'),R=vec3(cameraViewMatrix.element(0).x,cameraViewMatrix.element(1).x,cameraViewMatrix.element(2).x),U=vec3(cameraViewMatrix.element(0).y,cameraViewMatrix.element(1).y,cameraViewMatrix.element(2).y),dist=A.xyz.sub(cameraPosition).length(),px=cameraProjectionMatrix.element(1).y.abs().mul(screenSize.y).mul(.5).div(dist),size=A.w.max(C.x.div(px)); // C.x: smallest size in points, C.y: lies flat on the snow
    const M=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,...(add?{blending:THREE.AdditiveBlending}:{})}),p=positionLocal.x.mul(size),r=positionLocal.y.mul(size),up=A.xyz.add(R.mul(p)).add(U.mul(r)),flat=A.xyz.add(vec3(p,0,r.negate())),P=tmix(up,flat,C.y);M.positionNode=P.add(cameraPosition.sub(P).mul(C.w));M.colorNode=B.xyz;M.opacityNode=smoothstep(1,0,uv().sub(.5).mul(2).length()).pow(C.z).mul(B.w).min(.88);
    const m=new THREE.Mesh(I,M);m.name=add?'ember_light':'ember_smoke';m.frustumCulled=false;m.renderOrder=6;m.visible=false;scene.add(m);let k=0;return{m,begin(){k=0},put(x,y,z,s,cr,cg,cb,al,min,fl,po,pull){b3[0].setXYZW(k,x,y,z,s);b3[1].setXYZW(k,cr,cg,cb,al);b3[2].setXYZW(k,min,fl,po,pull);k++},end(){I.instanceCount=k;m.visible=k>0;for(const x of b3)x.needsUpdate=true}}};
  const light=layer(2,true),smoke=layer(N,false);
  let S=null;const p0=new V,tip=new V,w=new V,qa=new Q,v=new V;
  return{group:g,get on(){return!!S},
    start(o3,to,lit){o3.updateWorldMatrix(true,false);const from=new V,q0=new Q,s=new V;o3.matrixWorld.decompose(from,q0,s);const vy=.55,h=Math.max(.05,from.y-to.y),T=(vy+Math.sqrt(vy*vy+2*G*h))/G,vel=to.clone().sub(from).setY(0).divideScalar(T).setY(vy);
      // it lies with the glowing end towards the one who looks, a little up, so that the snow does not hide it
      const yaw=Math.atan2(to.x-from.x,to.z-from.z)+1.05,q1=new Q().setFromEuler(new THREE.Euler(-.16,yaw,0,'YXZ'));S={from,to:to.clone(),q0,q1,vel,T,lit,axis:new V(.83,.2,.52).normalize()};return S},
    show(t,clock){const on=!!S&&t>=0;g.visible=on;light.begin();smoke.begin();if(!on){light.end();smoke.end();return}
      const u=Math.min(t,S.T);p0.copy(S.from).addScaledVector(S.vel,u);p0.y-=G/2*u*u;const f=t/S.T;if(f<1){qa.setFromAxisAngle(S.axis,9*u);g.quaternion.copy(S.q0).premultiply(qa).slerp(S.q1,ease((f-.6)/.4))}else{p0.copy(S.to);g.quaternion.copy(S.q1)}p0.y+=f<1?0:.0065;g.position.copy(p0);g.updateMatrixWorld(true);
      const burn=S.lit?1-ease((t-230)/20):0,air=1+.22*Math.sin(clock*2.1)*Math.sin(clock*3.3+1)+.10*Math.sin(clock*7.7),k=burn*air*(f<1?1.35:1);uG.value=Math.max(.02,k);tip.set(0,0,LEN/2+.002).applyQuaternion(g.quaternion).add(p0);
      if(burn>0){light.put(tip.x,tip.y+.002,tip.z,.021,3.6*k,.86*k,.11*k,.88,3.1,0,1.1,.0007);if(f>=1){const j=ease((t-S.T)/.4);light.put(tip.x,S.to.y+.004,tip.z,.25,.42*k*j,.105*k*j,.015*k*j,.8,0,1,1.7,.0005)}
        // the thread of smoke: rises, is taken by the wind, curls and is gone after half a metre
        w.set(1.4,0,.3);wind?.(tip,clock,w);const life=1.9;for(let i=0;i<N;i++){const s=(i+(clock*N/life)%1)/N*life;if(s>t+.02)continue;const te=clock-s,go=.17*Math.max(0,s-.55*(1-Math.exp(-s/.55))),c1=Math.sin(te*5.1+s*2.2),c2=Math.sin(te*3.7-s*2.9+1),x=s/life;let bx=tip.x,by=tip.y,bz=tip.z;if(t-s<S.T){const uu=Math.max(0,t-s);bx=S.from.x+S.vel.x*uu;by=S.from.y+S.vel.y*uu-G/2*uu*uu;bz=S.from.z+S.vel.z*uu}
          const al=.52*burn*ease(s/.10)*Math.pow(1-x,1.25)*(.72+.38*c1*c2);smoke.put(bx+w.x*go+.045*s*c1,by+.012+.26*s-.035*s*s,bz+w.z*go+.045*s*c2,.016+.085*s,.17,.22,.33,al,1.6,0,1.15,.0008)}}
      light.end();smoke.end()},
    off(){S=null;g.visible=light.m.visible=smoke.m.visible=false},dispose(){scene.remove(g,light.m,smoke.m)}}}
