// What the snow does under a man who falls into it: he lies 6 cm deep in it, and round him stands a low broken rim of the snow he has pushed aside; some of it stays on his sleeves, his hip and his hood.
// The rim is a small piece of real ground (3.2 cm grid) painted with the material of the station's ground, so it has the colour and the shadows of the place; only the light on its slopes is worked out here. Used by fall.js only.
//   snowOf({scene,P,m,meshes,bones,floor}) -> {show(t),off()}
import * as THREE from 'three/webgpu';
import {attribute,vec3,vec4,float} from 'three/tsl';
const V=THREE.Vector3,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const PIECES=[['calf_l','foot_l',.075],['calf_r','foot_r',.075],['foot_l','ball_l',.06],['foot_r','ball_r',.06],['thigh_l','calf_l',.10],['thigh_r','calf_r',.10],['pelvis','spine_03',.17],['spine_03','neck_01',.17],['neck_01','Head',.13],['upperarm_l','lowerarm_l',.075],['upperarm_r','lowerarm_r',.075],['lowerarm_l','hand_l',.06],['lowerarm_r','hand_r',.06]];
const N=84,C=.032,HIGH=.075,WIDE=.21;
const h2=(i,j)=>{const x=Math.sin(i*127.1+j*311.7)*43758.5453;return x-Math.floor(x)},noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=ease(x-i),b=ease(y-j);return(h2(i,j)*(1-a)+h2(i+1,j)*a)*(1-b)+(h2(i,j+1)*(1-a)+h2(i+1,j+1)*a)*b};
const mats=new WeakMap,SH=[.50,.61,.82];
function paintOf(P){let g=null;P?.root?.traverse(o=>{if(o.name==='st_ground')g=o});const key=g?.material||P||mats;let m=mats.get(key);if(m)return m;m=new THREE.MeshBasicNodeMaterial({fog:false,side:THREE.DoubleSide});const l=attribute('lit','vec4');
  m.colorNode=g?.material?.colorNode?vec3(g.material.colorNode).mul(l.xyz):vec3(.62,.64,.70).mul(l.xyz);m.opacityNode=l.w;m.alphaTest=.5;m.userData.contact=float(0);m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-8;mats.set(key,m);return m}
export function snowOf({scene,P,m,meshes,bones,floor}){const n=(N+1)*(N+1),pos=new Float32Array(n*3),lit=new Float32Array(n*4),H=new Float32Array(n).fill(-.02),G=new Float32Array(n),R=new Float32Array(n),S=new Float32Array(n),J=new Float32Array(n),I=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+1,c=a+N+1,d=c+1;I.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('lit',new THREE.BufferAttribute(lit,4));g.setIndex(I);const o=new THREE.Mesh(g,paintOf(P));o.name='fallen_rim';o.frustumCulled=false;o.renderOrder=.6;o.visible=false;scene.add(o);
  const sun=new V(.949,.242,.202).normalize(),a=new V,b=new V;let x0=0,z0=0,ready=false,frozen=false,last=-1,turn=0;
  const begin=()=>{ready=true;const p=bones.pelvis.getWorldPosition(new V),c=bones.spine_03.getWorldPosition(new V);x0=(p.x*1.2+c.x*.8)/2-N*C/2;z0=(p.z*1.2+c.z*.8)/2-N*C/2;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const k=i*(N+1)+j,x=x0+i*C,z=z0+j*C;pos[k*3]=x;pos[k*3+2]=z;G[k]=floor(x,z);R[k]=.30+.95*noise(x*9.3+3,z*9.3)*(.55+.75*noise(x*24+7,z*24))}};
  const work=k_=>{const L=[];for(const[p,q,r]of PIECES){if(!bones[p]||!bones[q])continue;a.setFromMatrixPosition(bones[p].matrixWorld);b.setFromMatrixPosition(bones[q].matrixWorld);if(p==='neck_01')b.lerp(a,-.35);const y=Math.min(a.y,b.y),f=floor((a.x+b.x)/2,(a.z+b.z)/2),up=(a.y+b.y)/2-f-r;const w=1-ease((up-.02)/.12);if(w>.02)L.push([a.x,a.z,b.x-a.x,b.z-a.z,r,w])}
    S.fill(0);J.fill(9);for(const[ax,az,dx,dz,r,w]of L){const l=dx*dx+dz*dz,q=r+WIDE,i0=Math.max(0,Math.floor((Math.min(ax,ax+dx)-q-x0)/C)),i1=Math.min(N,Math.ceil((Math.max(ax,ax+dx)+q-x0)/C)),j0=Math.max(0,Math.floor((Math.min(az,az+dz)-q-z0)/C)),j1=Math.min(N,Math.ceil((Math.max(az,az+dz)+q-z0)/C));
      for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=i*(N+1)+j,x=pos[k*3]-ax,z=pos[k*3+2]-az,u=l?clamp((x*dx+z*dz)/l,0,1):0,a_=x-dx*u,b_=z-dz*u,d=Math.sqrt(a_*a_+b_*b_)-r;if(d>=WIDE)continue;const f=d+(1-w)*.2;if(f<J[k])J[k]=f;const e=w*(d<.035?ease((d+.055)/.09):1-ease((d-.035)/(WIDE-.035)));if(e>S[k])S[k]=e}}
    // where he lies there is no rim; outside it is broken into lumps
    for(let k=0;k<n;k++){const t=J[k]<-.03?-.03:S[k]*HIGH*R[k]-.006;H[k]+=(t-H[k])*k_}
    for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const k=i*(N+1)+j,y=pos[k*3+1]=G[k]+H[k];if(H[k]<-.0036&&S[k]===0){lit[k*4+3]=0;continue}const e=i<N?H[k+N+1]:H[k],w=i?H[k-N-1]:H[k],s=j<N?H[k+1]:H[k],u=j?H[k-1]:H[k],nx=-(e-w)/(2*C)*.75,nz=-(s-u)/(2*C)*.75,l=1/Math.sqrt(nx*nx+1+nz*nz),nl=Math.max(0,(nx*sun.x+sun.y+nz*sun.z)*l)/sun.y;
      const q=Math.min(nl,2.1),edge=ease((H[k]+.004)/.012);for(let c=0;c<3;c++)lit[k*4+c]=1+(SH[c]+(1-SH[c])*q-1)*edge;lit[k*4+3]=H[k]>-.0035?1:0}
    g.attributes.position.needsUpdate=true;g.attributes.lit.needsUpdate=true};
  const powder=v=>{for(const x of meshes)x.userData.powder=v};
  return{mesh:o,show(t){const d=m.down;if(d==null||t<d-.02){o.visible=false;powder(0);last=-1;return}if(!ready)begin();o.visible=true;if(!frozen&&t!==last&&(last<0||t<last||m.done||++turn%3===0)){work(last<0||t<last?ease((t-d+.05)/.3):.5);if(m.done&&t>=(m.end??9)-.02){work(1);frozen=true}}last=t;powder(ease((t-d)/.5))},off(){powder(0);scene.remove(o);g.dispose()}}}
