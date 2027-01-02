// The true shadow of the men on the painted station: their own bodies, seen from the low sun, in one picture that the snow and the walls look up.
//   const S=menShadow({scene,dir});           // dir = direction towards the sun (THREE.Vector3)
//   S.shade(P)  -> node 0..1, how much of the sun is taken away at the place P (node, world)      S.node.on=false switches it off
// One draw of the men into 2048x1024 from the side of the sun, two small blurs. r = narrow blur, g = wide blur, b = how far towards the sun the thing is that throws it.
// Near the feet the edge is sharp, further away it gets as soft as the sun is wide. The picture always covers exactly the men there are (at most 60 x 24 m), so few men = finer.
// With the naked eye (picture angle above 9 degrees) it is only drawn every fourth time.
import * as THREE from 'three/webgpu';
import {Node,NodeUpdateType,RendererUtils} from 'three/webgpu';
import {Fn,texture,uv,vec2,vec3,vec4,float,positionWorld,mix,passTexture,uniform} from 'three/tsl';import {smoothstep} from './safe.js';import {SET} from './device.js';
const LAYER=6,W=2048*SET.men,H=1024*SET.men /* half as wide and high on phones: 12 MB instead of 56 */,SKIP=/^(face|gogglesDown|gogglesUp|loose_snow|breath|flame)/i;
class MenShadow extends Node{
  static get type(){return 'MenShadow'}
  constructor(scene,dir){super('vec4');Object.assign(this,{scene,on:true,age:0,n:0,root:null,look:0});this.updateBeforeType=NodeUpdateType.FRAME;
    this.S=dir.clone().normalize();this.U=new THREE.Vector3(0,1,0).cross(this.S).normalize();this.V=new THREE.Vector3().crossVectors(this.S,this.U).normalize();   // U level, V up in the picture of the sun
    const T=d=>new THREE.RenderTarget(W,H,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,depthBuffer:d,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});this.tA=T(true);this.tB=T(false);this.tC=this.tA; /* the second blur goes back into the first picture */
    this.box=uniform(new THREE.Vector4(0,0,1,1));this.mid=uniform(new THREE.Vector3(0,-1e4,0));this.live=uniform(0);this.px=uniform(new THREE.Vector2(.02,.02));this.uS=vec3(...this.S.toArray());this.uU=vec3(...this.U.toArray());this.uV=vec3(...this.V.toArray());
    const c=this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,240);c.layers.set(LAYER);
    const M=this.mat=new THREE.NodeMaterial();M.side=THREE.DoubleSide;M.fog=false;M.lights=false;M.fragmentNode=vec4(1,1,positionWorld.sub(this.mid).dot(this.uS),1);
    // widths in metres: narrow 1.3 cm, wide 4.5 cm; depth is carried along with the wide one
    const blur=(t,x)=>Fn(()=>{const d=vec2(x?1:0,x?0:1).mul(x?this.px.x:this.px.y),a=uv();let r=float(0),g=float(0),b=float(0),wr=0,wg=0;for(let i=-2;i<=2;i++){const w=Math.exp(-(i*i)/2);r=r.add(texture(t,a.add(d.mul(i*.013))).r.mul(w));wr+=w}
      for(let i=-6;i<=6;i++){const w=Math.exp(-(i*i)/12),q=texture(t,a.add(d.mul(i*.019)));g=g.add(q.g.mul(w));b=b.add(q.b.mul(x?q.g:1).mul(w));wg+=w}return vec4(r.div(wr),g.div(wg),b.div(wg),1)})();
    const Q=(t,x)=>{const k=new THREE.NodeMaterial();k.fragmentNode=blur(t.texture,x);k.depthTest=k.depthWrite=false;return new THREE.QuadMesh(k)};this.qH=Q(this.tA,true);this.qV=Q(this.tB,false);this.out=passTexture(this,this.tC.texture)}
  // where the men are, in the picture of the sun
  fit(cam){const R=this.root,v=new THREE.Vector3;let a=1e9,b=-1e9,c=1e9,d=-1e9,n=0,mx=0,my=0,mz=0;const L=[];
    for(const o of R.children){if(!/^man_/.test(o.name)||!o.visible)continue;const B=o.userData.pelvis??=(()=>{let p=null;o.traverse(x=>{if(!p&&/^pelvis/i.test(x.userData?.name||x.name))p=x});return p||o})();v.setFromMatrixPosition(B.matrixWorld);if(v.y<-1e3)continue;L.push(v.clone())}
    // others who throw a shadow too: scene.userData.casters=[{root,points()}], drawn only while their root is visible (the families)
    for(const k of this.scene.userData.casters||[])if(k.root.visible)L.push(...k.points());
    if(!L.length)return 0;
    // men whose shadow nobody can see do not count: far out of the picture the player looks at
    if(cam?.isPerspectiveCamera&&cam.fov<9){const h=Math.tan(cam.fov*Math.PI/360),q=new THREE.Vector3,inv=cam.matrixWorldInverse,near=L.filter(p=>{q.copy(p).applyMatrix4(inv);const z=-q.z;return z>1&&Math.abs(q.x)<h*cam.aspect*z+11&&Math.abs(q.y)<h*z+5});if(near.length){L.length=0;L.push(...near)}else return 0}
    for(const p of L){const u=p.dot(this.U),w=p.dot(this.V);a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,w);d=Math.max(d,w);mx+=p.x;my+=p.y;mz+=p.z;n++}
    this.mid.value.set(mx/n,my/n,mz/n);a-=1.5;b+=1.5;c-=1.5;d+=1.5;this.box.value.set(a,c,1/(b-a),1/(d-c));this.px.value.set(1/(b-a),1/(d-c));
    const C=this.cam,m=this.mid.value.dot(this.S);C.left=a;C.right=b;C.bottom=c;C.top=d;C.position.copy(this.S).multiplyScalar(m+120);C.up.copy(this.V);C.lookAt(new THREE.Vector3().copy(this.S).multiplyScalar(m));C.updateProjectionMatrix();C.updateMatrixWorld(true);return n}
  // what throws a shadow gets the layer: bodies, gear, rifles, pots
  scan(){this.age=0;this.root.traverse(x=>{if(!x.isMesh||!x.castShadow)return;let s=false;for(let p=x;p&&p!==this.root;p=p.parent)if(SKIP.test(p.userData?.name||p.name)){s=true;break}const k=[].concat(x.material)[0];if(!s&&!k?.transparent)x.layers.enable(LAYER)})}
  updateBefore({renderer:r,camera:cam}){this.renderer=r;if(!this.root&&this.look--<=0){this.root=this.scene.getObjectByName('men');this.look=20;this.n=0}
    if(!this.on||!this.root){this.live.value=0;return}if(this.n++%60===0)this.scan();if(cam?.fov>9&&this.live.value&&this.n%(SET.men<1?24:4))return; /* phones: without the scope they are a few points high */if(!this.fit(cam)){this.live.value=0;return}this.live.value=1;this.cam.layers.set(this.root.userData.thin&&cam?.fov>=20?9:LAYER); /* naked eye: the plain bodies of few.js */
    const s=this.scene,R=this.root;this.state=RendererUtils.resetRendererAndSceneState(r,s,this.state);const auto=s.matrixWorldAutoUpdate;s.matrixWorldAutoUpdate=false;s.overrideMaterial=this.mat;const hid=[],more=(s.userData.casters||[]).map(k=>k.root);for(const o of s.children)if(o!==R&&!more.includes(o)&&o.visible&&!o.isCamera){o.visible=false;hid.push(o)}
    r.setClearColor(0,0);r.setRenderTarget(this.tA);r.render(s,this.cam);for(const o of hid)o.visible=true;s.overrideMaterial=null;r.setRenderTarget(this.tB);this.qH.render(r);r.setRenderTarget(this.tC);this.qV.render(r);
    s.matrixWorldAutoUpdate=auto;RendererUtils.restoreRendererAndSceneState(r,s,this.state)}
  setup(){return this.out}
}
export function menShadow({scene,dir}){const c=new MenShadow(scene,dir);
  return scene.userData.menShade={node:c, /* families.js: the people throw their shadow on each other too */shade:P=>{const p=vec3(P),q=vec2(p.dot(c.uU).sub(c.box.x).mul(c.box.z),p.dot(c.uV).sub(c.box.y).mul(c.box.w)),e=smoothstep(0,.01,q.x.min(q.x.oneMinus()).min(q.y).min(q.y.oneMinus())),t=c.out.sample(vec2(q.x,q.y.oneMinus())).rgb,
    d=t.b.div(t.g.max(.02)).sub(p.sub(c.mid).dot(c.uS)),k=smoothstep(.4,6,d);return mix(t.r,t.g,k).mul(smoothstep(.02,.16,d)).mul(e).mul(c.live)}}}
