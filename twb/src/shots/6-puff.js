// What his chest throws up when it meets the ground: powder that puffs out from under him past his face, and clods and crumbs of the crust that fly low, fall and stay lying on canvas and snow.
// A pure function of the time. Two draw calls, 26 + 110 pieces, only from HIT on (compiled a few quiet seconds earlier, so nothing stutters at the blow).
import {attribute,uv,vec3,texture,cameraViewMatrix,positionLocal} from 'three/tsl';import {smoothstep} from '../safe.js';
const fr=x=>x-Math.floor(x),rnd=i=>fr(Math.sin(i*91.7+47.3)*43758.5453);
export default (C,HIT,X,Z)=>{const{THREE:T,scene,P}=C,V=C.V,NP=26,NC=110,g=(x,z)=>C.ground(x,z),cloth=(x,z)=>x>-.46&&x<.41&&z<-.74&&z>-1.21?.016:.001;
  // one small picture: a torn cloud with grains in it
  const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d'),im=q.createImageData(128,128);if(im?.data){const h=(a,b,f)=>rnd(((a%f)+f)%f*57+((b%f)+f)%f*113+f*7),val=(x,y,f)=>{const a=Math.floor(x*f),b=Math.floor(y*f),u=x*f-a,v=y*f-b,s=k=>k*k*(3-2*k);return(h(a,b,f)*(1-s(u))+h(a+1,b,f)*s(u))*(1-s(v))+(h(a,b+1,f)*(1-s(u))+h(a+1,b+1,f)*s(u))*s(v)};
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){let s=0,w=.5;for(const f of [4,8,16,32,64]){s+=w*val(x/128,y/128,f);w*=.6}const k=(y*128+x)*4;im.data[k]=Math.min(255,s*230);im.data[k+1]=val(x/128,y/128,64)*255;im.data[k+2]=0;im.data[k+3]=255}q.putImageData(im,0,0)}
  const nz=new T.CanvasTexture(c);nz.wrapS=nz.wrapT=T.RepeatWrapping;
  // powder: soft pieces that turn to the eye
  const G=new T.PlaneGeometry(1,1),I=new T.InstancedBufferGeometry();I.index=G.index;I.attributes.position=G.attributes.position;I.attributes.uv=G.attributes.uv;I.instanceCount=NP;const o=new Float32Array(NP*4),e=new Float32Array(NP*4);I.setAttribute('ofs',new T.InstancedBufferAttribute(o,4));I.setAttribute('ext',new T.InstancedBufferAttribute(e,4));
  const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false}),O=attribute('ofs','vec4'),EX=attribute('ext','vec4'),r=vec3(cameraViewMatrix.element(0).x,cameraViewMatrix.element(1).x,cameraViewMatrix.element(2).x),u=vec3(cameraViewMatrix.element(0).y,cameraViewMatrix.element(1).y,cameraViewMatrix.element(2).y);m.positionNode=O.xyz.add(r.mul(positionLocal.x.mul(O.w))).add(u.mul(positionLocal.y.mul(O.w)));
  const d=uv().sub(.5).length().mul(2),n=texture(nz,uv().mul(.55).add(EX.yz)),n2=texture(nz,uv().mul(1.7).add(EX.zy));m.colorNode=vec3(.70,.77,.90).mul(n.r.mul(.35).add(.75));m.opacityNode=smoothstep(1,.15,d).mul(smoothstep(.30,.72,n.r.mul(.62).add(n2.r.mul(.38)))).mul(n2.g.mul(.5).add(.6)).mul(EX.x);
  const B=new T.Mesh(I,m);B.name='chest_powder';B.frustumCulled=false;B.renderOrder=19;scene.add(B);
  // crumbs
  const cg=new T.IcosahedronGeometry(1,0);{const p=cg.attributes.position;for(let i=0;i<p.count;i++){const k=.72+.5*rnd(Math.round(p.getX(i)*9)+Math.round(p.getY(i)*9)*3+Math.round(p.getZ(i)*9)*7);p.setXYZ(i,p.getX(i)*k*1.15,p.getY(i)*k*.85,p.getZ(i)*k)}cg.computeVertexNormals()}
  const K=new T.InstancedMesh(cg,new T.MeshStandardNodeMaterial({color:0xe6edf5,roughness:.9,emissive:0x0b0f15}),NC);K.name='chest_crumbs';K.frustumCulled=false;K.castShadow=false;K.receiveShadow=true;scene.add(K);
  const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=V(),p=V(),w=V();
  // where a piece starts: a row along the front edge of his chest, most of it left and right of his face; how it flies: away from him, low
  const start=i=>{const s=(rnd(i)*2-1),x=s*.34+(s<0?-.05:.05);return[X+x,g(X+x,Z)+.02+.03*rnd(i+3),Z-.10*rnd(i+5)-.03,x]},fly=(i,k)=>{const[,,,x]=start(i);return[x*(1.2+1.6*rnd(i+11))*k,(.45+1.0*rnd(i+13))*k,-(.55+1.5*rnd(i+17))*k]};
  let done=-1;C.tick.push(t=>{const a=t-HIT;B.visible=t>60.4&&a<3.2;K.visible=t>60.4&&t<110;if(!K.visible)return;
    if(B.visible){for(let i=0;i<NP;i++){const L=.9+1.6*rnd(i+23),b=a-.05*rnd(i+29),k=b/L;if(b<=0||k>=1){e[i*4]=0;o[i*4+3]=0;o[i*4+1]=-9;continue}const s=start(i*7+2),v=fly(i*7+2,1),z=(1-Math.exp(-b*5.5))/5.5;P.wind(p.set(s[0],.2,s[2]),t,w);const dr=.10*b*(1-Math.exp(-b*2));
        o[i*4]=s[0]+v[0]*z*1.1+w.x*dr;o[i*4+1]=s[1]+v[1]*z*1.25-.035*b*b+w.y*dr*.5;o[i*4+2]=s[2]+v[2]*z*1.2+w.z*dr;o[i*4+3]=(.07+.26*Math.sqrt(k)*(.6+.8*rnd(i+31)));e[i*4]=.62*Math.min(1,b*22)*(1-k)**1.7*(.5+.6*rnd(i+37));e[i*4+1]=rnd(i+41);e[i*4+2]=rnd(i+43)}I.attributes.ofs.needsUpdate=I.attributes.ext.needsUpdate=true}
    const st=a<=0?0:a<1.2?a:1.2;if(st===done)return;done=st;
    for(let i=0;i<NC;i++){const b=st-.03*rnd(i+53),big=rnd(i+59)**4,R=.0007+.0042*big;if(b<=0){K.setMatrixAt(i,M.makeScale(0,0,0));continue}const s=start(i),v=fly(i+71,1.05-.3*big),dg=2.2*(1-big*.7),f=t=>{const z=(1-Math.exp(-t*dg))/dg;return[s[0]+v[0]*z,s[1]+v[1]*z-4.9*t*t*(1-.25*dg*t*.3),s[2]+v[2]*z]};
      let q=f(b),y0=g(q[0],q[2])+cloth(q[0],q[2])+R*.55,sp=b;if(q[1]<y0){let lo=0,hi=b;for(let k=0;k<12;k++){const md=(lo+hi)/2,z=f(md);z[1]<g(z[0],z[2])+cloth(z[0],z[2])+R*.55?hi=md:lo=md}q=f(hi);sp=hi;const roll=Math.min(1,(b-hi)*7),rr=.018*rnd(i+83)*(1-(1-roll)**2);q[0]+=v[0]*rr;q[2]+=v[2]*rr;q[1]=g(q[0],q[2])+cloth(q[0],q[2])+R*.55}
      Q.setFromEuler(E.set(sp*14*(rnd(i+61)-.5)+i,sp*17*(rnd(i+67)-.5)+i*2,i*3));K.setMatrixAt(i,M.compose(p.set(...q),Q,S.setScalar(R)))}
    K.instanceMatrix.needsUpdate=true})};
