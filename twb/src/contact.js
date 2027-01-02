// The soft blue shade on the snow under and round everything that lies, stands or rests on it: rifle feet, canvas, radio, boots, legs, hands, sleeves.
// Nobody has to list anything. What is within 32 cm of the snow is drawn once more from below into a small picture that only keeps the gap between thing and snow; blurred at two widths
// it becomes a dark line where they touch and a wide pale shade where something hovers. No random samples, so no dots; no outlines, because nothing is compared on the screen.
// Cost: one draw of the near things into 512x512 and four small blurs, and only in pictures in which one of them moved more than half a millimetre.
import * as THREE from 'three/webgpu';
import {Node,NodeUpdateType,RendererUtils} from 'three/webgpu';
import {Fn,texture,uv,vec2,vec3,vec4,float,positionWorld,exp,mix,passTexture,uniform} from 'three/tsl';import {smoothstep} from './safe.js';import {SET} from './device.js';
const REACH=.32,LAYER=5,SKIP=/snow|shade|crumb|glass|frost|ember|flame|smoke|lens/i;
class Contact extends Node{
  static get type(){return 'ContactShade'}
  constructor(scene,height,{x0=-1.75,z0=-2.35,size=3.5,n=512,ignore=/^(place|men|flakes)$/}={}){super('vec4');Object.assign(this,{scene,ignore,size,x0,z0,on:true,list:[],age:0,sig:new Float32Array(0),first:true});this.updateBeforeType=NodeUpdateType.FRAME;
    const T=(f=THREE.LinearFilter)=>{const t=new THREE.RenderTarget(n,n,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,depthBuffer:true,minFilter:f,magFilter:f,generateMipmaps:false});return t};this.tA=T();this.tB=T();this.tC=this.tA; /* the second blur goes back into the first picture */this.tB.depthBuffer=false;
    const c=this.cam=new THREE.OrthographicCamera(-size/2,size/2,size/2,-size/2,0,1+REACH+.02);c.position.set(x0+size/2,-1,z0+size/2);c.up.set(0,0,1);c.lookAt(x0+size/2,0,z0+size/2);c.layers.set(LAYER);c.updateMatrixWorld();   // looks straight up from 1 m under the snow
    // height of the snow, as a small picture
    const m=96,H=new Float32Array(m*m*4);for(let j=0;j<m;j++)for(let i=0;i<m;i++)H[(j*m+i)*4]=height(x0+(i+.5)/m*size,z0+(j+.5)/m*size);const hT=new THREE.DataTexture(H,m,m,THREE.RGBAFormat,THREE.FloatType);hT.minFilter=hT.magFilter=THREE.NearestFilter;hT.needsUpdate=true;
    const M=this.mat=new THREE.NodeMaterial();M.side=THREE.DoubleSide;M.fog=false;M.lights=false;const q=vec2(positionWorld.x.sub(x0),positionWorld.z.sub(z0)).div(size),gap=positionWorld.y.sub(texture(hT,q).r).max(0);M.fragmentNode=vec4(exp(gap.div(-.011)),exp(gap.div(-.075)),1,1);
    // two blurs: r narrow (1 cm), g wide (5 cm)
    const blur=(t,x,y)=>Fn(()=>{const s=vec2(x,y).div(size),u=uv();let r=float(0),g=float(0),wr=0,wg=0;for(let i=-2;i<=2;i++){const w=Math.exp(-(i*i)/2.2);r=r.add(texture(t,u.add(s.mul(i*.0068))).r.mul(w));wr+=w}for(let i=-7;i<=7;i++){const w=Math.exp(-(i*i)/22);g=g.add(texture(t,u.add(s.mul(i*.0165))).g.mul(w));wg+=w}return vec4(r.div(wr),g.div(wg),0,1)})();
    const Q=(t,x,y)=>{const k=new THREE.NodeMaterial();k.fragmentNode=blur(t.texture,x,y);k.depthTest=k.depthWrite=false;return new THREE.QuadMesh(k)};this.qH=Q(this.tA,1,0);this.qV=Q(this.tB,0,1);this.out=passTexture(this,this.tC.texture)}
  scan(){const L=[];for(const o of this.scene.children){if(this.ignore.test(o.name)||o.isLight)continue;o.traverse(x=>{if(!x.isMesh||!x.castShadow||x.isInstancedMesh||x.userData.shape)return;const k=[].concat(x.material)[0];if(SKIP.test(k?.name||'')||SKIP.test(x.name)||k?.transparent)return;if(!x.userData.shaped)x.layers.enable(LAYER);/* else its plain shape is drawn: few.js */L.push(x)})}this.list=L;this.age=0}
  // has anything near the snow moved?
  moved(){const S=[],B=new THREE.Vector3();for(const x of this.list){let v=x.visible;for(let p=x.parent;p&&v;p=p.parent)v=p.visible;let low=9;if(v){if(x.isSkinnedMesh){for(const b of x.skeleton.bones){const e=b.matrixWorld.elements;low=Math.min(low,e[13]-.09);S.push(e[12],e[13],e[14])}}else{const g=x.geometry;if(!g.boundingBox)g.computeBoundingBox();const e=x.matrixWorld.elements,b=g.boundingBox;low=e[13]+(e[1]>0?b.min.x:b.max.x)*e[1]+(e[5]>0?b.min.y:b.max.y)*e[5]+(e[9]>0?b.min.z:b.max.z)*e[9];S.push(e[12],e[13],e[14],e[0]*.2,e[5]*.2,e[9]*.2,e[1]*.2)}}
      x.userData.nearSnow=v&&low<REACH-.02;S.push(x.userData.nearSnow?1:0)}
    this.now=S;let k=S.length!==this.sig.length?2:0;for(let i=0;i<S.length&&k<2;i++){const d=Math.abs(S[i]-this.sig[i]);if(d>(SET.name==='computer'?.0005:.0012))k=d>.12?2:1}return k}
  updateBefore({renderer:r}){this.renderer=r;if(!this.on)return;if(!this.list.length||this.age++>45)this.scan();const m=this.moved();if(!m&&!this.first)return;/* phones: takes turns with the shadow of the sun (look.js), only a jump is drawn at once */if(m===1&&!this.first&&SET.name!=='computer'&&(this.scene.userData.turn&1))return;this.first=false;this.sig=Float32Array.from(this.now);
    const s=this.scene,hid=[];for(const x of this.list)if(!x.userData.nearSnow&&!x.userData.shaped){x.layers.disable(LAYER);hid.push(x)}
    this.state=RendererUtils.resetRendererAndSceneState(r,s,this.state);const auto=s.matrixWorldAutoUpdate;s.matrixWorldAutoUpdate=false;s.overrideMaterial=this.mat;r.setClearColor(0,0);r.setRenderTarget(this.tA);r.render(s,this.cam);s.overrideMaterial=null;
    r.setRenderTarget(this.tB);this.qH.render(r);r.setRenderTarget(this.tC);this.qV.render(r);s.matrixWorldAutoUpdate=auto;RendererUtils.restoreRendererAndSceneState(r,s,this.state);for(const x of hid)x.layers.enable(LAYER)}
  setup(){return this.out}
}
// k=contactShade(scene,height): k.tint(P) is the colour by which snow at P (node, world) is multiplied; k.node.on=false switches it off
export function contactShade(scene,height,o){const c=new Contact(scene,height,o);return{node:c,tint:P=>{const q=vec2(P.x.sub(c.x0),P.z.sub(c.z0)).div(c.size),e=q.mul(q.oneMinus()).mul(24).clamp(0,1),k=c.out.sample(vec2(q.x,q.y.oneMinus())).rg.mul(e.x.mul(e.y)),t=k.r.mul(1.45).clamp(0,1),n=k.g.mul(1.45).clamp(0,1);return mix(vec3(1),vec3(.33,.41,.55),n.mul(n.oneMinus().mul(.35).add(1)).clamp(0,1).mul(.92)).mul(mix(vec3(1),vec3(.50,.55,.64),t.mul(.9)))}}}
