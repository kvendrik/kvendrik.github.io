// The timeline. Everything in the scene is a pure function of the time t, so any moment can be shown, judged or rendered by itself.
import * as THREE from 'three/webgpu';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),D=Math.PI/180;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,span=(t,a,b)=>clamp((t-a)/(b-a));
export const E={lin:u=>u,mj:u=>u*u*u*(u*(u*6-15)+10),in:u=>u*u*(2-u)*1,out:u=>1-(1-u)**3,soft:u=>u*u*(3-2*u),
  settle:u=>{const m=u*u*u*(u*(u*6-15)+10);return m+.035*Math.sin(Math.PI*2*clamp((u-.62)/.38))*(1-u)*2},       // arrives a hair too far and comes back
  heavy:u=>{const v=u**1.35;return v*v*v*(v*(v*6-15)+10)}};
// smooth wobble without randomness: same t, same value
export const wob=(t,s=0,f=1)=>Math.sin(t*f*1.7+s*12.9)*.5+Math.sin(t*f*2.9+s*4.7+1.3)*.3+Math.sin(t*f*5.3+s*7.1+.4)*.2;
// numbers or arrays over time: [[t,value,ease],...]
export function curve(keys){return t=>{if(t<=keys[0][0])return keys[0][1];for(let i=0;i<keys.length-1;i++){const a=keys[i],b=keys[i+1];if(t<=b[0]){const k=E[b[2]||'mj']((t-a[0])/(b[0]-a[0]||1));return Array.isArray(a[1])?a[1].map((v,j)=>lerp(v,b[1][j],k)):lerp(a[1],b[1],k)}}return keys[keys.length-1][1]}}
// matrix with -z along f and y as close to u as it goes
export const look=(p,f,u=V(0,1,0))=>{const z=f.clone().negate().normalize(),x=u.clone().cross(z).normalize(),y=z.clone().cross(x);return new THREE.Matrix4().makeBasis(x,y,z).setPosition(p)};
export const mat=(p,e=[0,0,0],order='YXZ')=>new THREE.Matrix4().compose(Array.isArray(p)?V(...p):p,new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0]*D,e[1]*D,e[2]*D,order)),V(1,1,1));
const P=V(),P2=V(),A=new THREE.Quaternion(),B=new THREE.Quaternion(),S=V();
export function mixM(a,b,k,arc,kr=k){a.decompose(P,A,S);b.decompose(P2,B,S);const p=P.clone().lerp(P2,k);if(arc)p.addScaledVector(arc,Math.max(0,Math.sin(Math.PI*k))**1.4);return new THREE.Matrix4().compose(p,A.clone().slerp(B,kr),V(1,1,1))}
export class Stage{
  constructor(){this.defs={};this.t=0;this.memo={};this.busy=new Set()}
  // a thing with a place: keys {t, stay, at, ease, arc}. `at` = matrix or function that gives one (it may ask for the place of another thing).
  thing(name,keys){this.defs[name]={keys}}
  add(name,keys){this.defs[name].keys.push(...keys)}
  at(t){this.t=t;this.memo={};this.busy.clear();return this}
  seg(name){const K=this.defs[name].keys,t=this.t;let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const a=K[i],b=K[i+1],from=a.t+(a.stay||0);if(!b||t<=from)return{a,b:null,u:0,from};return{a,b,u:clamp((t-from)/(b.t-from||1e-6)),from}}
  m(k){const v=typeof k.at==='function'?k.at(this):k.at;return v}
  w(name){if(this.memo[name])return this.memo[name];if(this.busy.has(name))throw Error('circle: '+[...this.busy,name].join(' > ')+' at '+this.t.toFixed(2));this.busy.add(name);
    const{a,b,u}=this.seg(name);let M=this.m(a).clone();if(b&&u>0){const e=E[b.ease||'mj'];M=mixM(M,this.m(b),e(u),b.arc&&V(...b.arc),b.lag===0?e(u):e(clamp((u-.07)/.93)))}this.busy.delete(name);return this.memo[name]=M}
  p(name,off){const v=off?V(...off):V();return v.applyMatrix4(this.w(name))}
  // is a thing in the scene now? keys may carry show:false/true, which holds from that key on
  shown(name){const K=this.defs[name].keys;let s=true;for(const k of K){if(k.t>this.t+1e-9)break;if('show'in k)s=k.show}if(this.t<K[0].t&&K[0].show!==undefined&&K[0].hideBefore)return false;return s}
}
